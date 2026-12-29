import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]));
const errors = [];

for (const file of ['js/app.js', 'js/data.js', 'js/model.js', 'js/os.js', 'js/lab.js', 'js/teardown.js']) {
  const source = read(file).replace(/^import .*?;\s*/m, '');
  const temp = path.join(os.tmpdir(), file.endsWith('lab.js') || file.endsWith('teardown.js') ? 'check.mjs' : 'check.js');
  fs.writeFileSync(temp, source);
  const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(file + ': ' + (result.stderr || result.stdout).trim());
}

for (const file of ['js/lab.js', 'js/teardown.js']) {
  const source = read(file);
  for (const match of source.matchAll(/\$\(['"]([A-Za-z][\w-]*)['"]\)/g)) {
    if (!ids.has(match[1])) errors.push(file + ': missing HTML id #' + match[1]);
  }
}

const data = read('js/data.js');
const phoneCount = [...data.matchAll(/\bid:\s*'([^']+)'/g)].length;
if (phoneCount !== 27) errors.push('Expected 27 phone models, found ' + phoneCount);
for (const id of ['labBattery','labCharge','labWireless','labDrain','labCharger','labOpenScreen','labDisconnect','labOpenBack','labRemoveBattery','labRestore','labDrop','labPick','labFixDamage','tearNext','tearPrev','tearReset']) {
  if (!ids.has(id)) errors.push('Missing required control #' + id);
}
if (!html.includes('src="js/lab.js"') || !html.includes('src="js/teardown.js"')) errors.push('Lab modules are not loaded by index.html');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validation passed: JavaScript syntax, lab DOM IDs, module loading, and 27 model records.');
