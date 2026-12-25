// src/ 를 외부 파일이 필요 없는 index.html 하나로 묶는다.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'inline',
  write: false,
});
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('/*JS*/', () => outputFiles[0].text);
writeFileSync('index.html', html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB`);
