#!/usr/bin/env node
// Imports the zip an LLM returns (content/<cadeira>/<tema>.json) into content/, after validating it.
// Nothing is written if anything is wrong. Usage: node tools/import.mjs <zip>
import { readdir, readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './build.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAFE = /^[\w.-]+$/;

export function checkAgainstMateria(topic, file, materia) {
  const errors = [];
  if (!SAFE.test(topic.cadeira ?? '') || !SAFE.test(basename(file, '.json'))) errors.push(`${file}: nome de cadeira/ficheiro inválido`);
  const dir = join(materia, topic.cadeira ?? '');
  if (!existsSync(dir)) return [...errors, `${file}: cadeira "${topic.cadeira}" não existe em materia/`];
  if (topic.documento && !existsSync(join(dir, `${topic.documento}.pdf`))) errors.push(`${file}: documento "${topic.documento}" sem PDF em materia/${topic.cadeira}/`);
  topic.perguntas?.forEach((p, i) => {
    const pdf = p.imagem?.match(/^(.+\.pdf)#\d+$/i)?.[1];
    if (p.imagem && !pdf && !existsSync(join(materia, p.imagem))) errors.push(`${file} pergunta ${i + 1}: imagem inexistente "${p.imagem}"`);
    if (pdf && !existsSync(join(materia, pdf))) errors.push(`${file} pergunta ${i + 1}: imagem aponta para PDF inexistente "${pdf}"`);
    if (p.fonte && !/p\. \d+/.test(p.fonte)) errors.push(`${file} pergunta ${i + 1}: "fonte" sem "p. N"`);
  });
  return errors;
}

async function main() {
  const zip = process.argv[2];
  if (!zip) throw new Error('Uso: node tools/import.mjs <zip>');
  const tmp = await mkdtemp(join(tmpdir(), 'import-'));
  try {
    execFileSync('unzip', ['-q', zip, '-d', tmp]);
    const files = (await readdir(tmp, { recursive: true })).filter((f) => f.endsWith('.json') && !f.includes('__MACOSX'));
    if (files.length === 0) throw new Error('O zip não tem nenhum .json');
    const errors = [];
    const topics = [];
    for (const f of files) {
      let topic;
      try {
        topic = JSON.parse(await readFile(join(tmp, f), 'utf8'));
      } catch (e) {
        errors.push(`${f}: JSON inválido (${e.message})`);
        continue;
      }
      const errs = [...validate(topic, f), ...checkAgainstMateria(topic, f, join(root, 'materia'))];
      errors.push(...errs);
      if (!errs.length) topics.push({ topic, name: basename(f) });
    }
    if (errors.length) throw new Error(`Zip inválido, nada foi importado:\n  ${errors.join('\n  ')}`);
    for (const { topic, name } of topics) {
      const dest = join(root, 'content', topic.cadeira, name);
      const had = existsSync(dest);
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, JSON.stringify(topic, null, 2) + '\n');
      console.log(`${had ? 'substituído' : 'novo'}: content/${topic.cadeira}/${name} (${topic.perguntas.length} perguntas)`);
    }
    console.log('Próximo: node tools/build.mjs');
  } finally {
    await rm(tmp, { recursive: true });
  }
}

if (import.meta.main) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
