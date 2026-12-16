// Copies data.json and updates.json into the backup blocks inside index.html,
// which the page uses if it cannot load the JSON files.
// Usage: node tools/embed-data.mjs   (run after editing data.json or updates.json)
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = name => JSON.stringify(JSON.parse(fs.readFileSync(new URL(name, root), 'utf8')), null, 1).replace(/<\//g, '<\\/');
const htmlPath = new URL('index.html', root);
let html = fs.readFileSync(htmlPath, 'utf8');
for (const [id, file] of [['embedded-resource-data', 'data.json'], ['embedded-updates', 'updates.json']]) {
  const pattern = new RegExp(`(<script type="application/json" id="${id}">)[\\s\\S]*?(</script>)`);
  if (!pattern.test(html)) throw new Error(`index.html is missing the ${id} block`);
  const text = read(file);
  html = html.replace(pattern, (_, open, close) => open + text + close);
}
fs.writeFileSync(htmlPath, html);
console.log('Embedded data.json and updates.json in index.html.');
