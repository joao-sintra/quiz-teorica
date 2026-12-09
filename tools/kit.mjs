#!/usr/bin/env node
// Packs materia/<cadeira>/ into kit/<cadeira>.zip for an external LLM: the .md files, low-res PNGs of the
// figure pages, and the question-writing prompt. Bring the LLM's answer back with tools/import.mjs.
// Usage: node tools/kit.mjs <cadeira> [novo.pdf|imagem.png ...]   (needs poppler-utils and zip)
// With files: they are copied into materia/<cadeira>/ (images into img/), converted, and the kit holds only them.
// Without files: the kit holds everything already in materia/<cadeira>/ (run tools/pdf2md.mjs first).
import { readdir, readFile, writeFile, mkdir, mkdtemp, copyFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function figurePages(md) {
  return [...md.matchAll(/^## p\. (\d+)\n(?:(?!## p\.)[\s\S])*?_\[figura\]_/gm)].map((m) => Number(m[1]));
}

async function main() {
  const [cadeira, ...novos] = process.argv.slice(2);
  if (!cadeira) throw new Error('Uso: node tools/kit.mjs <cadeira> [novo.pdf|imagem.png ...]');
  const src = join(root, 'materia', cadeira);
  const IMG = /^\.(png|jpe?g|webp|gif)$/i;
  const pdfs = [];
  const imagens = [];
  for (const f of novos) {
    const ext = extname(f).toLowerCase();
    if (!existsSync(f)) throw new Error(`Não existe: ${f}`);
    const isImg = IMG.test(ext);
    if (ext !== '.pdf' && !isImg) throw new Error(`Só PDFs e imagens: ${f}`);
    await mkdir(isImg ? join(src, 'img') : src, { recursive: true });
    await copyFile(f, join(src, isImg ? 'img' : '', basename(f)));
    (isImg ? imagens : pdfs).push(basename(f));
  }
  if (pdfs.length) execFileSync('node', [join(root, 'tools/pdf2md.mjs'), src], { stdio: 'inherit' });
  const all = existsSync(src) ? (await readdir(src)).filter((f) => f.endsWith('.md')).sort() : [];
  const names = novos.length ? pdfs.map((f) => f.replace(/\.pdf$/i, '.md')) : all;
  if (names.length + imagens.length === 0) throw new Error(`Sem .md em ${src}. Corre: node tools/pdf2md.mjs`);

  const stage = await mkdtemp(join(tmpdir(), 'kit-'));
  const lines = [];
  for (const f of names) {
    const doc = basename(f, '.md');
    await mkdir(join(stage, 'docs'), { recursive: true });
    await copyFile(join(src, f), join(stage, 'docs', f));
    const figs = figurePages(await readFile(join(src, f), 'utf8'));
    await mkdir(join(stage, 'figuras', doc), { recursive: true });
    // every page: vector diagrams are not detected as figures, so the LLM gets to see all of them
    execFileSync('pdftoppm', ['-jpeg', '-r', '80', join(src, `${doc}.pdf`), join(stage, 'figuras', doc, 'p')]);
    lines.push(`- \`${doc}\`${figs.length ? `: com figura detetada nas páginas ${figs.join(', ')}` : ''}`);
  }
  const imgLines = [];
  for (const f of imagens) {
    await mkdir(join(stage, 'imagens'), { recursive: true });
    await copyFile(join(src, 'img', f), join(stage, 'imagens', f));
    imgLines.push(`- \`${f}\` (usa \`"imagem": "${cadeira}/img/${f}"\`)`);
  }
  const prompt = (await readFile(join(root, 'tools/llm-prompt.md'), 'utf8')).replaceAll('{{CADEIRA}}', cadeira).replace('{{DOCS}}', lines.join('\n') || '(nenhum)').replace('{{IMAGENS}}', imgLines.join('\n') || '(nenhuma)');
  await writeFile(join(stage, 'PROMPT.md'), prompt);

  await mkdir(join(root, 'kit'), { recursive: true });
  const out = join(root, 'kit', `${cadeira}${novos.length ? '-novo' : ''}.zip`);
  await rm(out, { force: true });
  execFileSync('zip', ['-qr', out, '.'], { cwd: stage });
  await rm(stage, { recursive: true });
  console.log(`${out}\nEnvia este zip ao LLM e diz-lhe para seguir o PROMPT.md. Depois: node tools/import.mjs <zip-devolvido>`);
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
