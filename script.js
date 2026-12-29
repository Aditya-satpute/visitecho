{
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* Notes and connections, taken from Echo's own starter notes (src/lib/starter.ts). */
const notes = {
  training: ["Training", "Showing up matters more than a hard session.", "#5cbcd0"],
  week: ["Weekly exercise plan", "Monday: upper body, push-ups and rows", "#ecc462"],
  rag: ["RAG architecture", "First find the right notes, then answer.", "#de7c52"],
  ideation: ["Ideation", "What did I already work out, and then forget?", "#bedade"],
  nutrition: ["Nutrition", "Simple meals I can repeat beat a perfect diet.", "#ecc462"],
  academics: ["Academics", "Two focused blocks of 45 minutes.", "#bedade"],
  agents: ["Agentic AI", "A chatbot answers. An agent works towards a goal.", "#5cbcd0"],
  semantic: ["Semantic connections", "Two notes can be about the same thing.", "#de7c52"],
};
const steady = "Small and steady lasts", look = "Look it up before you answer";
const ties = [
  ["training", "week", steady, "Both choose turning up again over doing something impressive once.", "Showing up matters more than a hard session", "A plan I can keep is better than a plan that looks impressive"],
  ["nutrition", "week", steady, "Food and exercise follow one rule here: pick what you can keep doing.", "Simple meals I can repeat beat a perfect diet I drop after a week", "A plan I can keep is better than a plan that looks impressive"],
  ["training", "academics", steady, "Short, regular effort carries both your training and your studies.", "On a bad day, ten minutes still counts", "A short review every day makes exam week calm"],
  ["rag", "agents", look, "Echo and a good agent share a habit: find the facts first, then respond.", "first find the right notes, then let the model answer from them", "An agent should look things up before it acts"],
  ["ideation", "semantic", look, "The first idea was to bring old thoughts back, and connecting by meaning is how it happens.", "Find an old idea at the moment it becomes useful", "An old idea turns up next to a new one"],
  ["ideation", "rag", look, "The wish for answers from your own notes became the rule that every point needs a source.", "Answer from my own notes, and say so when they hold nothing", "An answer without a source is only a guess"],
];

/* Pick a note, see what it is tied to. */
$("notes").innerHTML = Object.entries(notes).map(([id, [title, line, colour]]) =>
  `<button type="button" id="note-${id}" style="--c:${colour}"><i></i><span><b>${title}</b><span>${line}</span></span></button>`).join("");
const pick = (id) => {
  const mine = ties.filter((t) => t[0] === id || t[1] === id);
  for (const key in notes) {
    const button = $("note-" + key);
    button.setAttribute("aria-pressed", key === id);
    button.classList.toggle("tied", key !== id && mine.some((t) => t.includes(key)));
  }
  $("ties").innerHTML = `<h3>${mine[0][2]}</h3><ul>` + mine.map(([a, b, , why, one, two]) =>
    `<li><b>${notes[a][0]} and ${notes[b][0]}</b><p>${why}</p><q>${one}</q><q>${two}</q></li>`).join("") + "</ul>";
};
for (const id in notes) $("note-" + id).onclick = () => pick(id);
pick("week");

/* Reciprocal Rank Fusion, the way Echo does it: each list adds 1 / (60 + position). */
const lists = { words: ["Weekly exercise plan", "Agentic AI"], meaning: ["Nutrition", "Weekly exercise plan", "Training"] };
const search = (mode) => {
  const found = new Map();
  for (const by of mode === "both" ? ["words", "meaning"] : [mode])
    lists[by].forEach((title, i) => {
      const hit = found.get(title) ?? { title, score: 0, by: [] };
      hit.score += 1 / (61 + i);
      hit.by.push(by);
      found.set(title, hit);
    });
  $("hits").innerHTML = [...found.values()].sort((a, b) => b.score - a.score).map((h) =>
    `<li class="${h.by.length > 1 ? "two" : ""}"><b>${h.title}</b><span>${h.by.length > 1 ? "Found by both" : h.by[0] === "words" ? "Words" : "Meaning"}</span></li>`).join("");
  for (const m of ["words", "meaning", "both"]) $("by-" + m).setAttribute("aria-pressed", m === mode);
};
for (const m of ["words", "meaning", "both"]) $("by-" + m).onclick = () => search(m);
search("both");

/* Guaranteed shares of the context budget (docs/ai-system.md). */
$("budget").innerHTML = [["Your notes", 40], ["This conversation", 20], ["Folders, tags and titles", 12], ["Background", 10], ["Past discussions", 10], ["Related notes", 8]]
  .map(([name, share]) => `<li style="--w:${share * 2.5}%"><span>${name}</span><span>${share}%</span><i></i></li>`).join("");

/* The line under the title goes round once, then rests. */
const pairs = [
  ["Training", "Academics", "because short, regular effort carries both"],
  ["RAG architecture", "Agentic AI", "because both find the facts first"],
  ["Ideation", "Semantic connections", "because an old idea can meet a new one"],
  ["Nutrition", "Weekly exercise plan", "because both pick what you can keep doing"],
];
if (!calm) pairs.forEach(([a, b, why], i) => setTimeout(() => {
  $("pair").style.opacity = 0;
  setTimeout(() => { $("pair").innerHTML = `<b>${a}</b> and <b>${b}</b>, ${why}`; $("pair").style.opacity = 1; }, 350);
}, 4000 * (i + 1)));

/* Many scattered notes. As you scroll, eight drift together and connect. */
const canvas = $("field"), pen = canvas.getContext("2d"), top = $("top");
const wide = { training: [.6, .27], week: [.72, .2], nutrition: [.86, .27], academics: [.56, .45], rag: [.78, .46], agents: [.92, .41], ideation: [.72, .6], semantic: [.87, .61] };
const slim = { training: [.12, .5], week: [.42, .45], nutrition: [.72, .47], academics: [.16, .59], rag: [.5, .57], agents: [.8, .58], ideation: [.4, .65], semantic: [.74, .65] };
const above = new Set(["training", "week", "rag", "agents"]);
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dust = Array.from({ length: 420 }, () => [random(), random(), 1.5 + random() * 2.5]);
const from = Object.fromEntries(Object.keys(notes).map((id) => [id, [random(), random()]]));
let w, h, queued = false;

const draw = () => {
  queued = false;
  const p = Math.min(1, Math.max(0, scrollY / innerHeight)), move = 1 - (1 - p) ** 3;
  top.classList.toggle("solid", scrollY > innerHeight * 2 - 70);
  if (scrollY > innerHeight * 2.1) return;
  pen.clearRect(0, 0, w, h);
  pen.fillStyle = "#fff";
  const count = w < 760 ? 170 : dust.length;
  pen.globalAlpha = .42 - .2 * p;
  for (const [x, y, size] of dust.slice(0, count)) pen.fillRect(x * w, y * h - p * size * 12, size, size);
  const goal = w < 760 ? slim : wide, at = {};
  for (const id in goal) at[id] = [0, 1].map((k) => (from[id][k] + (goal[id][k] - from[id][k]) * move) * (k ? h : w));
  const link = Math.max(0, (p - .45) / .55);
  pen.globalAlpha = .75 * link;
  pen.strokeStyle = "#fff";
  pen.beginPath();
  for (const [a, b] of ties) {
    pen.moveTo(...at[a]);
    pen.lineTo(at[a][0] + (at[b][0] - at[a][0]) * link, at[a][1] + (at[b][1] - at[a][1]) * link);
  }
  pen.stroke();
  pen.font = `500 ${w < 760 ? 13 : 15}px "Host Grotesk", sans-serif`;
  pen.textAlign = "center";
  for (const id in at) {
    const [x, y] = at[id], size = 5 + 7 * p;
    pen.globalAlpha = .6 + .4 * p;
    pen.fillRect(x - size / 2, y - size / 2, size, size);
    if (w < 760 && notes[id][0].length > 13) continue;
    pen.globalAlpha = link;
    pen.fillText(notes[id][0], x, above.has(id) ? y - 18 : y + 28);
  }
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
const fit = () => {
  const ratio = Math.min(2, devicePixelRatio || 1);
  w = canvas.clientWidth; h = canvas.clientHeight;
  canvas.width = w * ratio; canvas.height = h * ratio;
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  draw();
};
addEventListener("scroll", queue, { passive: true });
new ResizeObserver(fit).observe(canvas);
document.fonts?.ready.then(queue);
}
