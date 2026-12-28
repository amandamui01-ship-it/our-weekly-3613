/**
 * Wedding-workspace behavior against the real page and the same Firebase stub as the app tests.
 */
const { boot, makeOk } = require('./_boot');
const { ev, push, errors, close } = boot('2027-01-15T12:00:00');
const t = makeOk();

push('todos', { items: [] });
push('todoCategories', { items: [{ id: 'todo', label: 'To-Do' }] });
ev('initWeddingFirestore()');
push('wedding', {
  settings: { date: '', budgetTarget: 25000, guestTarget: 90, syncMain: false },
  tasks: [
    { id: 'task-1', title: 'Tour venues', category: 'Venue', assignee: 'Both', priority: 'high', due: '2027-05-01', done: false, notes: '' },
    { id: 'task-2', title: 'Set the vision', category: 'Vision', assignee: 'Amanda', priority: 'normal', due: '', done: true, notes: '' },
  ],
  budgetItems: [],
  guests: [],
  vendors: [],
  timeline: [],
  registry: [],
  honeymoon: { destination: '', dates: '', budget: 0, notes: '', ideas: [] },
});

t.ok(ev('typeof renderWedding') === 'function', 'wedding script loads');
ev("document.querySelector('.page.active').classList.remove('active'); showPage('wedding')");
t.ok(ev("document.querySelector('.page.active').id") === 'page-wedding', 'top-level Wedding tab opens');
t.ok(ev("document.querySelectorAll('#wedding-tabs button').length") === 9, 'all nine planning sections are present');
t.ok(ev("document.getElementById('wedding-date-line').textContent.includes('Date undecided')"), 'undecided date is a first-class state');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('1/2')"), 'dashboard summarizes checklist progress');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('$25,000')"), 'dashboard shows the wedding-only target budget');

ev("showWeddingTab('checklist')");
t.ok(ev("document.querySelectorAll('.w-item').length") === 1, 'checklist defaults to open tasks only');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Suggested tasks')"), 'checklist explains suggested tasks are editable');
ev("document.getElementById('w-task-title').value='Choose a photographer'; document.getElementById('w-task-category').value='Vendors'; document.getElementById('w-task-assignee').value='Aidan'; addWeddingTask()");
t.ok(ev("weddingData.tasks.length") === 3, 'custom checklist task is added');
t.ok(ev("weddingData.tasks[2].assignee") === 'Aidan', 'task assignee is saved');
ev("toggleWeddingTask('task-1')");
t.ok(ev("weddingData.tasks.find(x=>x.id==='task-1').done") === true, 'task completion is saved');

ev("_wUpdateSetting('syncMain',true,'boolean')");
t.ok(ev("todoCategories.some(c=>c.id==='wedding')"), 'connection setting creates a dedicated To-Do section');
t.ok(ev("todos.filter(x=>x.weddingTaskId).length") === 3, 'wedding tasks mirror into the main To-Dos');
t.ok(ev("todos.find(x=>x.weddingTaskId==='task-1').done") === true, 'mirrored completion stays in sync');

ev("showWeddingTab('budget'); document.getElementById('w-budget-desc').value='Venue deposit'; document.getElementById('w-budget-cat').value='Venue'; document.getElementById('w-budget-est').value='5000'; addWeddingBudgetItem()");
t.ok(ev("weddingData.budgetItems.length") === 1, 'wedding budget item is added');
t.ok(ev("weddingData.budgetItems[0].estimated") === 5000, 'budget amount is stored as a number');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('$5,000')"), 'budget total renders');

ev("showWeddingTab('guests')");
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Zola can handle the heavy lifting for free')"), 'guest area explains the free Zola handoff');
ev("document.getElementById('w-guest-name').value='Mui household'; document.getElementById('w-guest-size').value='4'; addWeddingGuest()");
t.ok(ev("weddingData.guests[0].partySize") === 4, 'lightweight guest headcount works');

ev("showWeddingTab('vendors'); document.getElementById('w-vendor-name').value='Garden venue'; document.getElementById('w-vendor-score').value='5'; document.getElementById('w-vendor-quote').value='8500'; addWeddingVendor()");
t.ok(ev("weddingData.vendors[0].score") === 5, 'vendor comparison score is saved');
t.ok(ev("weddingData.vendors[0].quote") === 8500, 'vendor quote is saved');
t.ok(ev("_wSafeHref('javascript:alert(1)')") === '', 'unsafe vendor and registry links are rejected');

ev("showWeddingTab('timeline'); document.getElementById('w-time-title').value='Book venue'; addWeddingTimeline()");
t.ok(ev("weddingData.timeline.length") === 1, 'timeline milestone is added without requiring a date');
ev("showWeddingTab('registry'); document.getElementById('w-reg-name').value='Zola registry'; addWeddingRegistry()");
t.ok(ev("weddingData.registry.length") === 1, 'registry idea is added');
ev("showWeddingTab('honeymoon'); document.getElementById('w-honey-name').value='Kyoto hotel'; document.getElementById('w-honey-cost').value='1200'; addWeddingHoneymoonIdea()");
t.ok(ev("weddingData.honeymoon.ideas[0].cost") === 1200, 'honeymoon idea and cost are saved');

ev("showWeddingTab('settings')");
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Seating chart & table assignments')"), 'seating is clearly reserved for later');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Pinterest remains your inspiration board')"), 'inspiration stays intentionally out of scope');
t.ok(errors.length === 0, 'no jsdom runtime errors', errors.join(' | '));

close();
t.done();
