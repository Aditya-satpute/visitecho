{
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* Example notes, and which of them belong together. */
const notes = {
  context: "Context window", working: "Working memory", false: "False memories", hallucination: "Hallucination",
  dopamine: "Dopamine", reward: "Reinforcement learning", agents: "Agentic AI", method: "Scientific method",
};
const ties = [
  ["context", "working"], ["working", "false"], ["false", "hallucination"],
  ["dopamine", "reward"], ["reward", "agents"], ["agents", "method"],
];

/* Reciprocal Rank Fusion, the way Echo does it: each list adds 1 / (60 + position). */
const lists = { words: ["Hallucination", "Open-weight models"], meaning: ["False memories", "Hallucination", "Overconfidence"] };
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
  ["Context window", "Working memory", "because both think better with less in view"],
  ["Reinforcement learning", "Dopamine", "because both learn from surprise"],
  ["Agentic AI", "Scientific method", "because both guess, test and look again"],
  ["Hallucination", "False memories", "because both fill a gap with what sounds right"],
];
if (!calm) pairs.forEach(([a, b, why], i) => setTimeout(() => {
  $("pair").style.opacity = 0;
  setTimeout(() => { $("pair").innerHTML = `<b>${a}</b> and <b>${b}</b>, ${why}`; $("pair").style.opacity = 1; }, 350);
}, 4000 * (i + 1)));

/* Many scattered notes. As you scroll, eight drift together and connect. */
const canvas = $("field"), pen = canvas.getContext("2d"), top = $("top");
const wide = { working: [.6, .27], false: [.72, .2], hallucination: [.86, .27], context: [.56, .45], reward: [.78, .46], dopamine: [.92, .45], agents: [.72, .6], method: [.87, .61] };
const slim = { working: [.16, .51], false: [.42, .45], hallucination: [.72, .47], context: [.16, .59], reward: [.5, .57], dopamine: [.8, .58], agents: [.4, .65], method: [.74, .65] };
const above = new Set(["working", "false", "reward", "dopamine"]);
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
    const half = pen.measureText(notes[id]).width / 2 + 10;
    pen.globalAlpha = link;
    pen.fillText(notes[id], Math.min(w - half, Math.max(half, id === "working" ? x - 45 : x)), above.has(id) ? y - 18 : y + 28);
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
