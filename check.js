// Run "node check.js" after editing work.js: fails if an image is missing or a Drive id is malformed.
const fs = require("fs"), assert = require("assert");
const { VIDEOS, DESIGNS, PORTRAITS } = new Function(fs.readFileSync("work.js", "utf8") + "return {VIDEOS,DESIGNS,PORTRAITS}")();
for (const w of [...VIDEOS, ...DESIGNS.flatMap(d => [{ ...d.items[0], src: d.cover }, ...d.items]), ...PORTRAITS]) {
  assert(fs.existsSync("assets/" + w.src), "missing image: " + w.src);
  assert(w.title && w.r > 0, "missing title or ratio: " + w.src);
}
VIDEOS.forEach(v => assert(/^[\w-]{25,}$/.test(v.id), "bad Drive id: " + v.title));
const js = fs.readFileSync("app.js", "utf8");
for (const [, t] of js.matchAll(/\[\d+, "([^"]+)"\]/g)) assert(VIDEOS.some(v => v.title === t), "hero clip not in VIDEOS: " + t);
console.log("ok", VIDEOS.length, "videos,", DESIGNS.flatMap(d => d.items).length, "designs,", PORTRAITS.length, "portraits");
