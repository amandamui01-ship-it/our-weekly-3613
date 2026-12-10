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

// ── Budget: recurring reminders don't bury the page ───────────────────────
const r = boot('2026-12-10T10:00:00');
const rev = r.ev;
const recs = [1,2,3,4].map(i => ({ id: 'r' + i, person: i % 2 ? 'Amanda' : 'Aidan', category: i === 1 ? 'Housing' : 'Insurance', description: 'Bill ' + i, amount: 10 * i, shared: true }));
r.push('recurring', { items: recs });
r.push('expenses', { items: [
  { id: 'x1', date: '2026-11-03', person: 'Amanda', category: 'Dining', description: 'Lunch', amount: 12, shared: false },
  { id: 'x2', date: '2026-10-03', person: 'Amanda', category: 'Dining', description: 'Lunch', amount: 12, shared: false },
  // October already has Bill 1 + Bill 2 loaded
  { id: 'x3', date: '2026-10-01', person: 'Amanda', category: 'Housing', description: 'Bill 1', amount: 10, shared: true, recurringId: 'r1' },
  { id: 'x4', date: '2026-10-01', person: 'Aidan', category: 'Insurance', description: 'Bill 2', amount: 20, shared: true, recurringId: 'r2' },
] });
rev("showPage('budget'); _budgetMonth = 'Dec'; renderBudget(); checkRecurringReminder()");
const cards = () => rev("[...document.querySelectorAll('#recurring-reminder > .card')].map(c => ({ head: c.textContent.replace(/\\s+/g,' ').slice(0,90), open: c.querySelector('[id^=rec-reminder-form-]').style.display !== 'none', rows: c.querySelectorAll('input[data-rec-id]').length }))");
let cs = cards();
ok(cs.length === 2, 'two months need loading (Nov, Oct)', j(cs));
ok(cs[0].open && !cs[1].open, 'only the newest month starts open; the older one is a one-line reminder', j(cs));
ok(/November 2026/.test(cs[0].head) && /4 of 4 to load/.test(cs[0].head), 'header counts what is left', cs[0].head);
ok(/2 of 4 to load/.test(cs[1].head), 'older month counts only what is missing', cs[1].head);
rev("toggleRecurringReminder('October-2026', 1)");
cs = cards();
ok(cs[1].open && cs[1].rows === 2, 'opening the older month lists only the 2 missing bills', j(cs));
rev("toggleRecurringReminder('November-2026', 0)");
ok(!cards()[0].open, 'the newest month can still be minimized');
rev("loadRecurringForMonth('2026', 'October')");
ok(rev("expenses.filter(e => e.date === '2026-10-01').length") === 4, 'Load fills in just the missing two (no duplicates)');
ok(r.errors.length === 0, 'no runtime errors (budget)', j(r.errors));

// ── Design pass: calendar rows, phone agenda, add-a-date, schedule chips, Home hide ──
const g = boot('2026-12-10T10:00:00');
const gev = g.ev;
g.push('trips', { items: trips });
g.push('datedEvents', { items: [{ id: 'ev-x', date: '2026-12-05', text: 'Dentist', time: '09:00' }] });
gev("showPage('dates'); setDatesView('cal'); renderDates()");
ok(gev("document.querySelectorAll('#cal-grid .cal-day').length") === 35, 'December 2026 shows 5 weeks, not 6 (no all-January row)');
const agenda = gev("[...document.querySelectorAll('#cal-agenda .cal-agenda-row')].map(r => r.textContent.replace(/\\s+/g, ' ').trim())");
ok(agenda.length === 3 && /^Dec 5 · 9/.test(agenda[0]) && agenda.some(a => /^Dec 16–25/.test(a)) && agenda.some(a => /^Dec 28 – Jan 3, 2027/.test(a)),
  'phone agenda lists this month\'s events and trips in date order, incl. the one running into January', j(agenda));
ok(gev("document.getElementById('add-date-form').style.display") === 'none', 'Add a trip or event starts closed');
gev('toggleAddDate()');
ok(gev("document.getElementById('add-date-form').style.display") === '', '…and opens on tap');
gev("weekPlan = { thu: { gym: true } }; renderPlan()");
ok(/Gym/.test(gev("document.querySelector('#plan-day-thu .plan-slot-chip.gym.on').textContent")), 'a picked chip keeps its label');
ok(gev("document.querySelectorAll('#plan-week .psc-txt').length") === 21, 'every chip still has its label in the markup (CSS hides unpicked ones)');
gev("showPage('home')");
ok(gev("document.getElementById('customize-widget').classList.contains('cz-closed')"), 'Customize starts tucked away');
gev("toggleCustomize(true); toggleEditMode(); toggleWidgetHidden('coffee-mood'); toggleEditMode(); toggleCustomize(false)");
ok(gev("document.querySelector('[data-widget=coffee-mood]').classList.contains('wh-hidden')"), 'a hidden Home card stays hidden');
ok(gev("localStorage.getItem('ow-hidden-widgets')") === '["coffee-mood"]', 'hidden cards are remembered on this device');
ok(!gev("!!document.querySelector('[data-widget=customize] .wh-toggle, [data-widget=chores] .wh-toggle')"), 'Customize and Chores have no Hide button');
gev("toggleWidgetHidden('coffee-mood')");
ok(!gev("document.querySelector('[data-widget=coffee-mood]').classList.contains('wh-hidden')"), 'Show brings it back');
const gErr = g.errors.filter(e => !/scrollTo/.test(e));   // jsdom has no scrolling
ok(gErr.length === 0, 'no runtime errors (design pass)', j(gErr));

T.done();
