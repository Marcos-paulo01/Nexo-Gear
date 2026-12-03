const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = [path.join(ROOT, 'src'), path.join(ROOT, 'scripts')];

function collectJsFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      out.push(full);
    }
  }
  return out;
}

const files = TARGET_DIRS.flatMap(dir => collectJsFiles(dir));
let failed = 0;

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    const rel = path.relative(ROOT, file);
    console.error(`SYNTAX ERROR: ${rel}`);
    if (err.stderr) console.error(err.stderr.toString('utf8'));
  }
}

if (failed > 0) {
  console.error(`\nSyntax check failed in ${failed}/${files.length} files.`);
  process.exit(1);
}

console.log(`SYNTAX CHECK PASSED (${files.length}/${files.length} JS files)`);
