import { writeFileSync, readFileSync } from 'node:fs';
import { format } from 'prettier';
import { supportEmail, privacySections, helpSections } from '../src/features/profile/support.ts';
function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
for (const [file, title, sections] of [
  ['index.html', 'Help & support', helpSections()],
  ['privacy.html', 'Privacy policy', privacySections()],
]) {
  const html = await format(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeText(title)} · PinTheory</title><link rel="stylesheet" href="style.css"></head>
 <body><header><a href="index.html">PinTheory</a><nav><a href="${file === 'index.html' ? 'privacy.html' : 'index.html'}">${file === 'index.html' ? 'Privacy policy' : 'Help &amp; support'}</a></nav></header>
 <main><h1>${escapeText(title)}</h1>${sections.map(([heading, body]) => '<section><h2>' + escapeText(heading) + '</h2><p>' + escapeText(body) + '</p></section>').join('')}</main>
 <footer><h2>Contact PinTheory</h2><a href="mailto:${supportEmail}">${supportEmail}</a></footer></body></html>`,
    { parser: 'html', printWidth: 100, singleQuote: true },
  );
  const path = 'site/' + file;
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8').replaceAll('\r', '') !== html)
      throw Error('Update support pages with node tools/support.mjs');
  } else writeFileSync(path, html);
}
