const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Viewer: one dialog for videos, design sets and portraits
let set = [], at = 0;
function show(i) {
  at = i;
  const w = set[i];
  // shortcut: videos play through Google Drive's player, move to YouTube/Vimeo or self hosting if traffic hits Drive's limits
  $("v-stage").replaceChildren(w.id
    ? el("iframe", { src: `https://drive.google.com/file/d/${w.id}/preview`, title: w.title, allow: "autoplay; fullscreen", allowFullscreen: true })
    : el("img", { src: "assets/" + w.src, alt: w.title }));
  $("v-title").textContent = w.title;
  $("v-count").textContent = `${i + 1} of ${set.length}`;
  $("v-prev").disabled = i === 0;
  $("v-next").disabled = i === set.length - 1;
}
function open(items, i) { set = items; show(i); $("viewer").showModal(); stop(); }
const step = d => set[at + d] && show(at + d);
$("v-prev").onclick = () => step(-1);
$("v-next").onclick = () => step(1);
$("v-close").onclick = () => $("viewer").close();
$("viewer").onclose = () => { $("v-stage").replaceChildren(); if (!paused) play(now); };
$("viewer").onkeydown = e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); };

// Galleries
function tile({ src, r, alt, title, note, click }) {
  const li = el("li", {}, el("button", { type: "button", onclick: click },
    el("img", { src: "assets/" + src, alt, loading: "lazy" }),
    ...(title ? [el("span", { className: "title-4", textContent: title }), el("span", { className: "caption-2 quiet", textContent: note })] : [])));
  li.style.setProperty("--r", r);
  return li;
}
function filter(cat) {
  const list = VIDEOS.filter(v => v.cat === cat);
  $("videos").replaceChildren(...list.map((v, i) => tile({ ...v, alt: "", note: clock(v.secs), click: () => open(list, i) })));
  for (const b of $("filters").children) b.ariaPressed = b.dataset.cat === cat;
}
for (const cat of new Set(VIDEOS.map(v => v.cat)))
  $("filters").append(el("button", { type: "button", className: "title-4", textContent: `${cat} ${VIDEOS.filter(v => v.cat === cat).length}`, onclick: () => filter(cat) }));
[...new Set(VIDEOS.map(v => v.cat))].forEach((cat, i) => $("filters").children[i].dataset.cat = cat);
filter(VIDEOS[0].cat);
$("designs").append(...DESIGNS.map(d => tile({ src: d.cover, r: d.items[0].r, alt: d.items[0].title, title: d.brand, note: `${d.work}, ${d.items.length} pieces`, click: () => open(d.items, 0) })));
$("photos").append(...PORTRAITS.map((p, i) => tile({ ...p, alt: p.title, title: "", click: () => open(PORTRAITS, i) })));

// Hero strip: clips play one after another under a moving playhead
const clips = [[130, "Cali Dining, open fire"], [99, "Buba Nails, three shades"], [153, "Part time trading"], [139, "Highlands cabin, vertical"], [118, "Carnival"], [116, "Slam dunk"]].map(([k, title]) => {
  const video = el("video", { src: `assets/hero/${k}.mp4`, poster: `assets/hero/${k}.jpg`, muted: true, playsInline: true, preload: "metadata" });
  const button = el("button", { type: "button", ariaLabel: `Watch ${title}`, onclick: () => { const i = VIDEOS.findIndex(v => v.title === title); open(VIDEOS, i); } }, video);
  $("strip").append(button);
  return { video, button, title };
});
let now = 0, paused = still;
const shown = () => clips.filter(c => c.button.offsetParent);
function stop() { clips.forEach(c => c.video.pause()); }
function play(i) {
  stop();
  now = i % shown().length;
  clips.forEach((c, j) => c.button.classList.toggle("on", j === now));
  $("now").textContent = clips[now].title;
  if (!paused) clips[now].video.play().catch(() => {}); // autoplay can be blocked, the poster stays
}
clips.forEach((c, i) => c.video.onended = () => { c.video.currentTime = 0; play(i + 1); });
$("pause").onclick = () => { paused = !paused; $("pause").textContent = paused ? "Play" : "Pause"; paused ? stop() : play(now); };
function frame() {
  const v = clips[now].video, w = $("strip").clientWidth;
  $("playhead").style.transform = `translateX(${(now + v.currentTime / (v.duration || 1)) / shown().length * w}px)`;
  requestAnimationFrame(frame);
}
if (still) $("now").textContent = "Choose a clip to watch it"; else { play(0); frame(); }
new IntersectionObserver(([e]) => { if (!paused && !$("viewer").open) e.isIntersecting ? play(now) : stop(); }).observe($("strip"));

// Tagline: words light up as they cross the trigger line
const words = $("tagline").textContent.split(" ").map(w => el("i", { textContent: w }));
$("tagline").replaceChildren(...words.flatMap(w => [w, " "]));
const lit = new IntersectionObserver(es => es.filter(e => e.isIntersecting || e.boundingClientRect.top < 0)
  .forEach((e, i) => { e.target.style.transitionDelay = i * 60 + "ms"; e.target.classList.add("lit"); lit.unobserve(e.target); }), { rootMargin: "0px 0px -30% 0px" });
words.forEach(w => lit.observe(w));

// Nav: mark the section in view
const links = [...document.querySelectorAll(".nav a")];
const spy = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach(e =>
  links.forEach(a => a.hash === "#" + e.target.id ? a.ariaCurrent = "true" : a.removeAttribute("aria-current"))), { rootMargin: "-50% 0px -50% 0px" });
document.querySelectorAll("main section[id]").forEach(s => spy.observe(s));
