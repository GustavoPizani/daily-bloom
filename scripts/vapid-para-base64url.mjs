// Converte a chave VAPID de PEM (arquivo) para base64url (formato que a biblioteca web-push usa).
//
// Uso (PowerShell, na pasta do projeto):
//   node scripts/vapid-para-base64url.mjs "C:\Users\gusta\vapid-private.pem"
//
// Por padrão a chave privada vai para a área de transferência (Ctrl+V no painel do Supabase).
// Ela NÃO é impressa na tela. Para gravar num arquivo em vez disso, use --saida <caminho>.
// Só a chave PÚBLICA é impressa: ela já vai no bundle do app (VITE_VAPID_PUBLIC_KEY).
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createPrivateKey } from "node:crypto";

const args = process.argv.slice(2);
const idxSaida = args.indexOf("--saida");
const saida = idxSaida >= 0 ? args[idxSaida + 1] : null;
const caminho = args.find((a, i) => !a.startsWith("--") && (idxSaida < 0 || i !== idxSaida + 1));

if (!caminho) {
  console.error("Informe o caminho do arquivo PEM. Ex.: node scripts/vapid-para-base64url.mjs C:\\caminho\\vapid-private.pem");
  process.exit(1);
}

const pem = readFileSync(caminho, "utf8");
const chave = createPrivateKey({ key: pem, format: "pem" });
const jwk = chave.export({ format: "jwk" });

if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.d || !jwk.x || !jwk.y) {
  console.error("O arquivo não é uma chave EC P-256 válida. Nada foi copiado.");
  process.exit(1);
}

// Chave privada em base64url: é o próprio "d" do JWK (32 bytes, 43 caracteres).
const privada = jwk.d;
// Chave pública em base64url: 0x04 + x + y (65 bytes, 87 caracteres).
const publica = Buffer.concat([
  Buffer.from([4]),
  Buffer.from(jwk.x, "base64url"),
  Buffer.from(jwk.y, "base64url"),
]).toString("base64url");

if (privada.length !== 43 || publica.length !== 87) {
  console.error("Tamanho inesperado das chaves. Nada foi copiado.");
  process.exit(1);
}

if (saida) {
  writeFileSync(saida, privada, { mode: 0o600 });
  console.log(`Chave privada gravada em: ${saida} (não foi mostrada).`);
} else {
  if (process.platform !== "win32") {
    console.error("Sem área de transferência neste sistema. Use --saida <caminho>.");
    process.exit(1);
  }
  const r = spawnSync("clip", { input: privada });
  if (r.status !== 0) {
    console.error("Não consegui copiar para a área de transferência. Use --saida <caminho>.");
    process.exit(1);
  }
  console.log("Chave privada copiada para a área de transferência (não foi mostrada). Cole no segredo VAPID_PRIVATE_KEY.");
}

console.log(`Chave pública (confira com VITE_VAPID_PUBLIC_KEY no .env.local): ${publica}`);
