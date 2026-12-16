import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const readSource = (path) => readFile(new URL(`src/${path}`, import.meta.url), 'utf8');
const [css, js] = await Promise.all(['style.css', 'clocks.mjs'].map(async (path) =>
  (await readSource(path)).replace(/\r\n?/g, '\n')));
const style = `<style>${css}</style>`;
const clockScript = `<script type="module">${js}</script>`;
const cspHash = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', timeZone: 'UTC' });
const escape = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const requireText = (text) => {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Expected non-empty text');
  return escape(text);
};

function date(value, dayRequired = false) {
  if (typeof value !== 'string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value) || (dayRequired && value.length !== 10)) {
    throw new Error(`Invalid publication date: ${value}`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(+parsed) || !parsed.toISOString().startsWith(value)) throw new Error(`Invalid calendar date: ${value}`);
  const label = value.length === 10 ? dateFormat.format(parsed) : value.length === 7 ? monthFormat.format(parsed) : value;
  return `<time datetime="${value}">${label}</time>`;
}

const anchor = (id) => {
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`Invalid anchor: ${id}`);
  return id;
};

function links(sources) {
  if (!Array.isArray(sources) || !sources.length) throw new Error('An entry must cite at least one source');
  return `<ul class="sources" role="list" aria-label="Sources">${sources.map(([label, url]) => {
    if (new URL(url).protocol !== 'https:') throw new Error(`Non-HTTPS source: ${url}`);
    return `<li><a href="${escape(url)}">${requireText(label)}</a></li>`;
  }).join('')}</ul>`;
}

const noBreak = 'No verified practical break of modern elliptic curve cryptography.';
const scopedAttack = 'Verified scoped attack';
const timer = (label, record, latest = record) => `<div class="clock">
  ${label ? `<h3>${label}</h3>` : ''}
  <p class="elapsed" role="timer" hidden></p>
  <p class="clock-source"><a href="#${anchor(record.id)}">${date(record.date, true)}</a> <span>UTC</span>${latest !== record ? ` · <a href="#${anchor(latest.id)}">Latest entry</a>` : ''}</p>
</div>`;

function renderClocks(archive) {
  const first = archive[0];
  if (!first) return '';
  const latest = archive.at(-1);
  const single = first === latest;
  const cards = single ? timer('', first)
    : first.date === latest.date ? timer('Since the first and latest obituaries', first, latest)
    : timer('Since the first obituary', first) + timer('Since the latest obituary', latest);
  return `<section class="timekeepers" aria-labelledby="clocks-title">
    <h2 id="clocks-title">${single ? 'Since the obituary' : 'Obituary clocks'}</h2>
    <div class="clocks" id="obituary-clocks">${cards}</div>
    <button class="clock-toggle" type="button" aria-controls="obituary-clocks" hidden>Pause</button>
  </section>`;
}

export function render(template, { reviewed, obituaries, claims, progress, curves }) {
  const reviewedDate = date(reviewed, true);
  const archive = obituaries.slice().sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const ids = new Set();
  for (const entry of [...archive, ...curves]) {
    if (ids.has(anchor(entry.id))) throw new Error(`Duplicate anchor: ${entry.id}`);
    ids.add(entry.id);
  }
  const publication = (value, dayRequired = false) => {
    if (value > reviewed) throw new Error(`Publication postdates editorial review: ${value}`);
    return date(value, dayRequired);
  };
  const timeline = (entries, direction) => `<ol class="entries" role="list">${entries.slice().sort((a, b) => direction * a.date.localeCompare(b.date)).map((entry) => `<li>
      <div class="entry-meta">${publication(entry.date)}<span>${requireText(entry.label)}</span></div>
      <h3>${requireText(entry.title)}</h3>
      <p>${requireText(entry.detail).replaceAll('\n\n', '</p><p>')}</p>
      ${links(entry.sources)}
    </li>`).join('')}</ol>`;
  const background = [];
  const episode = [];
  for (const entry of claims) (entry.date < '2026-11' ? background : episode).push(entry);
  const breaks = [];
  const scoped = [];
  for (const curve of curves) {
    if (curve.finding === null) continue;
    switch (curve.finding.kind) {
      case 'practical-break': breaks.push(curve); break;
      case 'scoped-attack': scoped.push(curve); break;
      default: throw new Error(`Unknown finding kind on ${curve.id}: ${curve.finding.kind}`);
    }
  }
  const description = breaks.length
    ? `Verified practical break: ${breaks.map((curve) => curve.name).join(', ')}. See curve status for the affected schemes.`
    : scoped.length ? 'No verified general break of modern elliptic curve cryptography.' : noBreak;
  const fields = {
    style,
    description: escape(description),
    socialDescription: escape(scoped.length ? `${description} ${scopedAttack}: ${scoped.map((curve) => curve.name).join(', ')}.` : description),
    findingAlert: scoped.length ? `<p class="has-break">${scopedAttack}: ${scoped.map((curve) => `<a href="#${anchor(curve.id)}">${requireText(curve.name)}</a>`).join(', ')}. See affected uses and prerequisites.</p>` : '',
    verdict: breaks.length ? 'IN PART.' : 'NO.',
    verdictClass: breaks.length ? 'has-break' : 'no-break',
    reviewed: reviewedDate,
    clockScript: archive.length ? clockScript : '',
    clocks: renderClocks(archive),
    archive: archive.length ? `<ol class="entries" role="list">${archive.map((entry) => `<li id="${anchor(entry.id)}">
      <div class="entry-meta">${publication(entry.date, true)}<span>${requireText(entry.label)}</span></div>
      <h3>${requireText(entry.title)}</h3>
      <p class="byline">${requireText(entry.author)}</p>
      <p>${requireText(entry.claim)}</p>
      <p>${requireText(entry.outcome)}</p>
      ${links(entry.sources)}
    </li>`).join('')}</ol>` : '<p>No qualifying entries in the archive.</p>',
    claims: timeline(episode, 1),
    claimsBackground: background.length ? `<details class="claim-background"><summary>Background: earlier claims</summary>${timeline(background, 1)}</details>` : '',
    progress: timeline(progress, -1),
    curves: `<ul class="curves" role="list">${curves.map((curve) => `<li id="${anchor(curve.id)}">
      <h3 class="${curve.finding ? 'has-break' : 'no-break'}">${requireText(curve.name)}</h3>
      <p class="curve-status${curve.finding ? ' has-break' : ''}">${curve.finding === null ? 'No verified practical break' : curve.finding.kind === 'scoped-attack' ? scopedAttack : 'Verified practical break; see scope below'}</p>
      <p>${requireText(curve.use)}</p>
      ${curve.finding === null ? '' : `<p><strong>Finding:</strong> ${requireText(curve.finding.scope)} (${publication(curve.finding.date, true)})</p>${links(curve.finding.sources)}`}
      ${links(curve.sources)}
    </li>`).join('')}</ul>`,
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(fields, key)) throw new Error(`Unknown template field: ${key}`);
    return fields[key];
  });
}

if (import.meta.main) {
  const [template, data, notFound, headers] = await Promise.all(
    ['index.html', 'content.json', '404.html', '_headers'].map(readSource));
  const output = new URL('dist/', import.meta.url);
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(new URL('public/', import.meta.url), output, { recursive: true });
  await Promise.all(Object.entries({
    'index.html': render(template, JSON.parse(data)),
    '404.html': notFound.replace('{{style}}', () => style),
    '_headers': headers.replace('{{styleHash}}', () => cspHash(css)).replace('{{scriptHash}}', () => cspHash(js)),
  }).map(([path, text]) => writeFile(new URL(path, output), text)));
}
