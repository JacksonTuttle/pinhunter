import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { format } from 'prettier';
import { supportEmail, privacySections, helpSections } from '../src/features/profile/support.ts';
import { cards, courses, nines } from '../src/features/play/yardages.ts';
import { catalog } from '../src/features/courses/catalog.ts';

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const help = helpSections();
const privacy = privacySections();
const deletion = [
  [
    'Before you delete',
    'Finish your round first. If you want to keep a personal copy, export your game from Profile → Account settings → Move my game. The export is plain text. Keep it private.',
  ],
  help.find(([heading]) => heading === 'How do I delete my account?'),
  privacy.find(([heading]) => heading === 'Retention and deletion'),
  [
    'Can’t sign in?',
    'For an email login, use Forgot password? on the sign-in screen. For Apple or Google, try the same sign-in method you used to create the account. If you still need help, email support from your account address. Leave out passwords, links and codes.',
  ],
];
const terms = [
  [
    'Using PinTheory',
    'Use PinTheory for personal golf planning, scoring and practice. Keep your sign-in details private. Only use accounts, photographs and videos you have permission to use.',
  ],
  [
    'On the course',
    'Follow posted signs and the instructions of course staff. Check distances against course markers. Mapped tees, hazards, green contours, suggested clubs and GPS readings are estimates. Conditions and hole locations change.',
  ],
  [
    'Competition',
    'Ask the committee what aids are allowed before using distances, slope information or advice in competition. Keep an official scorecard when required. PinTheory handicap estimates are unofficial.',
  ],
  [
    'Access and backups',
    'Course coverage can change. Some features require a connection or a verified account. Check that a round has synced before switching phones and protect any exported copies.',
  ],
  [
    'Course data',
    'Course maps use USDA aerial imagery, USGS elevation and map data from OpenStreetMap contributors. Course names identify the places covered. PinTheory is independent of the courses shown.',
  ],
];

const contact = `<a class="contact" href="mailto:${supportEmail}">${escapeText(supportEmail)}</a>`;
const pages = [
  ['', 'Golf maps & scoring for iPhone', []],
  ['support', 'Help & support', help],
  ['privacy', 'Privacy policy', privacy],
  ['delete-account', 'Delete your account', deletion],
  ['terms', 'Terms of use', terms],
];

const gallery = [
  [
    'scout',
    'Study the fairway',
    'See how the hole turns and where the bunkers sit. Scout a course without signing in.',
    'Aerial view of the first fairway and the route to the green',
  ],
  [
    'tee',
    'Look from the tee',
    'Move to the tee and choose a target. See the distance to your landing spot and what’s left to the green.',
    'View along the fairway from behind the golfer',
  ],
  [
    'green',
    'Read the green',
    'Switch to the green for estimated contours. The arrows point downhill. Check the actual break when you arrive.',
    'Estimated green contours with downhill arrows',
  ],
];

function home() {
  const rows = cards
    .map((card) => ({
      ...courses[card.version],
      count: Math.max(18, nines(card).length * 9),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return `<section class="hero">
    <div class="wrap">
      <p class="eyebrow">Omaha area &nbsp; / &nbsp; Golf for iPhone</p>
      <h1>Know the hole.<br>Pick your line.</h1>
      <p class="lede">Scout in 3D, keep score offline and see where your shots tend to miss.</p>
      <a class="action" href="#preview">Explore a hole <span aria-hidden="true">↓</span></a>
    </div>
  </section>
  <section class="wrap tour" id="preview">
    <div class="intro"><p class="eyebrow">Eagle Hills &nbsp; / &nbsp; Hole 1</p><h2>From tee to green</h2></div>
    <fieldset><legend class="sr">Choose a course view</legend>
    ${gallery
      .map(
        (
          [key, title, body, alt],
          i,
        ) => `<input class="sr" type="radio" name="view" id="${key}" ${i === 0 ? 'checked' : ''}>
    <label for="${key}"><span class="number" aria-hidden="true">0${i + 1}</span><span><strong>${title}</strong>${body}</span></label>
    <figure><img src="media/${key}.jpg" alt="${alt}" width="609" height="1321"></figure>`,
      )
      .join('')}
    </fieldset>
    <p class="credit">Browser preview · Estimated terrain<br>USDA NAIP · USGS 3DEP · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></p>
  </section>
  <section class="coverage" id="courses"><div class="wrap">
    <p class="eyebrow">Course directory</p>
    <h2>Where you can play</h2>
    <p>Keep score at ${rows.length} courses around Omaha. Explore ${catalog.length - rows.length} more with maps only.</p>
    <ul>${rows.map((row) => `<li><div><strong>${escapeText(row.name)}</strong><br>${escapeText(row.location)}</div><span>${row.count} holes</span></li>`).join('')}</ul>
    <p class="note">Quarry Oaks 9 is score only while we check the tee location. On River Wilds 10, enter your fairway result by hand. Use course markers to check estimated yardages.</p>
    <a href="support/">Scoring and GPS help <span aria-hidden="true">→</span></a>
  </div></section>`;
}

function article(slug, title, sections) {
  const faq = slug === 'support';
  const lead = faq
    ? `<p>For help with a round or an account, email ${contact}. Keep passwords, codes and verification links private.</p>`
    : '';
  return `<article class="wrap"><p class="eyebrow">PinTheory &nbsp; / &nbsp; ${faq ? 'Support' : 'Information'}</p><h1>${escapeText(title)}</h1>${lead}
    ${sections.map(([heading, body]) => (faq ? `<details><summary>${escapeText(heading)}</summary><p>${escapeText(body)}</p></details>` : `<section><h2>${escapeText(heading)}</h2><p>${escapeText(body)}</p></section>`)).join('')}
    ${slug === 'terms' ? '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap licensing and credits</a>' : ''}
    ${slug === 'privacy' ? '<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub Privacy Statement</a>' : ''}
    <aside><h2>Contact PinTheory</h2>${contact}${slug !== 'delete-account' ? '<p><a href="../delete-account/">How to delete your account</a></p>' : ''}</aside>
  </article>`;
}

if (readFileSync('site/CNAME', 'utf8').trim() !== 'pintheory.app')
  throw Error('Verify the GitHub Pages domain before publishing');
const output = new Map();
for (const [slug, title, sections] of pages) {
  const base = slug ? '../' : './';
  const link = (path, text) =>
    `<a href="${base}${path}/"${slug === path ? ' aria-current="page"' : ''}>${text}</a>`;
  const markup = `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
    <title>${escapeText(title)} · PinTheory</title>
    <link rel="icon" href="${base}media/flag.svg" type="image/svg+xml">
    <link rel="stylesheet" href="${base}style.css"></head>
    <body class="${slug ? 'inside' : 'landing'}">
    <a class="skip" href="#main">Skip to content</a>
    <header><div class="wrap"><a class="brand" href="${base}"><img src="${base}media/flag.svg" width="32" height="35" alt="">PinTheory</a>
    <nav aria-label="Main"><a href="${base}#courses">Courses</a>${link('support', 'Support')}</nav></div></header>
    <main id="main">${slug ? article(slug, title, sections) : home()}</main>
    <footer class="wrap"><span>© 2026 PinTheory</span><nav aria-label="More information">${pages
      .slice(1)
      .map(([path, label]) => link(path, label))
      .join('')}</nav></footer>
    </body></html>`;
  const path = resolve('site', slug, 'index.html');
  const html = await format(markup, { parser: 'html', printWidth: 100, singleQuote: true });
  output.set(path, html);
}
for (const [path, html] of output) {
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8').replaceAll('\r', '') !== html)
      throw Error('Update site with node tools/support.mjs');
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (/^(https:|mailto:)/.test(url)) continue;
      const [local, hash] = url.split('#');
      const target = local
        ? resolve(dirname(path), local, local.endsWith('/') ? 'index.html' : '')
        : path;
      if (!output.has(target) && !readFileSync(target).length)
        throw Error('Missing asset ' + local);
      if (hash && !output.get(target)?.includes('id="' + hash + '"'))
        throw Error('Missing anchor ' + url);
    }
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, html);
  }
}
