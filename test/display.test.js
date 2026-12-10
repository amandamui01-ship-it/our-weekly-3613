/**
 * Trip date display (one style no matter how it was typed), the this-year + next-year view,
 * and the shared Chores on/off switch.
 * Clock pinned to Thu 2026-12-10 (the day this was built).
 *
 * Run:  node test/display.test.js
 */
const { boot, makeOk } = require('./_boot');
const T = makeOk(); const ok = T.ok;
const j = v => JSON.stringify(v);

// Every distinct typing style found in the real trip list (labels are made up).
const TYPED = [
  ['Apr 3–6', '2026-04-03', 'Apr 3–6'],
  ['Apr 21 - 29', '2026-04-21', 'Apr 21–29'],
  ['Oct 31 – Nov 15', '2026-10-31', 'Oct 31 – Nov 15'],
  ['may 14', '2026-05-14', 'May 14'],
  ['June 11', '2026-06-11', 'Jun 11'],
  ['5/28', '2026-05-28', 'May 28'],
  ['Sep 12 - 13', '2026-09-12', 'Sep 12–13'],
  ['Aug 28 - Sep 3', '2026-08-28', 'Aug 28 – Sep 3'],
  ['Feb 14, 2027', '2027-02-14', 'Feb 14, 2027'],
  ['Feb 12', '2027-02-12', 'Feb 12, 2027'],
  ['Aug 13 - 15, 2027', '2027-08-13', 'Aug 13–15, 2027'],
  ['Jul 16 - Jul 18, 2027', '2027-07-16', 'Jul 16–18, 2027'],
  ['August 28, 2027', '2027-08-28', 'Aug 28, 2027'],
  ['Sep 17 - 19 2027', '2027-09-17', 'Sep 17–19, 2027'],
  ['Oct 8 - Oct 10 2027', '2027-10-08', 'Oct 8–10, 2027'],
  ['Dec 16-25', '2026-12-16', 'Dec 16–25'],
  ['Dec 28 – Jan 3, 2027', '2026-12-28', 'Dec 28 – Jan 3, 2027'],
];
const trips = TYPED.map(([dates, sortDate], i) => ({ id: 'trip-' + i, dates, sortDate, label: 'Trip ' + i }));
trips.push({ id: 'trip-vague', dates: 'early march', sortDate: null, label: 'Someday' });

// ── Formatter ──────────────────────────────────────────────────────────────
const app = boot('2026-12-10T10:00:00');
const ev = app.ev;
TYPED.forEach(([dates, sortDate, want]) => {
  const got = ev(`fmtTripDates(${j({ dates, sortDate })})`);
  ok(got === want, `"${dates}" shows as "${want}"`, got);
});
ok(ev(`fmtTripDates(${j({ dates: 'early march', sortDate: null })})`) === 'Early march', 'unparseable text shows as typed (first letter capitalized)');
ok(ev(`fmtTripDates({ dates: '' })`) === '', 'no dates → empty, not "undefined"');
ok(ev(`fmtTripDates(${j({ dates: 'Feb 12', sortDate: '2027-02-12' })}, new Date(2027, 0, 5))`) === 'Feb 12', 'once it is 2027, 2027 dates drop the year');
ok(ev(`fmtTripDates(${j({ dates: 'Dec 28 – Jan 3, 2027', sortDate: '2026-12-28' })}, new Date(2027, 0, 1))`) === 'Dec 28, 2026 – Jan 3, 2027',
  'a New Year trip names both years when either one is not this year');

// ── Cards view: this year + next by default late in the year ──────────────
app.push('trips', { items: trips });
ev("_datesView = 'grid'; showPage('dates'); renderDates()");
const cardDates = () => ev("[...document.querySelectorAll('#trip-grid .trip-card:not(.past) .trip-dates')].map(e => e.textContent.trim())");
const pills = () => ev("[...document.querySelectorAll('#trip-grid > div:first-child button')].map(b => b.textContent.trim())");
ok(ev('_datesYear') === 'both', 'in December the cards view opens on this year + next', String(ev('_datesYear')));
ok(j(pills()) === j(['2026 + 2027', '2026', '2027']), 'pills: combined first, then each year', j(pills()));
const up = cardDates();
ok(up.includes('Dec 16–25') && up.includes('Feb 14, 2027') && up.includes('Oct 8–10, 2027'), 'upcoming shows the rest of 2026 AND all of 2027', j(up));
ok(up.includes('Early march'), 'undated ideas still show');
ok(!ev("document.getElementById('trip-grid').innerHTML").includes('Apr 21 - 29'), 'cards never show the raw typed text');
ev('_setDatesYear(2026)');
ok(!cardDates().includes('Feb 14, 2027'), 'the 2026 pill still filters to 2026 only');
ok(cardDates().includes('Dec 28 – Jan 3, 2027'), '…and keeps the trip that crosses into 2027');
ev("_setDatesYear('both')");
ok(cardDates().includes('Feb 14, 2027'), 'switching back to the combined pill works');
ok(app.errors.length === 0, 'no runtime errors', j(app.errors));

const jun = boot('2026-06-10T10:00:00');
ok(jun.ev('_datesYear') === 2026, 'before September it opens on just this year');
jun.push('trips', { items: trips });
jun.ev("_datesView = 'grid'; showPage('dates'); renderDates()");
ok(!jun.ev("[...document.querySelectorAll('#trip-grid > div:first-child button')].map(b => b.textContent).join('|')").includes('+'),
  'no combined pill before September');
ok(jun.ev('_defaultDatesYear(new Date(2026, 8, 1))') === 'both', 'September 1 is when it switches');

// ── Chores on/off ──────────────────────────────────────────────────────────
const c = boot('2026-11-25T10:00:00');
const cev = c.ev;
cev('loadChoreTemplate()');
cev("setChoresWho('all'); renderHome()");
const homeShown = () => cev("document.getElementById('home-chores-widget').style.display") !== 'none';
ok(homeShown(), 'chores on: Home card shows on a day with chores');
cev('window.__writes = []; const __u = _updateOrCreate; _updateOrCreate = (d, p, f) => { window.__writes.push([d, p]); return __u(d, p, f); };');
cev('setChoresHidden(true)');
ok(j(cev('window.__writes')) === j([['chores', { hidden: true }]]), 'hiding writes only {hidden:true} to the shared chores doc (no chore data touched)', j(cev('window.__writes')));
ok(!homeShown(), 'hidden: Home card gone');
cev("showPage('todos'); renderTodos()");
ok(cev("document.getElementById('chores-card').style.display") === 'none', 'hidden: To-Dos card gone');
ok(cev('chores.length') === 20, 'hidden: chores are still there');
cev("showPage('dates'); const __t = new Date(); __t.setHours(0,0,0,0); _renderTodayBanner(__t)");
ok(!/🧹/.test(cev("document.getElementById('today-banner').textContent")), 'hidden: no chores in the Calendar today banner');
ok(cev("document.getElementById('chores-on-toggle').checked") === false, 'Customize checkbox reflects hidden');
// The partner's phone flips it back on via the shared doc.
c.push('chores', { items: cev('chores'), done: cev('choreDone'), hidden: false });
cev("showPage('todos'); renderTodos()");
ok(cev("document.getElementById('chores-card').style.display") !== 'none' && /Chores/.test(cev("document.getElementById('chores-card').textContent")),
  'turned back on (from the other phone): To-Dos card returns');
cev('renderHome()');
ok(homeShown(), 'turned back on: Home card returns');
ok(cev("document.getElementById('chores-on-toggle').checked") === true, 'Customize checkbox reflects shown');
ok(c.errors.length === 0, 'no runtime errors (chores)', j(c.errors));

T.done();
