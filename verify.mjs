// Site check for the CSA Hub. Run: node verify.mjs
// Part 1 checks the data and privacy rules. Part 2 opens the real page in a
// headless browser (Playwright) and exercises every view, search, copy and filter.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const root = path.dirname(new URL(import.meta.url).pathname);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data.json'), 'utf8'));
const updates = JSON.parse(fs.readFileSync(path.join(root, 'updates.json'), 'utf8'));
const deptNames = new Set(data.departments.map(d => d.name));

/* ---------- Part 1: data and privacy ---------- */
assert.equal(data.departments.length, 10);
for (const d of data.departments) for (const k of ['purpose', 'provides', 'needs', 'influences', 'when']) assert.ok(d[k] && d[k].length, `${d.name} is missing ${k}`);
for (const d of data.departments) assert.ok(data.people[d.name]?.lead, `${d.name} has no lead`);
assert.equal(new Set(data.resources.map(r => r.href)).size, data.resources.length, 'Each resource link should appear once');
for (const r of data.resources) {
  assert.ok(deptNames.has(r.department), `Unknown department on ${r.title}`);
  if (!/^https:\/\//.test(r.href)) { assert.match(r.href, /^\.\//, `Unexpected link: ${r.href}`); const local = path.join(root, r.href.endsWith('/') ? r.href + 'index.html' : r.href); assert.ok(fs.existsSync(local), `Missing local file ${r.href}`); }
}
for (const s of data.situations) {
  for (const t of s.use) assert.ok(data.resources.some(r => r.title === t), `Workflow ${s.id} names a missing resource: ${t}`);
  for (const n of s.call) assert.ok(deptNames.has(n), `Workflow ${s.id} has unknown lead ${n}`);
  for (const l of s.loopIn || []) { assert.ok(deptNames.has(l.dept), `Workflow ${s.id} loops in unknown ${l.dept}`); assert.ok(!s.call.includes(l.dept), `Workflow ${s.id} loops in its own lead`); assert.ok(data.departments.find(d => d.name === l.dept).when.includes(l.when), `Workflow ${s.id}: "${l.when}" is not in ${l.dept}'s Bring us in when list`); }
}
for (const removed of ['CSS Connect', 'PBIS Celebration Help', 'Parent University Courses', 'GRPS ENDS Dashboard']) assert.ok(!data.resources.some(x => x.title === removed));
assert.ok(!data.resources.some(x => x.href === 'https://grps.org/' || x.href === 'https://csa-resource-center.melatkins2.chatgpt.site'));
const approvedReports = ['forecasting-mtss-grps-july-2025.pdf', 'grps-chronic-absenteeism-2025-26.pdf', 'grps-tiered-fidelity-inventory-2025-26.pdf'];
assert.deepEqual(fs.readdirSync(root).filter(x => /\.(pdf|docx)$/i.test(x)).sort(), approvedReports.sort());
assert.ok(!/\b\d{3}[.\- ]\d{3}[.\- ]\d{4}\b/.test(JSON.stringify(data.people) + JSON.stringify(data.office) + html), 'Personal phone numbers must not be published');
assert.equal(data.leadership.expectations.length, 6);
assert.equal(data.leadership.cases.length, 40);
for (const c of data.leadership.cases) { assert.match(c.href, /^https:\/\//); assert.ok(c.title && c.access); }
const embedded = id => JSON.parse(html.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`))[1].replace(/<\\\//g, '</'));
assert.deepEqual(embedded('embedded-resource-data'), data, 'Run node tools/embed-data.mjs: the backup copy of data.json in index.html is out of date');
assert.deepEqual(embedded('embedded-updates'), updates, 'Run node tools/embed-data.mjs: the backup copy of updates.json in index.html is out of date');
console.log(`PASS data: 10 departments, ${data.situations.length} workflows, ${data.resources.length} unique resources, approved reports only, no phone numbers, backup copies current.`);

/* ---------- Part 2: the page in a real browser ---------- */
let chromium;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { console.log('SKIP browser checks: Playwright is not installed here.'); process.exit(0); }
const types = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.pdf': 'application/pdf', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p; if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const errors = [];
async function open(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.slice(0, -1) });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (opts.offline) await p.route(/(data|updates)\.json/, r => r.abort());
  if (opts.sample) await p.route(/updates\.json/, r => r.fulfill({ json: { ...updates, month: 'Nov.', items: [{ department: 'Extended Learning', director: 'Sample Director', title: 'Sample item', summary: 'Summary', ask: 'Sample ask', month: 'Nov.', until: null }] } }));
  return p;
}
const visible = p => p.evaluate(() => [...document.querySelectorAll('.view')].filter(v => !v.hidden).map(v => v.id).join());
try {
  const p = await open({ width: 1366, height: 900 });
  await p.goto(base); await p.waitForSelector('#home-chips a');
  assert.equal(await visible(p), 'view-home');
  assert.equal(await p.$$eval('#home-chips a', a => a.length), 7);
  for (const [q, want] of [['kid keeps being absent', 'A scholar keeps missing school'], ['nurse medication', 'A health, medication, or Medicaid question'], ['grant spending', 'Title I or grant spending'], ['mental health crisis', 'A scholar needs mental-health support'], ['transcript', 'Enrollment, records, or a barrier at home']]) {
    await p.fill('#finder-input', q); assert.equal(await p.textContent('#results-body .result strong'), want, `Search "${q}"`);
  }
  for (const sel of ['#finder-input']) { const [fg, bg] = await p.$eval(sel, e => [getComputedStyle(e).color, getComputedStyle(e.closest('form')).backgroundColor]); assert.notEqual(fg, bg, 'Search text must be visible'); assert.notEqual(fg, 'rgb(255, 255, 255)', 'Search text must not be white'); }
  await p.fill('#finder-input', 'Kyle'); assert.match(await p.textContent('#results-body'), /Kyle Krol/);
  await p.fill('#finder-input', 'xyzzy'); assert.match(await p.textContent('#results-title'), /Nothing found/);
  await p.fill('#finder-input', 'absent'); await p.press('#finder-input', 'Enter'); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(() => location.hash), '#workflows/attendance');
  assert.equal(await visible(p), 'view-workflow');
  assert.ok(await p.$$eval('#wf-path > li', l => l.length) >= 4);
  assert.match(await p.textContent('#wf-call'), /Matt Kaindl/);
  await p.click('#copy-path'); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), base + '#workflows/attendance');
  for (const s of data.situations) { await p.goto(base + '#workflows/' + s.id); await p.waitForTimeout(80); assert.equal(await p.textContent('#wf-title'), s.label); }
  for (const d of data.departments) { const slug = d.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-'); await p.goto(base + '#team/' + slug); await p.waitForTimeout(80); assert.equal(await p.textContent('#dept-title'), d.name); }
  for (const [legacy, now] of [['#departments/health-services', '#team/health-services'], ['#help/attendance', '#workflows/attendance'], ['#asks', '#month'], ['#updates', '#month'], ['#resources', '#library'], ['#departments', '#team']]) { await p.goto(base + legacy); await p.waitForTimeout(120); assert.equal(await p.evaluate(() => location.hash), now, `Old link ${legacy}`); }
  await p.goto(base + '#team'); await p.waitForTimeout(100); assert.notEqual(await p.$eval('#people-search', e => getComputedStyle(e).color), 'rgb(255, 255, 255)', 'People search text must be visible'); await p.fill('#people-search', 'Adams'); assert.match(await p.textContent('#people-results'), /LyRee Adams/);
  await p.goto(base + '#library'); await p.waitForTimeout(100);
  assert.equal(await p.$$eval('.lib-group', g => g.length), new Set(data.resources.map(r => r.department)).size);
  await p.fill('#lib-search', 'Title I'); assert.ok(await p.$$eval('#lib-list .res', r => r.length) >= 4);
  await p.fill('#lib-search', ''); await p.selectOption('#lib-dept', 'Health Services'); assert.equal(await p.$$eval('#lib-list .res', r => r.length), data.resources.filter(r => r.department === 'Health Services').length);
  await p.goto(base + '#leadership/cases'); await p.waitForTimeout(100);
  assert.equal(await p.$$eval('#case-list article', a => a.length), 40);
  await p.fill('#case-search', 'Compensation Reform'); assert.equal(await p.$$eval('#case-list article', a => a.length), 1);
  await p.click('#case-list button'); await p.waitForTimeout(150);
  assert.equal(await p.evaluate(() => location.hash), '#leadership/facilitation');
  await p.click('#copy-guide'); await p.waitForTimeout(150); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /DECISION TO FRAME[\s\S]*55–60/);
  for (const tab of ['expectations', 'priorities', 'spotlights', 'presentations']) { await p.goto(base + '#leadership/' + tab); await p.waitForTimeout(80); assert.equal(await p.$eval('#lead-' + tab, e => e.hidden), false); }
  await p.goto(base + '#month'); await p.waitForTimeout(150);
  assert.equal(await visible(p), 'view-month');
  if (!(updates.items || []).some(x => x.ask)) { assert.equal(await p.$eval('#ask-badge', e => getComputedStyle(e).display), 'none', 'Badge hidden when there are no asks'); assert.match(await p.textContent('#across'), /No open asks yet/); }
  assert.equal(await p.$$eval('#across .m-card', c => c.length), 3);
  assert.equal(await p.$$eval('#across .c-navy li', l => l.length), Math.max(1, (updates.sharedWork || []).length), 'Shared work list');
  assert.equal(await p.$eval('#my-view', e => e.hidden), true, 'Your view waits for a department');
  await p.selectOption('#my-dept', 'Extended Learning'); await p.waitForTimeout(100);
  assert.equal(await p.evaluate(() => location.hash), '#month/extended-learning');
  assert.equal(await p.$$eval('#my-view .m-card', c => c.length), 3);
  assert.match(await p.textContent('#my-view'), /Planning after-school or summer/);
  assert.ok(await p.$$eval('#touch-tiles a', a => a.length) >= 2);
  await p.goto(base + '#workflows'); await p.goto(base + '#month'); await p.waitForTimeout(150);
  assert.equal(await p.$eval('#my-dept', e => e.value), 'Extended Learning', 'The department choice is remembered');
  await p.goto(base + '#month/health-services'); await p.waitForTimeout(150);
  assert.equal(await p.$eval('#my-dept', e => e.value), 'Health Services', 'A department link opens that view');
  const s = await open({ width: 1366, height: 900 }, { sample: true }); await s.goto(base + '#month'); await s.waitForTimeout(200);
  assert.match(await s.textContent('#across'), /Sample ask/); assert.equal(await s.textContent('#ask-badge'), '1'); assert.match(await s.textContent('#month-eyebrow'), /November/);
  await s.selectOption('#my-dept', 'Extended Learning'); await s.waitForTimeout(100); assert.match(await s.textContent('#my-view'), /Sample ask/);
  const o = await open({ width: 1366, height: 900 }, { offline: true }); await o.goto(base + '#workflows/health'); await o.waitForTimeout(250);
  assert.equal(await o.textContent('#wf-title'), 'A health, medication, or Medicaid question', 'Backup copy works when data.json cannot load');
  for (const h of ['', '#workflows', '#workflows/mental-health', '#team', '#team/extended-learning', '#month', '#month/extended-learning', '#library', '#leadership/cases', '#leadership/facilitation']) {
    const m = await open({ width: 390, height: 844 }); await m.goto(base + h); await m.waitForTimeout(150);
    assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Sideways scroll on a phone at ${h || 'home'}`);
    await m.context().close();
  }
  assert.deepEqual(errors, [], 'The page logged errors');
  console.log('PASS browser: search, workflows, copy link, departments, old links, people, library, cases, facilitator guide, this month (your view, asks, shared work, wins), backup data, and phone width.');
} finally { await browser.close(); server.close(); }
