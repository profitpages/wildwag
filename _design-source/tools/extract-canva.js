// node tools/extract-canva.js site-home.html  -> per data-template-id: text | image | colors | font size/weight
const fs = require('fs');
const s = fs.readFileSync(process.argv[2], 'utf8').split('\\"').join('"');
const re = /"([a-z][a-z0-9-]+)":\{"A\?":"O","A":\{/g;
let m; const keys = [];
while ((m = re.exec(s))) keys.push([m[1], m.index]);
for (let i = 0; i < keys.length; i++) {
  const [k, idx] = keys[i];
  const chunk = s.slice(idx, keys[i + 1] ? keys[i + 1][1] : idx + 3000).slice(0, 3000);
  const t = (chunk.match(/^"[^"]+":\{"A\?":"O","A":\{"A":\{"A\?":"A","A":"([^"]*)"/) || [])[1];
  const url = (chunk.match(/https:\/\/[^"]+/) || [])[0];
  const cols = [...new Set(chunk.match(/#[0-9a-fA-F]{6}\b/g) || [])].join(',');
  const sz = (chunk.match(/"K":\{"A\?":"C","A":([\d.]+)/) || [])[1];
  const w = (chunk.match(/"G":\{"A\?":"A","A":"(\w+)"/) || [])[1];
  console.log(k + ' | ' + (t || '') + (url ? ' | IMG ' + url.slice(0, 110) : '') + (cols ? ' | ' + cols : '') + (sz ? ' | ' + sz : '') + (w ? ' ' + w : ''));
}
