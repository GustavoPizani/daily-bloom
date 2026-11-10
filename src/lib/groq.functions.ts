import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";

// Groq calls run on the server so the API key never reaches the browser.
// Set GROQ_API_KEY in the Vercel project's environment variables (no VITE_ prefix).

const MODELS = new Set(["llama-3.1-8b-instant", "llama-3.3-70b-versatile"]);
const MAX_CHARS = 60_000;

type Msg = { role: "user" | "system"; content: string };
type Input = { token: string; model: string; messages: Msg[] };

function validate(d: unknown): Input {
  const x = d as Input;
  if (!x || typeof x.token !== "string" || !x.token) throw new Error("Não autenticado");
  if (!MODELS.has(x.model)) throw new Error("Modelo inválido");
  if (!Array.isArray(x.messages) || x.messages.length === 0 || x.messages.length > 6) throw new Error("Mensagens inválidas");
  let total = 0;
  for (const m of x.messages) {
    if ((m.role !== "user" && m.role !== "system") || typeof m.content !== "string") throw new Error("Mensagens inválidas");
    total += m.content.length;
  }
  if (total > MAX_CHARS) throw new Error("Texto grande demais");
  return x;
}

export const groqChat = createServerFn({ method: "POST" })
  .validator(validate)
  .handler(async ({ data }) => {
    // Only signed-in users of this app may spend the key.
    const sb = createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string, {
      auth: { persistSession: false },
    });
    const { data: who, error } = await sb.auth.getUser(data.token);
    if (error || !who.user) throw new Error("Não autenticado");

    const key = process.env.GROQ_API_KEY;
    if (!key) throw new Error("GROQ_API_KEY não configurada no servidor");
    const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: data.model, messages: data.messages, temperature: 0.3 }),
    });
    if (!resp.ok) throw new Error(`Groq error ${resp.status}`);
    const json = (await resp.json()) as { choices: { message: { content: string } }[] };
    return json.choices[0].message.content;
  });
