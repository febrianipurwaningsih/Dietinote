// Extract materials JSON from Dietitudy JS chunk
const fs = require('fs');
const src = fs.readFileSync('/home/z/my-project/research/chunks/3ce9ywvig53nn.js', 'utf8');
const marker = "e.exports=JSON.parse('";
const i = src.indexOf(marker);
const jsonStart = i + marker.length;
let j = jsonStart;
while (j < src.length) {
  if (src[j] === '\\') { j += 2; continue; }
  if (src[j] === "'") break;
  j++;
}
const rawStr = src.slice(jsonStart, j);
console.log('raw length:', rawStr.length);

// Decode JS single-quoted string escapes
let decoded = '';
for (let k = 0; k < rawStr.length; k++) {
  const c = rawStr[k];
  if (c === '\\') {
    const d = rawStr[k + 1];
    if (d === 'n') decoded += '\n';
    else if (d === 't') decoded += '\t';
    else if (d === 'r') decoded += '\r';
    else if (d === 'b') decoded += '\b';
    else if (d === 'f') decoded += '\f';
    else if (d === 'v') decoded += '\v';
    else if (d === '0') decoded += '\0';
    else if (d === 'u') { decoded += String.fromCharCode(parseInt(rawStr.slice(k + 2, k + 6), 16)); k += 5; }
    else decoded += d; // covers \\ \' \" \/ etc.
    k++;
  } else {
    decoded += c;
  }
}
const parsed = JSON.parse(decoded);
const mats = parsed.materials;
console.log('materials:', mats.length);
const cats = {};
for (const m of mats) cats[m.category] = (cats[m.category] || 0) + 1;
console.log(cats);
fs.writeFileSync('/home/z/my-project/research/materials.json', JSON.stringify(mats));
console.log('saved materials.json, size:', fs.statSync('/home/z/my-project/research/materials.json').size);
// List titles for diet categories
for (const m of mats) {
  if (m.category.includes('Gizi Klinik') || m.category.includes('Anak')) {
    console.log('-', m.category, '|', m.title);
  }
}
