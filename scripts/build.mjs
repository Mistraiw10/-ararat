import { createHash } from 'node:crypto';
import { cp, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pages } from '../site/pages.mjs';

const base = process.env.SITE_BASE || '/';
if (!/^\/(?:[a-zA-Z0-9._-]+\/)*$/.test(base) || base.split('/').some(part => part === '.' || part === '..')) {
  throw new Error('SITE_BASE должен иметь вид / или /maratbikkinin/.');
}

const version = content => createHash('sha256').update(content).digest('hex').slice(0, 12);

const fontsDir = 'dist/assets/fonts';
await mkdir(join(fontsDir, 'files'), { recursive: true });
for (const filename of [
  'academic-portrait.jpg', 'monogram-ivory.png', 'monogram-burgundy.png',
  'seal-ivory.png', 'decorative-signature-ivory.png',
  'taram-lark-sunset-web.png', 'taram-lark-seal-web.png',
  'marat_about_book_approved.webp',
]) {
  await cp(join('assets', filename), join('dist/assets', filename));
}

const fonts = [
  ['@fontsource/noto-serif', ['600.css', '600-italic.css'], 'Noto-Serif-OFL.txt'],
  ['@fontsource-variable/manrope', ['wght.css'], 'Manrope-OFL.txt'],
];
const css = [];
for (const [pkg, sheets, license] of fonts) {
  const root = join('node_modules', pkg);
  await copyFile(join(root, 'LICENSE'), join(fontsDir, license));
  for (const sheet of sheets) {
    const definitions = await readFile(join(root, sheet), 'utf8');
    for (const face of definitions.matchAll(/@font-face\s*\{[^}]+\}/g)) {
      const match = face[0].match(/\.\/files\/([\w-]+-(?:cyrillic(?:-ext)?|latin(?:-ext)?)-[\w-]+\.woff2)/);
      if (!match) continue;
      await copyFile(join(root, 'files', match[1]), join(fontsDir, 'files', match[1]));
      css.push(face[0].replace(/, url\([^)]+\.woff\) format\('woff'\)/g, ''));
    }
  }
}
const fontCss = css.join('\n');
await writeFile(join(fontsDir, 'fonts.css'), fontCss);
const styles = fontCss.replaceAll('./files/', '../assets/fonts/files/') + '\n' +
  await readFile('site/styles.css', 'utf8');
await mkdir('dist/site', { recursive: true });
await writeFile('dist/site/styles.css', styles);

let main = await readFile('site/main.mjs', 'utf8');
for (const filename of ['content.mjs', 'certificate.mjs', 'optical.mjs']) {
  const source = await readFile(join('site', filename), 'utf8');
  await writeFile(join('dist/site', filename), source);
  main = main.replace("'./" + filename + "'", "'./" + filename + '?v=' + version(source) + "'");
}
await writeFile('dist/site/main.mjs', main);

for (const [filename, html] of Object.entries(pages)) {
  const target = join('dist', filename);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html.replaceAll('{{base}}', base)
    .replace('{{stylesVersion}}', version(styles)).replace('{{mainVersion}}', version(main)));
}
await writeFile('dist/CNAME', 'maratbikkinin.ru\n');
await writeFile('dist/.nojekyll', '');
console.log('Сайт собран в dist (' + base + ')');

