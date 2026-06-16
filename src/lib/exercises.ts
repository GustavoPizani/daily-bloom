export type Exercise = {
  id: string;
  name: string;
  muscles: string[];
  gifUrl?: string;
};

export type MuscleGroup = {
  id: string;
  name: string;
  exercises: Exercise[];
};

// Estrutura inspirada em gifdotreino.com — campo gifUrl preparado para
// renderizar a animação demonstrativa de cada exercício.
export const exerciseLibrary: MuscleGroup[] = [
  {
    id: "peito",
    name: "Peito",
    exercises: [
      { id: "supino-reto", name: "Supino reto com barra", muscles: ["Peitoral maior", "Tríceps", "Deltoide anterior"] },
      { id: "supino-inclinado", name: "Supino inclinado com halteres", muscles: ["Peitoral superior", "Deltoide anterior"] },
      { id: "crucifixo", name: "Crucifixo com halteres", muscles: ["Peitoral maior"] },
      { id: "crossover", name: "Crossover na polia", muscles: ["Peitoral maior", "Deltoide anterior"] },
      { id: "flexao", name: "Flexão de braço", muscles: ["Peitoral", "Tríceps", "Core"] },
    ],
  },
  {
    id: "costas",
    name: "Costas",
    exercises: [
      { id: "barra-fixa", name: "Barra fixa", muscles: ["Latíssimo", "Bíceps", "Romboides"] },
      { id: "remada-curvada", name: "Remada curvada com barra", muscles: ["Dorsais", "Romboides", "Bíceps"] },
      { id: "puxada-frente", name: "Puxada frontal na polia", muscles: ["Latíssimo", "Bíceps"] },
      { id: "remada-cavalinho", name: "Remada cavalinho", muscles: ["Dorsais médios", "Trapézio"] },
      { id: "levantamento-terra", name: "Levantamento terra", muscles: ["Eretores", "Glúteos", "Posterior"] },
    ],
  },
  {
    id: "pernas",
    name: "Pernas",
    exercises: [
      { id: "agachamento-livre", name: "Agachamento livre", muscles: ["Quadríceps", "Glúteos", "Posterior"] },
      { id: "leg-press", name: "Leg press 45°", muscles: ["Quadríceps", "Glúteos"] },
      { id: "cadeira-extensora", name: "Cadeira extensora", muscles: ["Quadríceps"] },
      { id: "stiff", name: "Stiff com barra", muscles: ["Posterior de coxa", "Glúteos"] },
      { id: "panturrilha-pe", name: "Panturrilha em pé", muscles: ["Gastrocnêmio"] },
    ],
  },
  {
    id: "ombros",
    name: "Ombros",
    exercises: [
      { id: "desenvolvimento", name: "Desenvolvimento com halteres", muscles: ["Deltoides", "Tríceps"] },
      { id: "elevacao-lateral", name: "Elevação lateral", muscles: ["Deltoide lateral"] },
      { id: "elevacao-frontal", name: "Elevação frontal", muscles: ["Deltoide anterior"] },
      { id: "remada-alta", name: "Remada alta", muscles: ["Deltoides", "Trapézio"] },
      { id: "crucifixo-inverso", name: "Crucifixo inverso", muscles: ["Deltoide posterior"] },
    ],
  },
  {
    id: "biceps",
    name: "Bíceps",
    exercises: [
      { id: "rosca-direta", name: "Rosca direta com barra", muscles: ["Bíceps braquial"] },
      { id: "rosca-alternada", name: "Rosca alternada", muscles: ["Bíceps", "Braquial"] },
      { id: "rosca-martelo", name: "Rosca martelo", muscles: ["Braquial", "Braquiorradial"] },
      { id: "rosca-scott", name: "Rosca scott", muscles: ["Bíceps"] },
    ],
  },
  {
    id: "triceps",
    name: "Tríceps",
    exercises: [
      { id: "triceps-corda", name: "Tríceps na corda", muscles: ["Tríceps"] },
      { id: "triceps-frances", name: "Tríceps francês", muscles: ["Tríceps cabeça longa"] },
      { id: "triceps-testa", name: "Tríceps testa", muscles: ["Tríceps"] },
      { id: "mergulho", name: "Mergulho no banco", muscles: ["Tríceps", "Peito"] },
    ],
  },
  {
    id: "core",
    name: "Core",
    exercises: [
      { id: "prancha", name: "Prancha isométrica", muscles: ["Reto abdominal", "Transverso"] },
      { id: "abdominal-supra", name: "Abdominal supra", muscles: ["Reto abdominal"] },
      { id: "elevacao-pernas", name: "Elevação de pernas", muscles: ["Abdômen inferior"] },
      { id: "russian-twist", name: "Russian twist", muscles: ["Oblíquos"] },
    ],
  },
];