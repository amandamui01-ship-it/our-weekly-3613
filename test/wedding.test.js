/**
 * Wedding-workspace behavior against the real page and the same Firebase stub as the app tests.
 */
const { boot, makeOk } = require('./_boot');
const { ev, push, errors, close } = boot('2027-01-15T12:00:00');
const t = makeOk();

push('todos', { items: [] });
push('todoCategories', { items: [{ id: 'todo', label: 'To-Do' }] });
ev('initWeddingFirestore()');
push('weddingSettings', { value: { date: '', budgetTarget: 17000, guestTarget: 90, syncMain: false } });
push('weddingTasks', { items: [
    { id: 'task-1', title: 'Tour venues', category: 'Venue', assignee: 'Both', priority: 'high', due: '2027-05-01', done: false, notes: '' },
    { id: 'task-2', title: 'Set the vision', category: 'Vision', assignee: 'Amanda', priority: 'normal', due: '', done: true, notes: '' },
  ] });
push('weddingBudget', { items: [] });
push('weddingGuests', { items: [] });
push('weddingVendors', { items: [] });
push('weddingTimeline', { items: [] });
push('weddingRegistry', { items: [] });
push('weddingHoneymoon', { value: { destination: '', dates: '', budget: 0, notes: '', ideas: [] } });
push('weddingDecisions', { items: [
  { id: 'wd-music', title: 'Music experience', category: 'Experience', status: 'Decided', choice: 'Make excellent music a must-have', priority: 'Must-have', owner: 'Both', rationale: '' },
  { id: 'wd-bar', title: 'Bar service', category: 'Food & Drink', status: 'Decided', choice: 'Open bar', priority: 'Must-have', owner: 'Both', rationale: '' },
  { id: 'wd-budget', title: 'Overall budget', category: 'Budget', status: 'Leaning', choice: 'About $17,000', priority: 'Must-have', owner: 'Both', rationale: '' },
] });

t.ok(ev('typeof renderWedding') === 'function', 'wedding script loads');
ev("document.querySelector('.page.active').classList.remove('active'); showPage('wedding')");
t.ok(ev("document.querySelector('.page.active').id") === 'page-wedding', 'top-level Wedding tab opens');
t.ok(ev("document.querySelectorAll('#wedding-tabs button').length") === 10, 'all ten planning sections are present');
t.ok(ev("document.getElementById('wedding-date-line').textContent.includes('Date undecided')"), 'undecided date is a first-class state');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('1/2')"), 'dashboard summarizes checklist progress');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('$17,000')"), 'dashboard shows the $17K working budget');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Decision pulse')"), 'dashboard summarizes important decisions');

ev("showWeddingTab('decisions')");
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Open bar')"), 'open bar decision is seeded');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('excellent music')"), 'music priority is seeded');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Wedding date or season')"), 'decision board includes a suggested timing decision');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Target guest count')"), 'decision board includes a suggested guest-count decision');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('DJ, band, or another music format')"), 'decision board includes a suggested music-format decision');
t.ok(ev("weddingData.decisions.length >= 20"), 'the one-time starter set covers the major planning choices');

ev("showWeddingTab('checklist')");
t.ok(ev("document.querySelectorAll('.w-item').length") === 1, 'checklist defaults to open tasks only');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Suggested tasks')"), 'checklist explains suggested tasks are editable');
ev("document.getElementById('w-task-title').value='Choose a photographer'; document.getElementById('w-task-category').value='Vendors'; document.getElementById('w-task-assignee').value='Aidan'; addWeddingTask()");
t.ok(ev("weddingData.tasks.length") === 3, 'custom checklist task is added');
t.ok(ev("weddingData.tasks[2].assignee") === 'Aidan', 'task assignee is saved');
ev("toggleWeddingTask('task-1')");
t.ok(ev("weddingData.tasks.find(x=>x.id==='task-1').done") === true, 'task completion is saved');
ev("weddingData.tasks.push({id:'relative-1',title:'Book venue',category:'Venue',assignee:'Both',priority:'high',due:'',done:false,monthsBefore:12}); _wApplyRelativeDates('2028-06-15',false)");
t.ok(ev("weddingData.tasks.find(x=>x.id==='relative-1').due") === '2027-06-15', 'suggested deadline is calculated relative to the wedding date');
ev("_wUpdateItem('tasks','relative-1','due','2027-07-01'); _wApplyRelativeDates('2028-07-15',false)");
t.ok(ev("weddingData.tasks.find(x=>x.id==='relative-1').due") === '2027-07-01', 'a manually edited deadline is preserved');

ev("_wUpdateSetting('syncMain',true,'boolean')");
t.ok(ev("todoCategories.some(c=>c.id==='wedding')"), 'connection setting creates a dedicated To-Do section');
t.ok(ev("todos.filter(x=>x.weddingTaskId).length") === 4, 'wedding tasks mirror into the main To-Dos');
t.ok(ev("todos.find(x=>x.weddingTaskId==='task-1').done") === true, 'mirrored completion stays in sync');

ev("showWeddingTab('budget'); document.getElementById('w-budget-desc').value='Venue deposit'; document.getElementById('w-budget-cat').value='Venue'; document.getElementById('w-budget-est').value='5000'; addWeddingBudgetItem()");
t.ok(ev("weddingData.budgetItems.length") === 1, 'wedding budget item is added');
t.ok(ev("weddingData.budgetItems[0].estimated") === 5000, 'budget amount is stored as a number');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('$5,000')"), 'budget total renders');

ev("showWeddingTab('guests')");
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Stay platform-neutral')"), 'guest transfer stays platform-neutral');
ev("document.getElementById('w-guest-name').value='Mui household'; document.getElementById('w-guest-size').value='4'; addWeddingGuest()");
t.ok(ev("weddingData.guests[0].partySize") === 4, 'lightweight guest headcount works');
t.ok(ev("_wParseCsv('Name,Party Size\\r\\nMui household,4').length") === 2, 'neutral CSV parser handles exported rows');
const csvCols = ev("_wGuestCsvColumns(['First Name','Last Name','Party Name','Party Size'])");
t.ok(csvCols.name === -1 && csvCols.first === 0 && csvCols.last === 1, 'first and last name columns are combined instead of treating First Name as a full name');
t.ok(csvCols.size === 3, 'party size does not accidentally map to Party Name');

ev("showWeddingTab('vendors'); document.getElementById('w-vendor-name').value='Garden venue'; document.getElementById('w-vendor-score').value='5'; document.getElementById('w-vendor-quote').value='8500'; addWeddingVendor()");
t.ok(ev("weddingData.vendors[0].score") === 5, 'vendor comparison score is saved');
t.ok(ev("weddingData.vendors[0].quote") === 8500, 'vendor quote is saved');
t.ok(ev("_wSafeHref('javascript:alert(1)')") === '', 'unsafe vendor and registry links are rejected');
ev("_wUpdateItem('vendors',weddingData.vendors[0].id,'status','Booked')");
t.ok(ev("weddingData.budgetItems.some(x=>x.vendorId===weddingData.vendors[0].id)"), 'booking a vendor creates a linked budget item');
t.ok(ev("weddingData.tasks.filter(x=>x.vendorId===weddingData.vendors[0].id).length") === 2, 'booking a vendor creates contract and deposit tasks');
ev("_wUpdateItem('vendors',weddingData.vendors[0].id,'quote','9100','number')");
t.ok(ev("weddingData.budgetItems.find(x=>x.vendorId===weddingData.vendors[0].id).estimated") === 9100, 'editing a booked vendor refreshes its linked budget amount');
ev("_wCreateVendorWorkflow(weddingData.vendors[0].id,false)");
t.ok(ev("weddingData.budgetItems.filter(x=>x.vendorId===weddingData.vendors[0].id).length") === 1, 're-linking a vendor does not duplicate its budget item');
t.ok(ev("weddingData.tasks.filter(x=>x.vendorId===weddingData.vendors[0].id).length") === 2, 're-linking a vendor does not duplicate its tasks');

ev("showWeddingTab('timeline'); document.getElementById('w-time-title').value='Book venue'; addWeddingTimeline()");
t.ok(ev("weddingData.timeline.some(x=>x.title==='Book venue' && !x.date)"), 'timeline milestone is added without requiring a date');
ev("showWeddingTab('registry'); document.getElementById('w-reg-name').value='Zola registry'; addWeddingRegistry()");
t.ok(ev("weddingData.registry.length") === 1, 'registry idea is added');
ev("showWeddingTab('honeymoon'); document.getElementById('w-honey-name').value='Kyoto hotel'; document.getElementById('w-honey-cost').value='1200'; addWeddingHoneymoonIdea()");
t.ok(ev("weddingData.honeymoon.ideas[0].cost") === 1200, 'honeymoon idea and cost are saved');

ev("showWeddingTab('settings')");
t.ok(ev("(_wUpdateSetting('budgetTarget','0','number'), weddingData.settings.budgetTarget)") === 0, 'a zero or cleared working budget remains zero');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Seating chart & table assignments')"), 'seating is clearly reserved for later');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Pinterest remains your inspiration board')"), 'inspiration stays intentionally out of scope');
t.ok(ev("document.getElementById('wedding-content').textContent.includes('Privacy check')"), 'privacy guardrail is visible before detailed guest data');
t.ok(errors.length === 0, 'no jsdom runtime errors', errors.join(' | '));

close();
t.done();
