// Static fallback used when VITE_RAPIDAPI_KEY is not set.
// When the API key is present, ExerciseLibrary fetches from ExerciseDB instead.

export type Exercise = {
  id: string;
  name: string;
  muscles: string[];
  gifUrl?: string;
  bodyPart?: string;
  equipment?: string;
};

export type MuscleGroup = {
  id: string;           // maps to ExerciseDB bodyPart key
  name: string;         // PT label
  color: string;
  exercises: Exercise[];
};

export const exerciseLibrary: MuscleGroup[] = [
  {
    id: "chest",
    name: "Peito",
    color: "#1e3a5f",
    exercises: [
      { id: "supino-reto",      name: "Supino reto com barra",         muscles: ["Peitoral maior", "Tríceps", "Deltoide anterior"], bodyPart: "chest", equipment: "barbell" },
      { id: "supino-inclinado", name: "Supino inclinado com halteres", muscles: ["Peitoral superior", "Deltoide anterior"],          bodyPart: "chest", equipment: "dumbbell" },
      { id: "crucifixo",        name: "Crucifixo com halteres",        muscles: ["Peitoral maior"],                                  bodyPart: "chest", equipment: "dumbbell" },
      { id: "crossover",        name: "Crossover na polia",            muscles: ["Peitoral maior", "Deltoide anterior"],             bodyPart: "chest", equipment: "cable" },
      { id: "flexao",           name: "Flexão de braço",               muscles: ["Peitoral", "Tríceps", "Core"],                    bodyPart: "chest", equipment: "body weight" },
    ],
  },
  {
    id: "back",
    name: "Costas",
    color: "#1a2f4a",
    exercises: [
      { id: "barra-fixa",         name: "Barra fixa",                  muscles: ["Latíssimo", "Bíceps", "Romboides"],   bodyPart: "back", equipment: "body weight" },
      { id: "remada-curvada",     name: "Remada curvada com barra",    muscles: ["Dorsais", "Romboides", "Bíceps"],     bodyPart: "back", equipment: "barbell" },
      { id: "puxada-frente",      name: "Puxada frontal na polia",     muscles: ["Latíssimo", "Bíceps"],                bodyPart: "back", equipment: "cable" },
      { id: "remada-cavalinho",   name: "Remada cavalinho",            muscles: ["Dorsais médios", "Trapézio"],          bodyPart: "back", equipment: "barbell" },
      { id: "levantamento-terra", name: "Levantamento terra",          muscles: ["Eretores", "Glúteos", "Posterior"],   bodyPart: "back", equipment: "barbell" },
    ],
  },
  {
    id: "upper legs",
    name: "Pernas",
    color: "#1e3050",
    exercises: [
      { id: "agachamento-livre", name: "Agachamento livre",   muscles: ["Quadríceps", "Glúteos", "Posterior"], bodyPart: "upper legs", equipment: "barbell" },
      { id: "leg-press",         name: "Leg press 45°",       muscles: ["Quadríceps", "Glúteos"],              bodyPart: "upper legs", equipment: "leverage machine" },
      { id: "cadeira-extensora", name: "Cadeira extensora",   muscles: ["Quadríceps"],                         bodyPart: "upper legs", equipment: "leverage machine" },
      { id: "stiff",             name: "Stiff com barra",     muscles: ["Posterior de coxa", "Glúteos"],       bodyPart: "upper legs", equipment: "barbell" },
    ],
  },
  {
    id: "lower legs",
    name: "Panturrilha",
    color: "#162a44",
    exercises: [
      { id: "panturrilha-pe",    name: "Panturrilha em pé",   muscles: ["Gastrocnêmio"], bodyPart: "lower legs", equipment: "body weight" },
      { id: "panturrilha-sent",  name: "Panturrilha sentado", muscles: ["Sóleo"],        bodyPart: "lower legs", equipment: "leverage machine" },
    ],
  },
  {
    id: "shoulders",
    name: "Ombros",
    color: "#1c3352",
    exercises: [
      { id: "desenvolvimento",    name: "Desenvolvimento com halteres", muscles: ["Deltoides", "Tríceps"],       bodyPart: "shoulders", equipment: "dumbbell" },
      { id: "elevacao-lateral",   name: "Elevação lateral",             muscles: ["Deltoide lateral"],           bodyPart: "shoulders", equipment: "dumbbell" },
      { id: "elevacao-frontal",   name: "Elevação frontal",             muscles: ["Deltoide anterior"],          bodyPart: "shoulders", equipment: "dumbbell" },
      { id: "remada-alta",        name: "Remada alta",                  muscles: ["Deltoides", "Trapézio"],      bodyPart: "shoulders", equipment: "barbell" },
      { id: "crucifixo-inverso",  name: "Crucifixo inverso",            muscles: ["Deltoide posterior"],         bodyPart: "shoulders", equipment: "dumbbell" },
    ],
  },
  {
    id: "upper arms",
    name: "Braços",
    color: "#162b44",
    exercises: [
      { id: "rosca-direta",    name: "Rosca direta com barra", muscles: ["Bíceps braquial"],        bodyPart: "upper arms", equipment: "barbell" },
      { id: "rosca-alternada", name: "Rosca alternada",        muscles: ["Bíceps", "Braquial"],     bodyPart: "upper arms", equipment: "dumbbell" },
      { id: "rosca-martelo",   name: "Rosca martelo",          muscles: ["Braquial"],               bodyPart: "upper arms", equipment: "dumbbell" },
      { id: "rosca-scott",     name: "Rosca scott",            muscles: ["Bíceps"],                 bodyPart: "upper arms", equipment: "barbell" },
      { id: "triceps-corda",   name: "Tríceps na corda",       muscles: ["Tríceps"],                bodyPart: "upper arms", equipment: "cable" },
      { id: "triceps-frances", name: "Tríceps francês",        muscles: ["Tríceps cabeça longa"],   bodyPart: "upper arms", equipment: "dumbbell" },
      { id: "triceps-testa",   name: "Tríceps testa",          muscles: ["Tríceps"],                bodyPart: "upper arms", equipment: "barbell" },
      { id: "mergulho",        name: "Mergulho no banco",      muscles: ["Tríceps", "Peito"],       bodyPart: "upper arms", equipment: "body weight" },
    ],
  },
  {
    id: "waist",
    name: "Core",
    color: "#152638",
    exercises: [
      { id: "prancha",         name: "Prancha isométrica", muscles: ["Reto abdominal", "Transverso"], bodyPart: "waist", equipment: "body weight" },
      { id: "abdominal-supra", name: "Abdominal supra",    muscles: ["Reto abdominal"],               bodyPart: "waist", equipment: "body weight" },
      { id: "elevacao-pernas", name: "Elevação de pernas", muscles: ["Abdômen inferior"],             bodyPart: "waist", equipment: "body weight" },
      { id: "russian-twist",   name: "Russian twist",      muscles: ["Oblíquos"],                     bodyPart: "waist", equipment: "body weight" },
    ],
  },
];
