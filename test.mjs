import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { render } from './build.mjs';
import { elapsed } from './src/clocks.mjs';

const template = await readFile(new URL('src/index.html', import.meta.url), 'utf8');
const sources = [['Original publication', 'https://example.com/']];
const obituary = (id, date) => ({ id, date, title: 'Claim headline', author: 'Publisher', claim: 'Practical break asserted.', label: 'Unsupported', outcome: 'No evidence supplied.', sources });
const data = {
  reviewed: '2026-12-05',
  obituaries: [obituary('earlier-claim', '2016-03-31'), obituary('later-claim', '2026-12-04')],
  claims: [
    { date: '2026-12-05', label: 'Statement', title: 'What the labs said', detail: 'No named curve.', sources },
    { date: '2026-11-25', label: 'Rumor', title: 'The November claim', detail: 'No named source.', sources },
    { date: '2015-03-31', label: 'April Fools’ post', title: 'An old hoax', detail: 'Disclosed the next day.', sources },
  ],
  progress: [{ date: '2026-12-05', label: 'Resource estimate', title: 'A new estimate', detail: 'No run at scale.', sources }],
  curves: [{ id: 'p256', name: 'P-256', use: 'ECDSA', finding: null, sources }],
};
const clocks = (html) => Array.from(html.matchAll(/class="clock-source"><a href="#(.*?)"><time datetime="(.*?)"/g), (match) => match.slice(1));

test('only qualifying obituaries determine both bounds, regardless of input order', () => {
  const html = render(template, { ...data, obituaries: data.obituaries.toReversed() });
  assert.deepEqual(clocks(html), [['earlier-claim', '2016-03-31'], ['later-claim', '2026-12-04']]);
  assert.ok(html.indexOf('id="earlier-claim"') < html.indexOf('id="later-claim"'));
  assert.match(html, /verdict no-break">NO\./);
  const timeline = html.slice(html.indexOf('id="claims"'), html.indexOf('<section class="section" id="archive"'));
  assert.match(timeline, /id="claim-episode"[\s\S]*The November claim[\s\S]*What the labs said[\s\S]*<summary>Background: earlier claims<\/summary>[\s\S]*An old hoax/);
  assert.match(html, /href="#claim-episode">The November–December 2026 claims and responses/);
});

test('a single obituary has one clock with Pause in its panel; an empty archive has none', () => {
  const empty = render(template, { ...data, obituaries: [] });
  assert.doesNotMatch(empty, /role="timer"|class="clock-toggle"|<script\b/);

  const single = render(template, { ...data, obituaries: [data.obituaries[1]] });
  assert.deepEqual(clocks(single), [['later-claim', '2026-12-04']]);
  assert.match(single, /<script type="module">[\s\S]+?<\/script>/);
  const panel = single.match(/<section class="timekeepers"[\s\S]*?<\/section>/)?.[0];
  assert.match(panel, /Since the obituary[\s\S]*role="timer"[\s\S]*>Pause<\/button>/);
  assert.doesNotMatch(panel, /midnight|only obituary/i);
});

test('different obituaries published the same day share one clock but keep both links', () => {
  const html = render(template, { ...data, obituaries: [data.obituaries[0], obituary('latest-claim', '2016-03-31')] });
  assert.deepEqual(clocks(html), [['earlier-claim', '2016-03-31']]);
  assert.match(html, /Since the first and latest obituaries[\s\S]*href="#latest-claim">Latest entry/);
  assert.match(html, /<section class="timekeepers"[\s\S]*id="obituary-clocks"[\s\S]*aria-controls="obituary-clocks" hidden>Pause<\/button>[\s\S]*<\/section>/);
});

test('calendar rollover and dates later than the review cannot set either clock', () => {
  for (const [date, reason] of [['2016-02-31', /calendar date/], ['2026-12-06', /postdates editorial review/]]) {
    assert.throws(() => render(template, { ...data, obituaries: [{ ...data.obituaries[0], date }] }), reason);
  }
});

const withFinding = (kind, scope) => ({
  ...data,
  curves: data.curves.map((curve) => ({ ...curve, finding: { kind, scope, date: data.reviewed, sources: curve.sources } })),
});

test('a practical break scopes the status and the social title without resetting a clock', () => {
  const html = render(template, withFinding('practical-break', 'Signature forgery against ordinary ECDSA keys'));
  assert.match(html, /og:title" content="Is ECC broken yet\? IN PART\./);
  assert.match(html, /Verified practical break: P-256\./);
  assert.match(html, /Signature forgery against ordinary ECDSA keys/);
  assert.deepEqual(clocks(html), clocks(render(template, data)));
});

test('a scoped attack is visible on the homepage and curve without changing the verdict or clocks', () => {
  const html = render(template, withFinding('scoped-attack', 'Feasible for a subset of keys <under stated conditions>'));
  assert.match(html, /og:title" content="Is ECC broken yet\? NO\./);
  assert.match(html, /og:description" content="No verified general break[^"]*Verified scoped attack: P-256\./);
  assert.match(html, /class="has-break">Verified scoped attack: <a href="#p256">P-256<\/a>/);
  assert.match(html, /id="p256"[\s\S]*class="curve-status has-break">Verified scoped attack[\s\S]*subset of keys &lt;under stated conditions&gt;/);
  assert.deepEqual(clocks(html), clocks(render(template, data)));
});

test('a misspelled finding kind fails publication instead of clearing the warning', () => {
  assert.throws(() => render(template, withFinding('scoped-break', 'Limited impact')), /Unknown finding kind on p256/);
});

test('elapsed time clamps a client behind the publication date and crosses a UTC day', () => {
  const since = Date.parse('2026-12-04');
  assert.equal(elapsed(since, since - 1), '0d 00:00:00');
  assert.equal(elapsed(since, since + 86_399_999), '0d 23:59:59');
  assert.equal(elapsed(since, since + 86_400_000), '1d 00:00:00');
});
