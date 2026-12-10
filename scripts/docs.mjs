import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const sources = [
  'README.nomen',
  'packages/core/README.nomen',
  'packages/react/README.nomen',
];

const candidates = [
  process.env.NOMENCODE_BIN,
  resolve(root, '../NomenCode/build/nomencode.exe'),
  resolve(root, '../NomenCode/build/nomencode'),
];

let binary = candidates.find((candidate) => candidate && existsSync(candidate));
if (!binary) {
  binary = 'nomencode';
}

let failed = false;

for (const source of sources) {
  const input = resolve(root, source);
  const output = input.replace(/\.nomen$/, '.md');
  const generated = execFileSync(binary, ['md', input], { encoding: 'utf8' }).replace(/\r\n/g, '\n');

  if (check) {
    const current = existsSync(output) ? readFileSync(output, 'utf8').replace(/\r\n/g, '\n') : '';
    if (current !== generated) {
      console.error(output + ' is out of date');
      failed = true;
    }
    continue;
  }

  writeFileSync(output, generated);
  console.log('wrote ' + output);
}

if (failed) {
  process.exit(1);
}
