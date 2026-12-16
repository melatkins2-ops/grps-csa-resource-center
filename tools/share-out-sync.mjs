// Share out sync: copies the rows directors ticked "Share out" in their
// CSA Monthly Updates files into updates.json and the copy embedded in
// index.html (used if updates.json can't load).
//
// Usage: node tools/share-out-sync.mjs rows.json
// rows.json = {"month":"Oct.","rows":[[Department, Director, Task/Activity,
//   Comments, Need from Mel or the team, Share out, Until], ...],
//   "sharedWork":[[Shared work, Search words, Mentioned this month by, Lead owner,
//   Agreement, Status], ...]}   (sharedWork is optional)
// This is exactly the 'Monthly updates' tab of the CSA Leadership Team
// Tracker (columns A:G, without the header row).
//
// Rows ticked earlier stay up until their Until date has passed. Rows with
// no Until date stay while their month is the one in review.
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const today = isoDate(new Date());

function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function parseUntil(value) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : isoDate(d);
}
const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();

const current = JSON.parse(fs.readFileSync(new URL('updates.json', root), 'utf8'));
const fresh = (input.rows || [])
  .filter(r => clean(r[5]).toLowerCase() === 'yes' && clean(r[2]))
  .map(r => ({
    department: clean(r[0]),
    director: clean(r[1]),
    title: clean(r[2]),
    summary: clean(r[3]),
    ask: clean(r[4]),
    month: input.month,
    until: parseUntil(r[6]),
  }))
  .filter(item => !item.until || item.until >= today);

const key = item => `${item.department}|${item.title}`.toLowerCase();
const freshKeys = new Set(fresh.map(key));
// Keep earlier items that still have a future Until date and were not re-sent.
const carried = (current.items || []).filter(item =>
  item.until && item.until >= today && !freshKeys.has(key(item)));

// Shared work: the tracker's 'Shared work' tab, columns A:F without the header row
// (Shared work, Search words, Mentioned this month by, Lead owner, Agreement, Status).
// Sent as input.sharedWork; when it is left out, the current list is kept.
const sharedWork = Array.isArray(input.sharedWork)
  ? input.sharedWork.filter(r => clean(r[0])).map(r => ({
      title: clean(r[0]),
      departments: clean(r[2]).split(/\s*,\s*/).filter(d => d && !/^not mentioned/i.test(d)),
      owner: clean(r[3]),
      agreement: clean(r[4]),
      status: clean(r[5]),
    }))
  : (current.sharedWork || []);

const next = { ...current, updated: today, month: input.month, items: [...fresh, ...carried], sharedWork };
const text = JSON.stringify(next, null, 2);
fs.writeFileSync(new URL('updates.json', root), text + '\n');

const htmlPath = new URL('index.html', root);
const html = fs.readFileSync(htmlPath, 'utf8');
const pattern = /(<script type="application\/json" id="embedded-updates">)[\s\S]*?(<\/script>)/;
if (!pattern.test(html)) throw new Error('index.html is missing the embedded-updates block');
fs.writeFileSync(htmlPath, html.replace(pattern, (_, open, close) => open + text.replace(/<\//g, '<\\/') + close));

console.log(`Share out: ${fresh.length} from ${input.month}, ${carried.length} carried over, ${(next.pinned || []).length} pinned, ${sharedWork.length} shared work.`);
