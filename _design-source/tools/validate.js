// Trailz theme validator — run from the theme root: node _design-source/tools/validate.js
// Checks what Theme Check misses: template/section-group settings vs schemas, select/range/scheme values,
// preset settings, empty defaults, option-label length, missing translation keys and undefined global settings.
const fs = require('fs');
const schemaLocale = (() => { try { return JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'locales', 'en.default.schema.json'), 'utf8')); } catch { return {}; } })();
const tr = (v) => (v.startsWith('t:') ? v.slice(2).split('.').reduce((o, k) => (o == null ? undefined : o[k]), schemaLocale) : v);
const path = require('path');
const errs = [];
const schemas = {};
for (const f of fs.readdirSync('sections').filter((n) => n.endsWith('.liquid'))) {
  const src = fs.readFileSync(path.join('sections', f), 'utf8');
  const m = src.match(/\{% schema %\}([\s\S]*?)\{% endschema %\}/);
  if (!m) { errs.push(`${f}: no schema`); continue; }
  try { schemas[f.replace('.liquid', '')] = JSON.parse(m[1]); } catch (e) { errs.push(`${f}: schema JSON ${e.message}`); }
}
const data = JSON.parse(fs.readFileSync('config/settings_data.json', 'utf8'));
const schemeIds = new Set(Object.keys(data.current.color_schemes || {}));
const byId = (arr) => new Map((arr || []).filter((s) => s.id).map((s) => [s.id, s]));
const TEXTY = ['text', 'textarea', 'richtext', 'inline_richtext', 'url', 'html', 'liquid'];
const check = (where, def, val) => {
  if (!def) return;
  if ((def.type === 'select' || def.type === 'radio') && !def.options.some((o) => o.value === String(val))) errs.push(`${where}: "${val}" not in options`);
  if (def.type === 'color_scheme' && !schemeIds.has(val)) errs.push(`${where}: unknown scheme ${val}`);
  if (def.type === 'range' && (val < def.min || val > def.max || (val - def.min) % def.step !== 0)) errs.push(`${where}: range ${val} invalid`);
};
const labels = (where, s) => {
  (s.options || []).forEach((o) => {
    const label = tr(String(o.label));
    if (label === undefined) errs.push(`${where}: missing translation ${o.label}`);
    else if (label.length > 50) errs.push(`${where}: option label >50 chars`);
  });
  if (s.default === '' && TEXTY.includes(s.type)) errs.push(`${where}: empty default`);
  if (s.type === 'range' && (s.max - s.min) / s.step > 101) errs.push(`${where}: range >101 steps`);
};
for (const [name, sc] of Object.entries(schemas)) {
  const ids = new Set();
  for (const s of sc.settings || []) {
    labels(`${name}.${s.id || s.type}`, s);
    if (!s.id) continue;
    if (ids.has(s.id)) errs.push(`${name}: duplicate id ${s.id}`);
    ids.add(s.id);
    if (s.default !== undefined) check(`${name}.${s.id} default`, s, s.default);
  }
  const blocks = new Map((sc.blocks || []).map((b) => [b.type, b]));
  for (const b of sc.blocks || []) for (const s of b.settings || []) { labels(`${name}/${b.type}.${s.id || s.type}`, s); if (s.id && s.default !== undefined) check(`${name}/${b.type}.${s.id} default`, s, s.default); }
  for (const p of sc.presets || []) {
    const ps = byId(sc.settings);
    for (const [k, v] of Object.entries(p.settings || {})) ps.has(k) ? check(`${name} preset ${p.name}.${k}`, ps.get(k), v) : errs.push(`${name} preset ${p.name}: unknown ${k}`);
    for (const b of p.blocks || []) {
      const bt = blocks.get(b.type);
      if (!bt) { if (b.type !== '@app') errs.push(`${name} preset ${p.name}: unknown block ${b.type}`); continue; }
      const bs = byId(bt.settings);
      for (const [k, v] of Object.entries(b.settings || {})) bs.has(k) ? check(`${name} preset ${p.name}/${b.type}.${k}`, bs.get(k), v) : errs.push(`${name} preset ${p.name}/${b.type}: unknown ${k}`);
    }
  }
}
const tpl = (file) => {
  const j = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
  for (const k of j.order || []) if (!j.sections[k]) errs.push(`${file}: order has missing ${k}`);
  for (const [key, sec] of Object.entries(j.sections)) {
    const sc = schemas[sec.type];
    if (!sc) { errs.push(`${file}: unknown section ${sec.type}`); continue; }
    const ids = byId(sc.settings);
    for (const [k, v] of Object.entries(sec.settings || {})) ids.has(k) ? check(`${file} ${key}.${k}`, ids.get(k), v) : errs.push(`${file} ${key}: unknown setting ${k}`);
    const blocks = new Map((sc.blocks || []).map((b) => [b.type, b]));
    for (const [bk, b] of Object.entries(sec.blocks || {})) {
      const bt = blocks.get(b.type);
      if (!bt) { errs.push(`${file} ${key}: unknown block ${b.type}`); continue; }
      const bs = byId(bt.settings);
      for (const [k, v] of Object.entries(b.settings || {})) bs.has(k) ? check(`${file} ${key}.${bk}.${k}`, bs.get(k), v) : errs.push(`${file} ${key}.${bk}: unknown ${k}`);
    }
    for (const bk of sec.block_order || []) if (!sec.blocks || !sec.blocks[bk]) errs.push(`${file} ${key}: block_order missing ${bk}`);
  }
  if (Object.keys(j.sections).length > 25) errs.push(`${file}: >25 sections`);
};
for (const d of ['templates', 'templates/customers']) for (const f of fs.readdirSync(d).filter((n) => n.endsWith('.json'))) tpl(path.join(d, f));
tpl('sections/header-group.json');
tpl('sections/footer-group.json');
// translations
const loc = JSON.parse(fs.readFileSync('locales/en.default.json', 'utf8'));
const has = (k) => k.split('.').reduce((o, p) => (o && o[p] !== undefined ? o[p] : undefined), loc) !== undefined;
const gids = new Set(JSON.parse(fs.readFileSync('config/settings_schema.json', 'utf8')).flatMap((g) => (g.settings || []).map((s) => s.id).filter(Boolean)));
for (const d of ['sections', 'snippets', 'layout']) for (const f of fs.readdirSync(d).filter((n) => n.endsWith('.liquid'))) {
  const src = fs.readFileSync(path.join(d, f), 'utf8');
  for (const m of src.matchAll(/['"]([a-z_]+(?:\.[a-z0-9_]+)+)['"]\s*\|\s*t\b/g)) if (!has(m[1])) errs.push(`${f}: missing translation ${m[1]}`);
  for (const m of src.matchAll(/(?<![.\w])settings\.([a-z_0-9]+)/g)) if (!gids.has(m[1])) errs.push(`${f}: undefined global settings.${m[1]}`);
}
console.log(errs.length ? [...new Set(errs)].join('\n') : 'NO ERRORS');
process.exitCode = errs.length ? 1 : 0;
