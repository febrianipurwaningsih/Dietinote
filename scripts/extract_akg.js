// Extract AKG 2019 data from Dietitudy chunk
const fs = require("fs");
const src = fs.readFileSync("/home/z/my-project/research/chunks/3ce9ywvig53nn.js", "utf8");
function grab(name) {
  const re = new RegExp("(?:let |,)" + name + "=(\\[|\\{)");
  const m = re.exec(src);
  const i = m.index + m[0].length - 1;
  let depth = 0, j = i;
  while (j < src.length) {
    if (src[j] === "{" || src[j] === "[") depth++;
    else if (src[j] === "}" || src[j] === "]") { depth--; if (depth === 0) break; }
    j++;
  }
  return src.slice(i, j + 1);
}
const cp = eval(grab("cp"));
const ch = eval(grab("ch"));
const cv = (a) => { const e = {}; cp.forEach((n, i) => e[n] = a[i]); return e; };
const cbArr = eval(grab("cb"));
const cfArr = eval(grab("cf"));
const cxArr = eval(grab("cx"));
const macros = cbArr.map(n => ({ key: n.key, name: n.name, unit: n.unit, values: n.values }));
const vitamins = cfArr.map(n => ({ key: n.key, name: n.name, unit: n.unit, values: n.values }));
const minerals = cxArr.map(n => ({ key: n.key, name: n.name, unit: n.unit, values: n.values }));
const out = { groups: ch, makro: macros, vitamin: vitamins, mineral: minerals };
fs.writeFileSync("/home/z/my-project/research/akg2019.json", JSON.stringify(out));
console.log("groups:", ch.length, "macro:", macros.length, "vitamin:", vitamins.length, "mineral:", minerals.length);
console.log(JSON.stringify(macros[0].values));
console.log("mineral names:", minerals.map(m => m.name).join(", "));
