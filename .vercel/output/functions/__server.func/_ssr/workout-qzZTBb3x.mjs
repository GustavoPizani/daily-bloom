import { i as __toESM } from "../_runtime.mjs";
import { n as require_jsx_runtime, r as require_react } from "../_libs/react+tanstack__react-query.mjs";
import { o as todayKey, s as useStore } from "./store-DF1ZDt8K.mjs";
import { A as ChevronLeft, O as Copy, _ as Pencil, j as Check, m as Plus, o as Trash2, p as Search, s as Timer, t as X, x as LoaderCircle } from "../_libs/lucide-react.mjs";
import { n as Card, r as Section, t as AppShell } from "./AppShell-DdKLX6Tl.mjs";
import { a as translateExerciseNames } from "./groq-CTwOjHtr.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/workout-qzZTBb3x.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var WORD_MAP = [
	[/bench press/gi, "Supino"],
	[/lat pulldown/gi, "Puxada Frontal"],
	[/lateral raise/gi, "Elevação Lateral"],
	[/front raise/gi, "Elevação Frontal"],
	[/upright row/gi, "Remada Alta"],
	[/bent.?over row/gi, "Remada Curvada"],
	[/seated row/gi, "Remada Sentado"],
	[/one.?arm row/gi, "Remada Unilateral"],
	[/t.?bar row/gi, "Remada T-Bar"],
	[/cable crossover/gi, "Crossover"],
	[/cable fly/gi, "Crucifixo Polia"],
	[/peck.? deck/gi, "Pec Deck"],
	[/chest press/gi, "Supino Máquina"],
	[/chest fly/gi, "Crucifixo Peito"],
	[/leg press/gi, "Leg Press"],
	[/leg curl/gi, "Flexão de Perna"],
	[/leg extension/gi, "Extensão de Perna"],
	[/leg raise/gi, "Elevação de Perna"],
	[/calf raise/gi, "Elevação de Panturrilha"],
	[/hip thrust/gi, "Hip Thrust"],
	[/glute bridge/gi, "Ponte de Glúteo"],
	[/skull crusher/gi, "Tríceps Testa"],
	[/tricep(s)? pushdown/gi, "Tríceps Polia"],
	[/tricep(s)? dip/gi, "Mergulho Tríceps"],
	[/overhead press/gi, "Desenvolvimento"],
	[/shoulder press/gi, "Desenvolvimento"],
	[/hammer curl/gi, "Rosca Martelo"],
	[/preacher curl/gi, "Rosca Scott"],
	[/spider curl/gi, "Rosca Spider"],
	[/reverse curl/gi, "Rosca Inversa"],
	[/concentration curl/gi, "Rosca Concentrada"],
	[/bicep(s)? curl/gi, "Rosca Bíceps"],
	[/hack squat/gi, "Hack Squat"],
	[/goblet squat/gi, "Goblet Squat"],
	[/bulgarian split squat/gi, "Agachamento Búlgaro"],
	[/split squat/gi, "Agachamento Unilateral"],
	[/sumo deadlift/gi, "Levantamento Terra Sumo"],
	[/romanian deadlift/gi, "Levantamento Terra Romeno"],
	[/stiff.?leg deadlift/gi, "Stiff"],
	[/glute ham raise/gi, "Elevação Glúteo Posterior"],
	[/face pull/gi, "Face Pull"],
	[/pull.?over/gi, "Pullover"],
	[/pull.?up/gi, "Barra Fixa"],
	[/chin.?up/gi, "Barra Supinada"],
	[/push.?up/gi, "Flexão de Braço"],
	[/sit.?up/gi, "Abdominal"],
	[/mountain climber/gi, "Escalador"],
	[/wide.?grip/gi, "Pegada Aberta"],
	[/close.?grip/gi, "Pegada Fechada"],
	[/reverse.?grip/gi, "Pegada Inversa"],
	[/body weight/gi, "Peso Corporal"],
	[/leverage machine/gi, "Máquina de Alavanca"],
	[/smith machine/gi, "Smith Machine"],
	[/resistance band/gi, "Elástico"],
	[/ez barbell/gi, "Barra EZ"],
	[/\bbarbell\b/gi, "Barra"],
	[/\bdumbbell\b/gi, "Halter"],
	[/\bcable\b/gi, "Polia"],
	[/\bmachine\b/gi, "Máquina"],
	[/\bkettlebell\b/gi, "Kettlebell"],
	[/\bband\b/gi, "Elástico"],
	[/\bdeadlift\b/gi, "Levantamento Terra"],
	[/\bsquat\b/gi, "Agachamento"],
	[/\blunge\b/gi, "Avanço"],
	[/\brow\b/gi, "Remada"],
	[/\bcurl\b/gi, "Rosca"],
	[/\bpress\b/gi, "Desenvolvimento"],
	[/\bfly\b/gi, "Crucifixo"],
	[/\bshrug\b/gi, "Encolhimento"],
	[/\bcrunch\b/gi, "Abdominal"],
	[/\bplank\b/gi, "Prancha"],
	[/\bdip\b/gi, "Mergulho"],
	[/\bswing\b/gi, "Balanço"],
	[/\bjump\b/gi, "Salto"],
	[/\bincline\b/gi, "Inclinado"],
	[/\bdecline\b/gi, "Declinado"],
	[/\bseated\b/gi, "Sentado"],
	[/\bstanding\b/gi, "Em Pé"],
	[/\blying\b/gi, "Deitado"],
	[/\bkneeling\b/gi, "Ajoelhado"],
	[/\bassisted\b/gi, "Assistido"],
	[/\balternating\b/gi, "Alternado"],
	[/\balternate\b/gi, "Alternado"],
	[/\band\b/gi, "e"],
	[/\breverse\b/gi, "Inverso"],
	[/\boverhead\b/gi, "Acima da Cabeça"],
	[/\bunilateral\b/gi, "Unilateral"],
	[/\bbilateral\b/gi, "Bilateral"],
	[/\bsumo\b/gi, "Sumo"],
	[/\btricep(s)?\b/gi, "Tríceps"],
	[/\bbicep(s)?\b/gi, "Bíceps"],
	[/\bglute(s)?\b/gi, "Glúteo"],
	[/\bhamstring(s)?\b/gi, "Posterior de Coxa"],
	[/\bcalf\b/gi, "Panturrilha"],
	[/\bcalves\b/gi, "Panturrilhas"],
	[/\bquad(s)?\b/gi, "Quadríceps"],
	[/\btrap(s)?\b/gi, "Trapézio"],
	[/\blat(s)?\b/gi, "Latíssimo"],
	[/\bdelt(s)?\b/gi, "Deltoide"],
	[/\bchest\b/gi, "Peito"],
	[/\bback\b/gi, "Costas"],
	[/\bshoulder(s)?\b/gi, "Ombro"],
	[/\bforearm(s)?\b/gi, "Antebraço"],
	[/\bneck\b/gi, "Pescoço"],
	[/\bwaist\b/gi, "Cintura"],
	[/\bcore\b/gi, "Core"],
	[/\bhip(s)?\b/gi, "Quadril"],
	[/\bwrist(s)?\b/gi, "Pulso"],
	[/\bextension\b/gi, "Extensão"],
	[/\bflexion\b/gi, "Flexão"],
	[/\brabduction\b/gi, "Abdução"],
	[/\badduction\b/gi, "Adução"]
];
function translateExerciseName(name) {
	let result = name;
	for (const [pattern, replacement] of WORD_MAP) result = result.replace(pattern, replacement);
	return result.split(/\s+/).map((w) => w ? w[0].toUpperCase() + w.slice(1) : w).join(" ").trim();
}
var IMG_BASE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
var BODY_PARTS = [
	{
		id: "chest",
		label: "Peito",
		color: "#1e3a5f",
		muscles: ["chest"]
	},
	{
		id: "back",
		label: "Costas",
		color: "#1a2f4a",
		muscles: [
			"lats",
			"lower back",
			"middle back"
		]
	},
	{
		id: "legs",
		label: "Pernas",
		color: "#1e3050",
		muscles: [
			"quadriceps",
			"hamstrings",
			"glutes",
			"adductors",
			"abductors"
		]
	},
	{
		id: "calves",
		label: "Panturrilha",
		color: "#162a44",
		muscles: ["calves"]
	},
	{
		id: "shoulders",
		label: "Ombros",
		color: "#1c3352",
		muscles: ["shoulders", "traps"]
	},
	{
		id: "arms",
		label: "Bracos",
		color: "#162b44",
		muscles: [
			"biceps",
			"triceps",
			"forearms"
		]
	},
	{
		id: "core",
		label: "Core",
		color: "#152638",
		muscles: ["abdominals"]
	},
	{
		id: "neck",
		label: "Pescoco",
		color: "#16253a",
		muscles: ["neck"]
	}
];
var muscleToBodyPart = /* @__PURE__ */ new Map();
BODY_PARTS.forEach((bp) => bp.muscles.forEach((m) => muscleToBodyPart.set(m, bp.id)));
var _exercises = null;
var _loadPromise = null;
async function loadExercises() {
	if (_exercises) return _exercises;
	if (_loadPromise) return _loadPromise;
	_loadPromise = fetch("/freeExercises.json").then((r) => r.json()).then((data) => {
		_exercises = data.map((e) => ({
			...e,
			id: e.id ?? e.name.replace(/[^a-zA-Z0-9]+/g, "_")
		}));
		return _exercises;
	});
	return _loadPromise;
}
function getImageUrl(imagePath) {
	return `${IMG_BASE}${imagePath}`;
}
function getExerciseImages(exercise) {
	return exercise.images.map(getImageUrl);
}
function getBodyPartForExercise(exercise) {
	const primary = exercise.primaryMuscles[0];
	return muscleToBodyPart.get(primary) ?? "core";
}
async function getExercisesByBodyPart(bodyPartId) {
	const exercises = await loadExercises();
	const bp = BODY_PARTS.find((b) => b.id === bodyPartId);
	if (!bp) return [];
	return exercises.filter((e) => e.primaryMuscles.some((m) => bp.muscles.includes(m)));
}
var DEFAULT_CONFIG = {
	targetSets: 3,
	targetReps: 12,
	restSeconds: 90
};
function formatTime(secs) {
	return `${Math.floor(secs / 60).toString().padStart(2, "0")}:${(secs % 60).toString().padStart(2, "0")}`;
}
function ExerciseThumbnail({ name, size = 56 }) {
	const imgUrl = useStore((s) => s.exerciseGifCache)[name];
	const letter = name[0]?.toUpperCase() ?? "?";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "shrink-0 overflow-hidden rounded-xl bg-muted",
		style: {
			width: size,
			height: size
		},
		children: imgUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: imgUrl,
			alt: name,
			className: "h-full w-full object-cover",
			loading: "lazy",
			onError: (e) => {
				e.currentTarget.style.display = "none";
			}
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex h-full w-full items-center justify-center font-bold text-base text-white/40",
			children: letter
		})
	});
}
function StatCircle({ value, label, accent = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col items-center gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `flex h-[88px] w-[88px] items-center justify-center rounded-full border-4 ${accent ? "border-accent" : "border-border/60"}`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: `text-xl font-bold leading-tight text-center ${accent ? "text-accent" : ""}`,
				children: value
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "max-w-[80px] text-center text-[10px] uppercase leading-tight tracking-wider text-muted-foreground",
			children: label
		})]
	});
}
function TemplateCard({ tpl, progress, onStart, onDelete, onEdit, onDuplicate }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "overflow-hidden rounded-xl border border-border/60 bg-card",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: () => onStart(tpl.id),
			className: "w-full text-left",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
							width: "48",
							height: "48",
							viewBox: "0 0 48 48",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx: "24",
								cy: "24",
								r: "20",
								fill: "none",
								stroke: "var(--muted)",
								strokeWidth: "3"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx: "24",
								cy: "24",
								r: "20",
								fill: "none",
								stroke: progress > 0 ? "var(--accent)" : "var(--border)",
								strokeWidth: "3",
								strokeDasharray: String(2 * Math.PI * 20),
								strokeDashoffset: String(2 * Math.PI * 20 * (1 - progress)),
								strokeLinecap: "round",
								transform: "rotate(-90 24 24)",
								style: { transition: "stroke-dashoffset 0.4s ease" }
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "absolute inset-0 flex items-center justify-center text-[10px] font-medium",
							children: [Math.round(progress * 100), "%"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-sm",
							children: tpl.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: [
								tpl.exercises.length,
								" exercício",
								tpl.exercises.length !== 1 ? "s" : ""
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex -space-x-2 shrink-0",
						children: [tpl.exercises.slice(0, 3).map((exName) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-8 w-8 overflow-hidden rounded-full border-2 border-card",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExerciseThumbnail, {
								name: exName,
								size: 32
							})
						}, exName)), tpl.exercises.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-muted text-[9px] font-medium text-muted-foreground",
							children: ["+", tpl.exercises.length - 3]
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-t border-border/40 px-4 py-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "truncate text-[11px] text-muted-foreground",
					children: [tpl.exercises.slice(0, 4).join(" · "), tpl.exercises.length > 4 && ` · +${tpl.exercises.length - 4}`]
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between border-t border-border/40 px-4 py-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => onEdit(tpl.id),
					className: "flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3 w-3" }), " Editar"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => onDuplicate(tpl.id),
					className: "flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3 w-3" }), " Duplicar"]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: () => onDelete(tpl.id),
				className: "flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-destructive",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3 w-3" }), " Excluir ficha"]
			})]
		})]
	});
}
function ActiveSession({ template, sessionStartMs, onBack, onFinish }) {
	const workouts = useStore((s) => s.workouts);
	const gifCache = useStore((s) => s.exerciseGifCache);
	const [exIdx, setExIdx] = (0, import_react.useState)(0);
	const [allSets, setAllSets] = (0, import_react.useState)({});
	const [restSecs, setRestSecs] = (0, import_react.useState)(null);
	const [elapsed, setElapsed] = (0, import_react.useState)(0);
	const [loadInput, setLoadInput] = (0, import_react.useState)("");
	const [repsInput, setRepsInput] = (0, import_react.useState)("");
	const { exercises, configs = {} } = template;
	const currentName = exercises[exIdx] ?? "";
	const config = configs[currentName] ?? DEFAULT_CONFIG;
	const doneSets = allSets[exIdx] ?? [];
	const recommendedLoad = (0, import_react.useMemo)(() => {
		return workouts.filter((w) => w.exercise === currentName && w.load > 0).sort((a, b) => b.date.localeCompare(a.date))[0]?.load ?? 0;
	}, [workouts, currentName]);
	const recommendedLoadRef = (0, import_react.useRef)(recommendedLoad);
	(0, import_react.useEffect)(() => {
		recommendedLoadRef.current = recommendedLoad;
	});
	const configRef = (0, import_react.useRef)(config);
	(0, import_react.useEffect)(() => {
		configRef.current = config;
	});
	(0, import_react.useEffect)(() => {
		const load = recommendedLoadRef.current;
		const reps = configRef.current.targetReps;
		setLoadInput(load > 0 ? String(load) : "");
		setRepsInput(String(reps));
		setRestSecs(null);
	}, [exIdx]);
	(0, import_react.useEffect)(() => {
		const id = setInterval(() => setElapsed(Math.floor((Date.now() - sessionStartMs) / 1e3)), 1e3);
		return () => clearInterval(id);
	}, [sessionStartMs]);
	(0, import_react.useEffect)(() => {
		if (restSecs === null || restSecs <= 0) {
			if (restSecs === 0) setRestSecs(null);
			return;
		}
		const id = setTimeout(() => setRestSecs((s) => s !== null && s > 0 ? s - 1 : null), 1e3);
		return () => clearTimeout(id);
	}, [restSecs]);
	const addSet = () => {
		const load = Number(loadInput) || 0;
		const reps = Number(repsInput) || config.targetReps;
		setAllSets((prev) => ({
			...prev,
			[exIdx]: [...prev[exIdx] ?? [], {
				reps,
				load
			}]
		}));
		setRestSecs(config.restSeconds);
	};
	const goTo = (i) => {
		if (i >= 0 && i < exercises.length) setExIdx(i);
	};
	const imgUrl = gifCache[currentName];
	const totalDoneSets = Object.values(allSets).reduce((a, sets) => a + sets.length, 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex h-full flex-col overflow-hidden bg-background text-foreground",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b border-border/40 px-4 pt-[env(safe-area-inset-top)] pb-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: onBack,
					className: "flex items-center gap-1 py-3.5 text-muted-foreground hover:text-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-5 w-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm",
						children: template.name
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timer, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono text-sm font-medium text-foreground",
						children: formatTime(elapsed)
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 overflow-y-auto",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center justify-center gap-1.5 px-4 pt-4 pb-1",
						children: exercises.map((_, i) => {
							const done = (allSets[i] ?? []).length;
							const complete = done >= (configs[exercises[i]] ?? DEFAULT_CONFIG).targetSets;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => goTo(i),
								className: `h-2 rounded-full transition-all ${i === exIdx ? "w-6 bg-accent" : complete ? "w-2 bg-accent/70" : done > 0 ? "w-2 bg-accent/30" : "w-2 bg-border"}`
							}, i);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "pb-2 text-center text-[11px] uppercase tracking-[0.2em] text-muted-foreground",
						children: [
							exIdx + 1,
							" / ",
							exercises.length
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-4 flex items-center justify-center overflow-hidden rounded-2xl bg-muted",
						style: { height: 210 },
						children: imgUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: imgUrl,
							alt: currentName,
							className: "h-full w-full object-contain",
							loading: "lazy",
							onError: (e) => {
								e.currentTarget.style.display = "none";
							}
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-5xl font-bold text-white/20",
							children: currentName[0]?.toUpperCase()
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-xl font-semibold leading-tight",
							children: currentName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm text-muted-foreground",
							children: [
								"Peso recomendado:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-foreground",
									children: recommendedLoad > 0 ? `${recommendedLoad} kg` : "—"
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-center gap-4 px-4 pt-5 pb-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCircle, {
								value: config.targetReps,
								label: "Repetições necessárias"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCircle, {
								value: restSecs !== null ? formatTime(restSecs) : "—",
								label: "Descanso",
								accent: restSecs !== null && restSecs > 0
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCircle, {
								value: `${doneSets.length}/${config.targetSets}`,
								label: "Conjuntos feitos",
								accent: doneSets.length >= config.targetSets
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 px-4 pt-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								inputMode: "decimal",
								value: loadInput,
								onChange: (e) => setLoadInput(e.target.value),
								placeholder: "Quilogramas",
								className: "flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								inputMode: "numeric",
								value: repsInput,
								onChange: (e) => setRepsInput(e.target.value),
								placeholder: "Repetições",
								className: "flex-1 rounded-xl border border-border bg-muted/20 px-3 py-3 text-center text-sm outline-none focus:border-accent"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: addSet,
								className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground active:scale-95 transition-transform",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-5 w-5" })
							})
						]
					}),
					doneSets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 pt-5 pb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground",
							children: "Histórico da sessão"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: doneSets.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 rounded-lg border border-border/40 bg-card px-3 py-2 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "w-14 text-[10px] uppercase tracking-wider text-muted-foreground",
										children: ["Série ", i + 1]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex-1 font-medium",
										children: [
											s.load > 0 ? `${s.load} kg` : "—",
											" × ",
											s.reps,
											" reps"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										className: "h-3.5 w-3.5 shrink-0 text-accent",
										strokeWidth: 2.5
									})
								]
							}, i))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4" })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 border-t border-border/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => goTo(exIdx - 1),
						disabled: exIdx === 0,
						className: "flex-1 rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground disabled:opacity-30 hover:text-foreground",
						children: "← Anterior"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 text-center text-[10px] uppercase tracking-wider text-muted-foreground px-1",
						children: [totalDoneSets, " séries"]
					}),
					exIdx < exercises.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => goTo(exIdx + 1),
						className: "flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground",
						children: "Próximo →"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => onFinish(allSets),
						className: "flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-foreground",
						children: "Finalizar"
					})
				]
			})
		]
	});
}
function WorkoutPage() {
	const date = todayKey();
	const workouts = useStore((s) => s.workouts);
	const templates = useStore((s) => s.workoutTemplates);
	const targets = useStore((s) => s.targets);
	const addWorkout = useStore((s) => s.addWorkout);
	const removeWorkout = useStore((s) => s.removeWorkout);
	const addWorkoutTemplate = useStore((s) => s.addWorkoutTemplate);
	const removeWorkoutTemplate = useStore((s) => s.removeWorkoutTemplate);
	const updateWorkoutTemplate = useStore((s) => s.updateWorkoutTemplate);
	const duplicateWorkoutTemplate = useStore((s) => s.duplicateWorkoutTemplate);
	useStore((s) => s.cacheExerciseGif);
	const [view, setView] = (0, import_react.useState)("panel");
	const [activeTemplate, setActiveTemplate] = (0, import_react.useState)(null);
	const [builderOpen, setBuilderOpen] = (0, import_react.useState)(false);
	const [editingTemplateId, setEditingTemplateId] = (0, import_react.useState)(null);
	const [sessionStartMs, setSessionStartMs] = (0, import_react.useState)(Date.now());
	const today = workouts.filter((w) => w.date === date);
	const tonnage = today.reduce((acc, w) => acc + w.sets * w.reps * w.load, 0);
	const weekStart = (0, import_react.useMemo)(() => {
		const d = /* @__PURE__ */ new Date();
		d.setDate(d.getDate() - d.getDay());
		d.setHours(0, 0, 0, 0);
		return d.getTime();
	}, []);
	const trainedDays = new Set(workouts.filter((w) => new Date(w.date).getTime() >= weekStart).map((w) => w.date)).size;
	const handleStartTemplate = (templateId) => {
		setActiveTemplate(templateId);
		setSessionStartMs(Date.now());
		setView("session");
	};
	const handleFinishSession = (allSets) => {
		const tpl = templates.find((t) => t.id === activeTemplate);
		if (tpl) tpl.exercises.forEach((name, i) => {
			const sets = allSets[i] ?? [];
			if (sets.length === 0) return;
			const avgReps = Math.round(sets.reduce((a, s) => a + s.reps, 0) / sets.length);
			const avgLoad = Math.round(sets.reduce((a, s) => a + s.load, 0) / sets.length * 10) / 10;
			addWorkout({
				date,
				exercise: name,
				sets: sets.length,
				reps: avgReps,
				load: avgLoad
			});
		});
		setView("panel");
	};
	if (view === "session") {
		const tpl = templates.find((t) => t.id === activeTemplate);
		if (!tpl) {
			setView("panel");
			return null;
		}
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "fixed inset-0 z-50 bg-background",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveSession, {
				template: tpl,
				sessionStartMs,
				onBack: () => setView("panel"),
				onFinish: handleFinishSession
			})
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Treinos",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Semana",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-3xl font-medium",
						children: [trainedDays, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-lg text-muted-foreground",
							children: ["/", targets.trainPerWeek]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-[11px] uppercase tracking-wider text-muted-foreground",
						children: "Treinos nesta semana"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex gap-1",
						children: Array.from({ length: targets.trainPerWeek }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-8 w-2 rounded-full ${i < trainedDays ? "bg-accent" : "bg-muted"}` }, i))
					})]
				}) })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Minhas fichas",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setBuilderOpen(true),
					className: "flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent hover:opacity-80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), " Nova ficha"]
				}),
				children: templates.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setBuilderOpen(true),
					className: "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-8 text-sm text-muted-foreground hover:text-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), " Criar primeira ficha de treino"]
				}) : templates.map((tpl) => {
					const doneToday = today.filter((w) => tpl.exercises.includes(w.exercise) && w.sets > 0).length;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TemplateCard, {
						tpl,
						progress: tpl.exercises.length > 0 ? doneToday / tpl.exercises.length : 0,
						onStart: handleStartTemplate,
						onDelete: removeWorkoutTemplate,
						onEdit: (id) => setEditingTemplateId(id),
						onDuplicate: duplicateWorkoutTemplate
					}, tpl.id);
				})
			}),
			today.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Hoje",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: today.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExerciseThumbnail, {
								name: w.exercise,
								size: 36
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex-1 truncate",
								children: w.exercise
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "shrink-0 text-xs text-muted-foreground",
								children: [
									w.sets,
									"×",
									w.reps,
									" · ",
									w.load,
									"kg"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => removeWorkout(w.id),
								className: "text-muted-foreground hover:text-destructive",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
							})
						]
					}, w.id))
				}), tonnage > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-3 border-t border-border/40 pt-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-center text-xs text-muted-foreground",
						children: [
							"Volume total:",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-medium text-foreground",
								children: [tonnage, " kg"]
							})
						]
					})
				})] })
			}),
			(builderOpen || editingTemplateId !== null) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TemplateBuilder, {
				initialTemplate: editingTemplateId ? templates.find((t) => t.id === editingTemplateId) : void 0,
				onClose: () => {
					setBuilderOpen(false);
					setEditingTemplateId(null);
				},
				onSave: (name, exercises, configs) => {
					if (editingTemplateId) updateWorkoutTemplate(editingTemplateId, {
						name,
						exercises,
						configs
					});
					else addWorkoutTemplate(name, exercises, configs);
					setBuilderOpen(false);
					setEditingTemplateId(null);
				}
			})
		]
	});
}
function TemplateBuilder({ onClose, onSave, initialTemplate }) {
	const cacheExerciseGif = useStore((s) => s.cacheExerciseGif);
	const [name, setName] = (0, import_react.useState)(initialTemplate?.name ?? "");
	const [selected, setSelected] = (0, import_react.useState)(() => {
		if (!initialTemplate) return [];
		return initialTemplate.exercises.map((exName) => {
			const cfg = initialTemplate.configs?.[exName] ?? DEFAULT_CONFIG;
			return {
				name: exName,
				targetSets: cfg.targetSets,
				targetReps: cfg.targetReps,
				restSeconds: cfg.restSeconds
			};
		});
	});
	const [libraryOpen, setLibraryOpen] = (0, import_react.useState)(false);
	const updateConfig = (exName, patch) => setSelected((prev) => prev.map((e) => e.name === exName ? {
		...e,
		...patch
	} : e));
	const removeExercise = (exName) => setSelected((prev) => prev.filter((e) => e.name !== exName));
	const handleSave = () => {
		if (!name.trim() || selected.length === 0) return;
		const exercises = selected.map((e) => e.name);
		const configs = {};
		selected.forEach(({ name: n, targetSets, targetReps, restSeconds }) => {
			configs[n] = {
				targetSets,
				targetReps,
				restSeconds
			};
		});
		onSave(name.trim(), exercises, configs);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-border px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[10px] uppercase tracking-[0.2em] text-muted-foreground",
						children: initialTemplate ? "Editar ficha" : "Nova ficha"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-base font-medium",
						children: initialTemplate ? initialTemplate.name : "Criar treino"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "text-muted-foreground hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-5 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-2",
						children: "Nome da ficha"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: name,
						onChange: (e) => setName(e.target.value),
						placeholder: "Ex: Peito + Tríceps",
						className: "w-full border-b border-border bg-transparent py-2 text-base outline-none focus:border-accent",
						autoFocus: true
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between mb-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
							children: [
								"Exercícios (",
								selected.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => setLibraryOpen(true),
							className: "flex items-center gap-1 text-[11px] uppercase tracking-wider text-accent",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3 w-3" }), " Adicionar"]
						})]
					}), selected.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setLibraryOpen(true),
						className: "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 py-6 text-sm text-muted-foreground hover:text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), " Escolher exercícios"]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: selected.map((ex) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-border/60 bg-card p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 mb-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExerciseThumbnail, {
										name: ex.name,
										size: 44
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "flex-1 text-sm font-medium truncate",
										children: ex.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => removeExercise(ex.name),
										className: "text-muted-foreground hover:text-destructive",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									{
										key: "targetSets",
										label: "Séries"
									},
									{
										key: "targetReps",
										label: "Reps"
									},
									{
										key: "restSeconds",
										label: "Desc (s)"
									}
								].map(({ key, label }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mb-1 text-[10px] uppercase tracking-wider text-muted-foreground",
									children: label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									value: ex[key],
									onChange: (e) => updateConfig(ex.name, { [key]: Math.max(1, Number(e.target.value) || 1) }),
									className: "w-full rounded-lg border border-border bg-transparent px-2 py-1.5 text-center text-sm outline-none focus:border-accent"
								})] }, key))
							})]
						}, ex.name))
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: handleSave,
						disabled: !name.trim() || selected.length === 0,
						className: "w-full rounded-xl bg-accent py-3 text-sm font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30",
						children: initialTemplate ? "Salvar alterações" : "Salvar ficha"
					})
				})
			]
		}), libraryOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExerciseLibrary, {
			onClose: () => setLibraryOpen(false),
			onAdd: (exercises, nameMap) => {
				exercises.forEach((ex) => {
					const translatedName = nameMap[ex.name] ?? translateExerciseName(ex.name);
					const imgUrl = ex.images[0] ? getExerciseImages(ex)[0] : void 0;
					if (imgUrl) cacheExerciseGif(translatedName, imgUrl);
				});
				setSelected((prev) => {
					const existing = new Set(prev.map((e) => e.name));
					const toAdd = exercises.map((e) => ({ translated: nameMap[e.name] ?? translateExerciseName(e.name) })).filter(({ translated }) => !existing.has(translated)).map(({ translated }) => ({
						name: translated,
						targetSets: 3,
						targetReps: 12,
						restSeconds: 90
					}));
					return [...prev, ...toAdd];
				});
				setLibraryOpen(false);
			}
		})]
	});
}
function ExerciseLibrary({ onClose, onAdd }) {
	const persistedNames = useStore((s) => s.exerciseNameCache);
	const cacheExerciseNames = useStore((s) => s.cacheExerciseNames);
	const [view, setView] = (0, import_react.useState)("groups");
	const [activeBodyPart, setActiveBodyPart] = (0, import_react.useState)(null);
	const [loadedExercises, setLoadedExercises] = (0, import_react.useState)([]);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [translating, setTranslating] = (0, import_react.useState)(false);
	const [selected, setSelected] = (0, import_react.useState)(/* @__PURE__ */ new Map());
	const [query, setQuery] = (0, import_react.useState)("");
	const [sessionNameMap, setSessionNameMap] = (0, import_react.useState)({});
	const nameMap = (0, import_react.useMemo)(() => ({
		...persistedNames,
		...sessionNameMap
	}), [persistedNames, sessionNameMap]);
	const activeBp = BODY_PARTS.find((bp) => bp.id === activeBodyPart);
	const activeLabel = activeBp?.label ?? "";
	const activeColor = activeBp?.color ?? "var(--muted)";
	const handleSelectGroup = async (bodyPartId) => {
		setActiveBodyPart(bodyPartId);
		setQuery("");
		setView("exercises");
		setLoading(true);
		const exercises = await getExercisesByBodyPart(bodyPartId);
		setLoadedExercises(exercises);
		setLoading(false);
		const uncached = exercises.map((e) => e.name).filter((n) => !persistedNames[n]);
		if (uncached.length > 0) {
			setTranslating(true);
			try {
				const map = await translateExerciseNames(uncached);
				setSessionNameMap((prev) => ({
					...prev,
					...map
				}));
				cacheExerciseNames(map);
			} catch (err) {
				console.error("[Groq translation failed]", err);
			} finally {
				setTranslating(false);
			}
		}
	};
	const toggleExercise = (ex) => setSelected((prev) => {
		const next = new Map(prev);
		next.has(ex.id) ? next.delete(ex.id) : next.set(ex.id, ex);
		return next;
	});
	const listExercises = (0, import_react.useMemo)(() => {
		if (!query.trim()) return loadedExercises;
		const q = query.toLowerCase();
		return loadedExercises.filter((e) => {
			const ptName = nameMap[e.name] ?? translateExerciseName(e.name);
			return e.name.toLowerCase().includes(q) || ptName.toLowerCase().includes(q);
		});
	}, [
		loadedExercises,
		query,
		nameMap
	]);
	const groups = BODY_PARTS.map((bp) => ({
		id: bp.id,
		name: bp.label,
		color: bp.color,
		count: Array.from(selected.values()).filter((e) => getBodyPartForExercise(e) === bp.id).length
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-background",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-border px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [view === "exercises" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setView("groups"),
							className: "text-muted-foreground hover:text-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-5 w-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] uppercase tracking-[0.2em] text-muted-foreground",
							children: "Biblioteca"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-medium capitalize",
							children: view === "groups" ? "Exercícios" : activeLabel
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "text-muted-foreground hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-5 w-5" })
					})]
				}),
				view === "exercises" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-b border-border px-5 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4 shrink-0 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: query,
						onChange: (e) => setQuery(e.target.value),
						placeholder: "Buscar exercício",
						className: "flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground",
						autoFocus: true
					})]
				}),
				(selected.size > 0 || translating) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b border-border px-5 py-2",
					children: [selected.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-medium text-accent",
						children: ["Selecionado: ", selected.size]
					}), translating && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3 w-3 animate-spin" }), " Traduzindo nomes…"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 overflow-y-auto",
					children: view === "groups" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-3 p-4",
						children: groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => handleSelectGroup(group.id),
							className: "relative overflow-hidden rounded-2xl text-left",
							style: {
								background: group.color,
								minHeight: 110
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute right-0 top-0 h-24 w-24 translate-x-6 -translate-y-6 rounded-full bg-white opacity-10" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xl font-bold text-white",
										children: group.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[11px] text-white/50",
										children: "Exercicios"
									}),
									group.count > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-2.5 w-2.5 text-accent-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-medium text-accent-foreground",
											children: group.count
										})]
									})
								]
							})]
						}, group.id))
					}) : loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-6 w-6 animate-spin text-accent" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm",
							children: "Carregando exercicios..."
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "divide-y divide-border/50",
						children: [listExercises.map((ex) => {
							const isSelected = selected.has(ex.id);
							const imgUrl = ex.images[0] ? getExerciseImages(ex)[0] : null;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								onClick: () => toggleExercise(ex),
								className: "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl",
										style: { background: activeColor },
										children: imgUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: imgUrl,
											alt: ex.name,
											className: "h-full w-full object-cover",
											loading: "lazy",
											onError: (e) => {
												e.currentTarget.style.display = "none";
											}
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-base font-bold text-white/40 capitalize",
											children: activeLabel[0] ?? "?"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-sm font-medium leading-snug capitalize",
												children: nameMap[ex.name] ?? translateExerciseName(ex.name)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-xs text-muted-foreground truncate capitalize",
												children: ex.primaryMuscles.join(" · ")
											}),
											ex.equipment && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-0.5 text-[10px] text-muted-foreground/60 capitalize",
												children: ex.equipment
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${isSelected ? "border-accent bg-accent" : "border-border/60"}`,
										children: isSelected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
											className: "h-3.5 w-3.5 text-accent-foreground",
											strokeWidth: 2.5
										})
									})
								]
							}, ex.id);
						}), listExercises.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-12 text-center text-sm text-muted-foreground",
							children: "Nenhum exercício encontrado."
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setSelected(/* @__PURE__ */ new Map()),
						disabled: selected.size === 0,
						className: "flex-1 rounded-xl border border-border py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground disabled:opacity-30",
						children: "Limpar"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => onAdd(Array.from(selected.values()), nameMap),
						disabled: selected.size === 0 || translating,
						className: "flex-1 rounded-xl bg-accent py-3 text-xs font-medium uppercase tracking-wider text-accent-foreground disabled:opacity-30 flex items-center justify-center gap-2",
						children: translating ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3 w-3 animate-spin" }), "Traduzindo…"] }) : `Adicionar${selected.size > 0 ? ` (${selected.size})` : ""}`
					})]
				})
			]
		})
	});
}
//#endregion
export { WorkoutPage as component };
