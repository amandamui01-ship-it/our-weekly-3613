// ─── OUR WEDDING ─────────────────────────────────────────────────────────────
// Kept in its own file so the planning workspace can grow without making the already-large
// application script harder to navigate. Data lives in one Firestore document, but each section
// is saved as a separate field so editing the budget never overwrites the guest list.

const WEDDING_DEFAULT_TASKS = [
  {title:'Talk about the kind of wedding we want',category:'Vision',assignee:'Both',priority:'high',notes:'Size, location, formality, and the feeling we want the day to have.'},
  {title:'Set an initial wedding budget',category:'Budget',assignee:'Both',priority:'high',notes:'A starting number is enough; it can change as quotes arrive.'},
  {title:'Draft a first-pass guest count',category:'Guests',assignee:'Both',priority:'high',notes:'A rough headcount helps narrow venue and budget decisions.'},
  {title:'Choose a season or target year',category:'Timeline',assignee:'Both',priority:'normal',notes:''},
  {title:'Research and shortlist venues',category:'Venue',assignee:'Both',priority:'high',notes:''},
  {title:'Tour favorite venues',category:'Venue',assignee:'Both',priority:'normal',notes:''},
  {title:'Choose and book the venue',category:'Venue',assignee:'Both',priority:'high',notes:''},
  {title:'Research photographer options',category:'Vendors',assignee:'Both',priority:'normal',notes:''},
  {title:'Research catering options',category:'Vendors',assignee:'Both',priority:'normal',notes:''},
  {title:'Research music or entertainment',category:'Vendors',assignee:'Both',priority:'normal',notes:''},
  {title:'Choose wedding party',category:'People',assignee:'Both',priority:'normal',notes:''},
  {title:'Create a wedding website',category:'Guests',assignee:'Both',priority:'normal',notes:''},
  {title:'Choose save-the-dates and invitations',category:'Stationery',assignee:'Both',priority:'normal',notes:''},
  {title:'Start the registry',category:'Registry',assignee:'Both',priority:'normal',notes:''},
  {title:'Discuss honeymoon priorities',category:'Honeymoon',assignee:'Both',priority:'normal',notes:''},
  {title:'Research attire',category:'Attire',assignee:'Both',priority:'normal',notes:''},
  {title:'Research florist and decor',category:'Vendors',assignee:'Both',priority:'normal',notes:''},
  {title:'Make a day-of timeline',category:'Timeline',assignee:'Both',priority:'normal',notes:''}
];

function _weddingSeedTasks() {
  return WEDDING_DEFAULT_TASKS.map(function(t, i) {
    return Object.assign({id:'wt-seed-' + i,done:false,due:'',suggested:true}, t);
  });
}

function _weddingBlankState() {
  return {
    settings:{date:'',budgetTarget:0,guestTarget:0,syncMain:false},
    tasks:_weddingSeedTasks(),
    budgetItems:[],
    guests:[],
    vendors:[],
    timeline:[],
    registry:[],
    honeymoon:{destination:'',dates:'',budget:0,notes:'',ideas:[]}
  };
}

let weddingData = _weddingBlankState();
let _weddingTab = 'overview';
let _weddingTaskFilter = 'open';
let _weddingFirestoreInited = false;
let _weddingSyncRetry = null;

function _weddingNormalize(raw) {
  const seed = _weddingBlankState();
  const d = raw && typeof raw === 'object' ? raw : {};
  return {
    settings:Object.assign({}, seed.settings, d.settings || {}),
    tasks:Array.isArray(d.tasks) ? d.tasks : seed.tasks,
    budgetItems:Array.isArray(d.budgetItems) ? d.budgetItems : [],
    guests:Array.isArray(d.guests) ? d.guests : [],
    vendors:Array.isArray(d.vendors) ? d.vendors : [],
    timeline:Array.isArray(d.timeline) ? d.timeline : [],
    registry:Array.isArray(d.registry) ? d.registry : [],
    honeymoon:Object.assign({}, seed.honeymoon, d.honeymoon || {}, {
      ideas:Array.isArray(d.honeymoon && d.honeymoon.ideas) ? d.honeymoon.ideas : []
    })
  };
}

function initWeddingFirestore() {
  if (_weddingFirestoreInited) return;
  _weddingFirestoreInited = true;
  _listen('wedding', function(snap) {
    if (!snap.exists) {
      weddingData = _weddingBlankState();
      db.collection('state').doc('wedding').set(weddingData).catch(_onSaveErr);
    } else {
      weddingData = _weddingNormalize(snap.data());
    }
    _syncWeddingTasksToMain();
    if (isActive('wedding') && !_hasTypingFocus('#page-wedding')) renderWedding();
  });
}

auth.onAuthStateChanged(function(user) {
  if (user) initWeddingFirestore();
  else {
    _weddingFirestoreInited = false;
    weddingData = _weddingBlankState();
  }
});

function _wUid(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}
function _wNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function _wMoney(v) {
  return '$' + _wNum(v).toLocaleString(undefined, {minimumFractionDigits:0,maximumFractionDigits:2});
}
function _wAttr(v) {
  return escHtml(String(v == null ? '' : v));
}
function _wNiceDate(iso) {
  if (!_isDateStr(iso)) return '';
  const p = iso.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(undefined, {month:'short',day:'numeric',year:'numeric'});
}
function _wSafeHref(value) {
  try {
    const u = new URL(String(value || ''));
    return (u.protocol === 'http:' || u.protocol === 'https:') ? _wAttr(u.href) : '';
  } catch (_) {
    return '';
  }
}
function _wVal(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}
function _wSelect(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}
function _wPercent(n, d) {
  return d > 0 ? Math.max(0, Math.min(100, Math.round((n / d) * 100))) : 0;
}
function _wEmpty(icon, title, detail) {
  return '<div class="w-card w-empty"><div style="font-size:28px;margin-bottom:8px">' + icon + '</div><strong style="display:block;color:var(--text);margin-bottom:5px">' + escHtml(title) + '</strong>' + escHtml(detail) + '</div>';
}
function _wSectionHead(title, detail, action) {
  return '<div class="wedding-section-head"><div><h2>' + title + '</h2><p>' + detail + '</p></div>' + (action || '') + '</div>';
}
function _wProgress(value, max) {
  return '<div class="w-progress" aria-label="' + _wPercent(value, max) + '% complete"><span style="width:' + _wPercent(value, max) + '%"></span></div>';
}

function _saveWeddingField(field) {
  const patch = {};
  patch[field] = weddingData[field];
  db.collection('state').doc('wedding').set(patch, {merge:true}).catch(_onSaveErr);
  if (field === 'tasks' || field === 'settings') _syncWeddingTasksToMain();
}

function _syncWeddingTasksToMain() {
  clearTimeout(_weddingSyncRetry);
  if (typeof _todosLoaded !== 'undefined' && !_todosLoaded) {
    _weddingSyncRetry = setTimeout(_syncWeddingTasksToMain, 500);
    return;
  }
  const base = todos.filter(function(t) { return !t.weddingTaskId; });
  let mirrors = [];
  if (weddingData.settings.syncMain) {
    if (!todoCategories.some(function(c) { return c.id === 'wedding'; })) {
      const category = {id:'wedding',label:'💍 Our Wedding'};
      todoCategories.push(category);
      _updateOrCreate('todoCategories', {items:firebase.firestore.FieldValue.arrayUnion(category)}, function() { return {items:todoCategories}; });
    }
    mirrors = weddingData.tasks.map(function(t) {
      const item = {
        id:'wedding-' + t.id,
        weddingTaskId:t.id,
        text:t.title,
        cat:'wedding',
        done:!!t.done,
        priority:t.priority === 'high' ? 'urgent' : 'none'
      };
      if (_isDateStr(t.due)) item.due = t.due;
      return item;
    });
  }
  const next = base.concat(mirrors);
  if (JSON.stringify(next) !== JSON.stringify(todos)) {
    todos = next;
    // Rebuild only the wedding-owned subset from the CURRENT server array. A whole-array save here
    // could erase an unrelated to-do that the other partner added while this client was stale.
    _txUpdateItems('todos', function(items) {
      return items.filter(function(t) { return !t.weddingTaskId; }).concat(mirrors);
    }, function() { return todos; });
    if (isActive('todos')) renderTodos();
    if (isActive('dates')) renderCalendar();
  }
}

function renderWedding() {
  const content = document.getElementById('wedding-content');
  if (!content) return;
  const dateLine = document.getElementById('wedding-date-line');
  const date = weddingData.settings.date;
  if (_isDateStr(date)) {
    const days = _daysBetween(new Date(_todayLocal() + 'T00:00:00'), new Date(date + 'T00:00:00'));
    dateLine.textContent = _wNiceDate(date) + (days >= 0 ? ' · ' + days.toLocaleString() + ' days to go' : '');
  } else {
    dateLine.textContent = 'Date undecided — dreaming comes first';
  }
  document.querySelectorAll('#wedding-tabs button').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.wtab === _weddingTab);
  });
  const renderers = {
    overview:_renderWeddingOverview,
    checklist:_renderWeddingChecklist,
    budget:_renderWeddingBudget,
    guests:_renderWeddingGuests,
    vendors:_renderWeddingVendors,
    timeline:_renderWeddingTimeline,
    registry:_renderWeddingRegistry,
    honeymoon:_renderWeddingHoneymoon,
    settings:_renderWeddingSettings
  };
  content.innerHTML = (renderers[_weddingTab] || _renderWeddingOverview)();
}

function showWeddingTab(name) {
  _weddingTab = name;
  renderWedding();
  const tabs = document.getElementById('wedding-tabs');
  const active = tabs && tabs.querySelector('[data-wtab="' + name + '"]');
  if (active) active.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
}
function openWeddingChecklist() {
  showPage('wedding');
  setTimeout(function() { showWeddingTab('checklist'); }, 180);
}

function _renderWeddingOverview() {
  const tasksDone = weddingData.tasks.filter(function(t) { return t.done; }).length;
  const budgetActual = weddingData.budgetItems.reduce(function(s, x) { return s + _wNum(x.actual); }, 0);
  const guestCount = weddingData.guests.reduce(function(s, x) { return s + Math.max(1, _wNum(x.partySize)); }, 0);
  const booked = weddingData.vendors.filter(function(v) { return v.status === 'Booked'; }).length;
  const open = weddingData.tasks.filter(function(t) { return !t.done; }).sort(function(a, b) {
    return (a.due || '9999').localeCompare(b.due || '9999');
  });
  const next = open[0];
  const target = _wNum(weddingData.settings.budgetTarget);
  let setup = '';
  if (!weddingData.settings.date || !target) {
    setup = '<div class="w-card w-focus" style="margin-bottom:14px"><div class="w-card-title">A gentle place to begin</div><div class="w-focus-title">Nothing has to be decided all at once.</div><div class="w-muted">Add a target budget or a date whenever you are ready. The checklist works even while both are undecided.</div><div class="w-quick-actions"><button class="w-btn w-btn-primary" onclick="showWeddingTab(\'settings\')">Set the basics</button><button class="w-btn" onclick="showWeddingTab(\'vendors\')">Start a venue shortlist</button></div></div>';
  }
  return _wSectionHead('Planning dashboard','A calm overview of the decisions, money, and people involved.') +
    setup +
    '<div class="w-grid w-grid-4" style="margin-bottom:14px">' +
      '<div class="w-card w-stat"><div class="w-stat-value">' + tasksDone + '/' + weddingData.tasks.length + '</div><div class="w-stat-label">Tasks complete</div>' + _wProgress(tasksDone,weddingData.tasks.length) + '</div>' +
      '<div class="w-card w-stat"><div class="w-stat-value">' + _wMoney(budgetActual) + '</div><div class="w-stat-label">' + (target ? 'of ' + _wMoney(target) : 'Spent so far') + '</div>' + _wProgress(budgetActual,target) + '</div>' +
      '<div class="w-card w-stat"><div class="w-stat-value">' + guestCount + '</div><div class="w-stat-label">Early headcount</div>' + _wProgress(guestCount,_wNum(weddingData.settings.guestTarget)) + '</div>' +
      '<div class="w-card w-stat"><div class="w-stat-value">' + booked + '/' + weddingData.vendors.length + '</div><div class="w-stat-label">Options booked</div>' + _wProgress(booked,weddingData.vendors.length) + '</div>' +
    '</div>' +
    '<div class="w-grid w-grid-2">' +
      '<div class="w-card w-focus"><div class="w-card-title">Next focus</div>' +
        (next ? '<div class="w-focus-title">' + escHtml(next.title) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(next.category) + '</span><span class="w-chip">' + escHtml(next.assignee) + '</span>' + (next.due ? '<span class="w-chip w-chip-warn">Due ' + escHtml(_wNiceDate(next.due)) + '</span>' : '') + '</div>' : '<div class="w-focus-title">You are all caught up ✨</div>') +
        '<div class="w-quick-actions"><button class="w-btn w-btn-primary" onclick="showWeddingTab(\'checklist\')">Open checklist</button><button class="w-btn" onclick="showWeddingTab(\'budget\')">Open budget</button></div></div>' +
      '<div class="w-card"><div class="w-card-title">Planning rhythm</div><div class="w-muted" style="margin-bottom:12px">Keep the next decision small: shortlist first, compare second, book only when it feels right.</div>' +
        '<div class="w-item-meta"><span class="w-chip w-chip-sage">1. Dream</span><span class="w-chip">2. Research</span><span class="w-chip">3. Compare</span><span class="w-chip w-chip-rose">4. Book</span></div>' +
        '<div class="w-quick-actions"><button class="w-btn" onclick="showWeddingTab(\'vendors\')">Compare vendors</button><button class="w-btn" onclick="showWeddingTab(\'timeline\')">See timeline</button></div></div>' +
    '</div>';
}

function _taskOptions(list, current) {
  return list.map(function(x) { return '<option' + (x === current ? ' selected' : '') + '>' + escHtml(x) + '</option>'; }).join('');
}
function _renderWeddingChecklist() {
  const shown = weddingData.tasks.filter(function(t) {
    return _weddingTaskFilter === 'all' || (_weddingTaskFilter === 'done' ? t.done : !t.done);
  });
  const done = weddingData.tasks.filter(function(t) { return t.done; }).length;
  const items = shown.map(function(t) {
    return '<details class="w-card w-item' + (t.done ? ' done' : '') + '"><summary>' +
      '<button class="w-check' + (t.done ? ' on' : '') + '" onclick="toggleWeddingTask(\'' + t.id + '\');event.preventDefault();event.stopPropagation()" aria-label="Mark task complete">' + (t.done ? '✓' : '') + '</button>' +
      '<div class="w-item-main"><div class="w-item-title">' + escHtml(t.title) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(t.category || 'Planning') + '</span><span class="w-chip">' + escHtml(t.assignee || 'Both') + '</span>' + (t.due ? '<span class="w-chip w-chip-warn">' + escHtml(_wNiceDate(t.due)) + '</span>' : '') + (t.suggested ? '<span class="w-chip">Suggested</span>' : '') + '</div></div></summary>' +
      '<div class="w-item-body"><div class="w-form">' +
        '<div class="w-field w-6 w-mobile-full"><label>Task</label><input value="' + _wAttr(t.title) + '" onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'title\',this.value)"></div>' +
        '<div class="w-field w-3"><label>Assignee</label><select onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'assignee\',this.value)">' + _taskOptions(['Both','Amanda','Aidan'],t.assignee) + '</select></div>' +
        '<div class="w-field w-3"><label>Priority</label><select onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'priority\',this.value)">' + _taskOptions(['normal','high'],t.priority) + '</select></div>' +
        '<div class="w-field w-3"><label>Due date</label><input type="date" value="' + _wAttr(t.due) + '" onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'due\',this.value)"></div>' +
        '<div class="w-field w-3"><label>Category</label><input value="' + _wAttr(t.category) + '" onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'category\',this.value)"></div>' +
        '<div class="w-field w-6 w-mobile-full"><label>Notes</label><input value="' + _wAttr(t.notes) + '" placeholder="Anything helpful..." onchange="_wUpdateItem(\'tasks\',\'' + t.id + '\',\'notes\',this.value)"></div>' +
        '<div class="w-field w-12"><button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'tasks\',\'' + t.id + '\')">Delete task</button></div>' +
      '</div></div></details>';
  }).join('');
  return _wSectionHead('Wedding checklist',done + ' of ' + weddingData.tasks.length + ' complete. Suggested tasks are a starting point; every item can be changed or removed.') +
    '<details class="w-card w-add"><summary>Add a custom task</summary><div class="w-form">' +
      '<div class="w-field w-6 w-mobile-full"><label>Task</label><input id="w-task-title" placeholder="What needs doing?"></div>' +
      '<div class="w-field w-3"><label>Category</label><input id="w-task-category" placeholder="Planning"></div>' +
      '<div class="w-field w-3"><label>Assignee</label><select id="w-task-assignee"><option>Both</option><option>Amanda</option><option>Aidan</option></select></div>' +
      '<div class="w-field w-3"><label>Due date</label><input type="date" id="w-task-due"></div>' +
      '<div class="w-field w-3"><label>Priority</label><select id="w-task-priority"><option value="normal">Normal</option><option value="high">High</option></select></div>' +
      '<div class="w-field w-6 w-mobile-full"><label>Notes</label><input id="w-task-notes" placeholder="Optional"></div>' +
      '<div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingTask()">Add task</button></div>' +
    '</div></details>' +
    '<div class="w-filterbar"><button class="' + (_weddingTaskFilter === 'open' ? 'active' : '') + '" onclick="_weddingTaskFilter=\'open\';renderWedding()">Open</button><button class="' + (_weddingTaskFilter === 'done' ? 'active' : '') + '" onclick="_weddingTaskFilter=\'done\';renderWedding()">Completed</button><button class="' + (_weddingTaskFilter === 'all' ? 'active' : '') + '" onclick="_weddingTaskFilter=\'all\';renderWedding()">All</button></div>' +
    '<div class="w-list">' + (items || _wEmpty('✓','Nothing here','Try another filter or add a task.')) + '</div>';
}

function addWeddingTask() {
  const title = _wVal('w-task-title');
  if (!title) return showToast('Add a task name first');
  weddingData.tasks.push({
    id:_wUid('wt'),title:title,category:_wVal('w-task-category') || 'Planning',
    assignee:_wSelect('w-task-assignee') || 'Both',due:_wSelect('w-task-due'),
    priority:_wSelect('w-task-priority') || 'normal',notes:_wVal('w-task-notes'),done:false,suggested:false
  });
  _saveWeddingField('tasks');
  _weddingTaskFilter = 'open';
  renderWedding();
  showToast('Wedding task added');
}
function toggleWeddingTask(id) {
  const t = weddingData.tasks.find(function(x) { return x.id === id; });
  if (!t) return;
  t.done = !t.done;
  _saveWeddingField('tasks');
  renderWedding();
  if (t.done) showToast('One step closer 💕');
}

function _renderWeddingBudget() {
  const estimate = weddingData.budgetItems.reduce(function(s,x) { return s + _wNum(x.estimated); },0);
  const actual = weddingData.budgetItems.reduce(function(s,x) { return s + _wNum(x.actual); },0);
  const paid = weddingData.budgetItems.filter(function(x) { return x.paid; }).reduce(function(s,x) { return s + _wNum(x.actual); },0);
  const target = _wNum(weddingData.settings.budgetTarget);
  const items = weddingData.budgetItems.map(function(x) {
    return '<details class="w-card w-item"><summary><div class="w-item-main"><div class="w-item-title">' + escHtml(x.description) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(x.category) + '</span><span class="w-chip">Est. ' + _wMoney(x.estimated) + '</span><span class="w-chip w-chip-sage">Actual ' + _wMoney(x.actual) + '</span>' + (x.paid ? '<span class="w-chip w-chip-sage">Paid</span>' : '') + (x.due ? '<span class="w-chip w-chip-warn">' + escHtml(_wNiceDate(x.due)) + '</span>' : '') + '</div></div></summary>' +
      '<div class="w-item-body"><div class="w-form">' +
        '<div class="w-field w-3"><label>Category</label><input value="' + _wAttr(x.category) + '" onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'category\',this.value)"></div>' +
        '<div class="w-field w-3"><label>Estimated</label><input type="number" min="0" step=".01" value="' + _wAttr(x.estimated) + '" onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'estimated\',this.value,\'number\')"></div>' +
        '<div class="w-field w-3"><label>Actual</label><input type="number" min="0" step=".01" value="' + _wAttr(x.actual) + '" onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'actual\',this.value,\'number\')"></div>' +
        '<div class="w-field w-3"><label>Payment due</label><input type="date" value="' + _wAttr(x.due) + '" onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'due\',this.value)"></div>' +
        '<div class="w-field w-3"><label>Paid by</label><select onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'payer\',this.value)">' + _taskOptions(['Unassigned','Amanda','Aidan','Both'],x.payer) + '</select></div>' +
        '<div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'paid\',this.value===\'Paid\',\'boolean\')"><option' + (!x.paid ? ' selected' : '') + '>Unpaid</option><option' + (x.paid ? ' selected' : '') + '>Paid</option></select></div>' +
        '<div class="w-field w-6 w-mobile-full"><label>Notes</label><input value="' + _wAttr(x.notes) + '" onchange="_wUpdateItem(\'budgetItems\',\'' + x.id + '\',\'notes\',this.value)"></div>' +
        '<div class="w-field w-12"><button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'budgetItems\',\'' + x.id + '\')">Delete expense</button></div>' +
      '</div></div></details>';
  }).join('');
  return _wSectionHead('Wedding budget','Separate from your household budget. Track estimates early, then replace them with real quotes and payments.') +
    '<div class="w-grid w-grid-4" style="margin-bottom:14px"><div class="w-card w-stat"><div class="w-stat-value">' + _wMoney(target) + '</div><div class="w-stat-label">Target</div></div><div class="w-card w-stat"><div class="w-stat-value">' + _wMoney(estimate) + '</div><div class="w-stat-label">Estimated</div></div><div class="w-card w-stat"><div class="w-stat-value">' + _wMoney(actual) + '</div><div class="w-stat-label">Actual</div>' + _wProgress(actual,target) + '</div><div class="w-card w-stat"><div class="w-stat-value">' + _wMoney(paid) + '</div><div class="w-stat-label">Paid</div></div></div>' +
    '<details class="w-card w-add"><summary>Add a budget item</summary><div class="w-form">' +
      '<div class="w-field w-3"><label>Category</label><input id="w-budget-cat" placeholder="Venue"></div><div class="w-field w-6 w-mobile-full"><label>Description</label><input id="w-budget-desc" placeholder="Venue rental"></div><div class="w-field w-3"><label>Estimated</label><input id="w-budget-est" type="number" min="0" step=".01" placeholder="$"></div>' +
      '<div class="w-field w-3"><label>Actual</label><input id="w-budget-actual" type="number" min="0" step=".01" placeholder="$"></div><div class="w-field w-3"><label>Payment due</label><input id="w-budget-due" type="date"></div><div class="w-field w-3"><label>Paid by</label><select id="w-budget-payer"><option>Unassigned</option><option>Amanda</option><option>Aidan</option><option>Both</option></select></div><div class="w-field w-3"><label>Notes</label><input id="w-budget-notes" placeholder="Optional"></div>' +
      '<div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingBudgetItem()">Add budget item</button></div></div></details>' +
    '<div class="w-list">' + (items || _wEmpty('💰','No wedding expenses yet','Start with broad estimates; details can come later.')) + '</div>';
}
function addWeddingBudgetItem() {
  const description = _wVal('w-budget-desc');
  if (!description) return showToast('Add a description first');
  weddingData.budgetItems.push({id:_wUid('wb'),description:description,category:_wVal('w-budget-cat') || 'Misc',estimated:_wNum(_wVal('w-budget-est')),actual:_wNum(_wVal('w-budget-actual')),due:_wSelect('w-budget-due'),payer:_wSelect('w-budget-payer') || 'Unassigned',notes:_wVal('w-budget-notes'),paid:false});
  _saveWeddingField('budgetItems'); renderWedding(); showToast('Budget item added');
}

function _renderWeddingGuests() {
  const people = weddingData.guests.reduce(function(s,x) { return s + Math.max(1,_wNum(x.partySize)); },0);
  const yes = weddingData.guests.filter(function(x) { return x.status === 'Yes'; }).reduce(function(s,x) { return s + Math.max(1,_wNum(x.partySize)); },0);
  const items = weddingData.guests.map(function(g) {
    return '<details class="w-card w-item"><summary><div class="w-item-main"><div class="w-item-title">' + escHtml(g.name) + '</div><div class="w-item-meta">' + (g.household ? '<span class="w-chip">' + escHtml(g.household) + '</span>' : '') + '<span class="w-chip w-chip-rose">Party of ' + Math.max(1,_wNum(g.partySize)) + '</span><span class="w-chip' + (g.status === 'Yes' ? ' w-chip-sage' : '') + '">' + escHtml(g.status || 'Considering') + '</span></div></div></summary><div class="w-item-body"><div class="w-form">' +
      '<div class="w-field w-6"><label>Name</label><input value="' + _wAttr(g.name) + '" onchange="_wUpdateItem(\'guests\',\'' + g.id + '\',\'name\',this.value)"></div><div class="w-field w-3"><label>Household</label><input value="' + _wAttr(g.household) + '" onchange="_wUpdateItem(\'guests\',\'' + g.id + '\',\'household\',this.value)"></div><div class="w-field w-3"><label>Party size</label><input type="number" min="1" value="' + _wAttr(g.partySize) + '" onchange="_wUpdateItem(\'guests\',\'' + g.id + '\',\'partySize\',this.value,\'number\')"></div>' +
      '<div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'guests\',\'' + g.id + '\',\'status\',this.value)">' + _taskOptions(['Considering','Invited','Yes','No','Maybe'],g.status) + '</select></div><div class="w-field w-8 w-mobile-full"><label>Notes</label><input value="' + _wAttr(g.notes) + '" onchange="_wUpdateItem(\'guests\',\'' + g.id + '\',\'notes\',this.value)"></div><div class="w-field w-12"><button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'guests\',\'' + g.id + '\')">Remove guest</button></div>' +
      '</div></div></details>';
  }).join('');
  return _wSectionHead('Early guest list','Use this for rough headcount and budget decisions. Move detailed RSVPs to the guest platform you choose later.') +
    '<div class="w-note"><strong>This list is intentionally portable.</strong> Keep early headcount here, then export it when you choose a guest website and RSVP service. No vendor lock-in required.</div>' +
    '<div class="w-grid w-grid-3" style="margin-bottom:14px"><div class="w-card w-stat"><div class="w-stat-value">' + weddingData.guests.length + '</div><div class="w-stat-label">Households / entries</div></div><div class="w-card w-stat"><div class="w-stat-value">' + people + '</div><div class="w-stat-label">Possible guests</div></div><div class="w-card w-stat"><div class="w-stat-value">' + yes + '</div><div class="w-stat-label">Confirmed yes</div></div></div>' +
    '<details class="w-card w-add"><summary>Add a person or household</summary><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Name</label><input id="w-guest-name" placeholder="Name or couple"></div><div class="w-field w-3"><label>Household / side</label><input id="w-guest-house" placeholder="Amanda family"></div><div class="w-field w-3"><label>Party size</label><input id="w-guest-size" type="number" min="1" value="1"></div><div class="w-field w-3"><label>Status</label><select id="w-guest-status"><option>Considering</option><option>Invited</option><option>Yes</option><option>No</option><option>Maybe</option></select></div><div class="w-field w-8 w-mobile-full"><label>Notes</label><input id="w-guest-notes" placeholder="Optional"></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingGuest()">Add guest</button></div></div></details>' +
    '<div class="w-list">' + (items || _wEmpty('🥂','No names yet','Start with a rough list when you are ready.')) + '</div>';
}
function addWeddingGuest() {
  const name = _wVal('w-guest-name');
  if (!name) return showToast('Add a name first');
  weddingData.guests.push({id:_wUid('wg'),name:name,household:_wVal('w-guest-house'),partySize:Math.max(1,_wNum(_wVal('w-guest-size'))),status:_wSelect('w-guest-status') || 'Considering',notes:_wVal('w-guest-notes')});
  _saveWeddingField('guests'); renderWedding(); showToast('Guest added');
}

function _renderWeddingVendors() {
  const sorted = weddingData.vendors.slice().sort(function(a,b) { return Number(!!b.favorite) - Number(!!a.favorite) || _wNum(b.score) - _wNum(a.score); });
  const items = sorted.map(function(v) {
    const href = _wSafeHref(v.url);
    return '<details class="w-card w-item"><summary>' + (v.favorite ? '<span class="w-favorite">♥</span>' : '') + '<div class="w-item-main"><div class="w-item-title">' + escHtml(v.name) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(v.type) + '</span><span class="w-chip' + (v.status === 'Booked' ? ' w-chip-sage' : '') + '">' + escHtml(v.status) + '</span><span class="w-chip">' + _wMoney(v.quote) + '</span>' + (v.score ? '<span class="w-score">' + '★'.repeat(Math.max(0,Math.min(5,_wNum(v.score)))) + '</span>' : '') + '</div></div></summary><div class="w-item-body"><div class="w-form">' +
      '<div class="w-field w-3"><label>Type</label><select onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'type\',this.value)">' + _taskOptions(['Venue','Photographer','Catering','Music','Florist','Planner','Officiant','Hair & Makeup','Rentals','Cake','Other'],v.type) + '</select></div><div class="w-field w-6 w-mobile-full"><label>Name</label><input value="' + _wAttr(v.name) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'name\',this.value)"></div><div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'status\',this.value)">' + _taskOptions(['Researching','Contacted','Touring','Quoted','Booked','Passed'],v.status) + '</select></div>' +
      '<div class="w-field w-3"><label>Quote</label><input type="number" min="0" value="' + _wAttr(v.quote) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'quote\',this.value,\'number\')"></div><div class="w-field w-3"><label>Deposit</label><input type="number" min="0" value="' + _wAttr(v.deposit) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'deposit\',this.value,\'number\')"></div><div class="w-field w-3"><label>Deposit due</label><input type="date" value="' + _wAttr(v.depositDue) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'depositDue\',this.value)"></div><div class="w-field w-3"><label>Score (1–5)</label><input type="number" min="0" max="5" value="' + _wAttr(v.score) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'score\',this.value,\'number\')"></div>' +
      '<div class="w-field w-6"><label>Contact</label><input value="' + _wAttr(v.contact) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'contact\',this.value)"></div><div class="w-field w-6"><label>Website</label><input value="' + _wAttr(v.url) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'url\',this.value)"></div><div class="w-field w-12"><label>Comparison notes</label><textarea onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'notes\',this.value)">' + escHtml(v.notes || '') + '</textarea></div>' +
      '<div class="w-field w-12" style="display:flex;gap:8px;flex-wrap:wrap"><button class="w-btn w-btn-small" onclick="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'favorite\',' + (!v.favorite) + ',\'boolean\');renderWedding()">' + (v.favorite ? 'Remove favorite' : '♥ Favorite') + '</button>' + (href ? '<a class="w-btn w-btn-small" href="' + href + '" target="_blank" rel="noopener">Open website ↗</a>' : '') + '<button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'vendors\',\'' + v.id + '\')">Remove option</button></div>' +
      '</div></div></details>';
  }).join('');
  return _wSectionHead('Venues & vendors','Save options, compare quotes and notes, score favorites, and track deposits without opening ten tabs.') +
    '<details class="w-card w-add"><summary>Add a venue or vendor</summary><div class="w-form"><div class="w-field w-3"><label>Type</label><select id="w-vendor-type"><option>Venue</option><option>Photographer</option><option>Catering</option><option>Music</option><option>Florist</option><option>Planner</option><option>Officiant</option><option>Hair & Makeup</option><option>Rentals</option><option>Cake</option><option>Other</option></select></div><div class="w-field w-6 w-mobile-full"><label>Name</label><input id="w-vendor-name" placeholder="Option name"></div><div class="w-field w-3"><label>Status</label><select id="w-vendor-status"><option>Researching</option><option>Contacted</option><option>Touring</option><option>Quoted</option><option>Booked</option></select></div><div class="w-field w-3"><label>Quote</label><input id="w-vendor-quote" type="number" min="0" placeholder="$"></div><div class="w-field w-3"><label>Score (1–5)</label><input id="w-vendor-score" type="number" min="0" max="5"></div><div class="w-field w-6"><label>Contact</label><input id="w-vendor-contact" placeholder="Email or phone"></div><div class="w-field w-6"><label>Website</label><input id="w-vendor-url" type="url" placeholder="https://"></div><div class="w-field w-6 w-mobile-full"><label>Comparison notes</label><input id="w-vendor-notes" placeholder="Pros, cons, capacity, vibe..."></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingVendor()">Add option</button></div></div></details>' +
    '<div class="w-list">' + (items || _wEmpty('🏛️','No options saved yet','Start with venues, then add vendors as you research.')) + '</div>';
}
function addWeddingVendor() {
  const name = _wVal('w-vendor-name');
  if (!name) return showToast('Add a name first');
  weddingData.vendors.push({id:_wUid('wv'),type:_wSelect('w-vendor-type') || 'Venue',name:name,status:_wSelect('w-vendor-status') || 'Researching',quote:_wNum(_wVal('w-vendor-quote')),deposit:0,depositDue:'',score:_wNum(_wVal('w-vendor-score')),contact:_wVal('w-vendor-contact'),url:_wVal('w-vendor-url'),notes:_wVal('w-vendor-notes'),favorite:false});
  _saveWeddingField('vendors'); renderWedding(); showToast('Option added');
}

function _renderWeddingTimeline() {
  const sorted = weddingData.timeline.slice().sort(function(a,b) { return (a.date || '9999').localeCompare(b.date || '9999'); });
  const items = sorted.map(function(x) {
    return '<details class="w-card w-item' + (x.done ? ' done' : '') + '"><summary><button class="w-check' + (x.done ? ' on' : '') + '" onclick="_wUpdateItem(\'timeline\',\'' + x.id + '\',\'done\',' + (!x.done) + ',\'boolean\');renderWedding();event.preventDefault();event.stopPropagation()">' + (x.done ? '✓' : '') + '</button><div class="w-item-main"><div class="w-item-title">' + escHtml(x.title) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(x.stage || 'Milestone') + '</span>' + (x.date ? '<span class="w-chip w-chip-warn">' + escHtml(_wNiceDate(x.date)) + '</span>' : '<span class="w-chip">Date TBD</span>') + '</div></div></summary><div class="w-item-body"><div class="w-form"><div class="w-field w-6"><label>Milestone</label><input value="' + _wAttr(x.title) + '" onchange="_wUpdateItem(\'timeline\',\'' + x.id + '\',\'title\',this.value)"></div><div class="w-field w-3"><label>Stage</label><input value="' + _wAttr(x.stage) + '" onchange="_wUpdateItem(\'timeline\',\'' + x.id + '\',\'stage\',this.value)"></div><div class="w-field w-3"><label>Date</label><input type="date" value="' + _wAttr(x.date) + '" onchange="_wUpdateItem(\'timeline\',\'' + x.id + '\',\'date\',this.value)"></div><div class="w-field w-12"><label>Notes</label><input value="' + _wAttr(x.notes) + '" onchange="_wUpdateItem(\'timeline\',\'' + x.id + '\',\'notes\',this.value)"></div><div class="w-field w-12"><button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'timeline\',\'' + x.id + '\')">Delete milestone</button></div></div></div></details>';
  }).join('');
  return _wSectionHead('Timeline','Milestones stay useful while the wedding date is undecided; dates are optional.') +
    '<details class="w-card w-add"><summary>Add a milestone</summary><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Milestone</label><input id="w-time-title" placeholder="Book the venue"></div><div class="w-field w-3"><label>Stage</label><input id="w-time-stage" placeholder="Early planning"></div><div class="w-field w-3"><label>Date</label><input id="w-time-date" type="date"></div><div class="w-field w-12"><label>Notes</label><input id="w-time-notes" placeholder="Optional"></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingTimeline()">Add milestone</button></div></div></details><div class="w-list">' + (items || _wEmpty('🗓️','No milestones yet','Add broad planning moments now and exact dates later.')) + '</div>';
}
function addWeddingTimeline() {
  const title = _wVal('w-time-title');
  if (!title) return showToast('Add a milestone first');
  weddingData.timeline.push({id:_wUid('wm'),title:title,stage:_wVal('w-time-stage') || 'Planning',date:_wSelect('w-time-date'),notes:_wVal('w-time-notes'),done:false});
  _saveWeddingField('timeline'); renderWedding(); showToast('Milestone added');
}

function _renderWeddingRegistry() {
  const items = weddingData.registry.map(function(x) {
    const href = _wSafeHref(x.url);
    return '<details class="w-card w-item"><summary><div class="w-item-main"><div class="w-item-title">' + escHtml(x.name) + '</div><div class="w-item-meta">' + (x.store ? '<span class="w-chip w-chip-rose">' + escHtml(x.store) + '</span>' : '') + '<span class="w-chip">' + escHtml(x.status || 'Idea') + '</span></div></div></summary><div class="w-item-body"><div class="w-form"><div class="w-field w-6"><label>Item or registry</label><input value="' + _wAttr(x.name) + '" onchange="_wUpdateItem(\'registry\',\'' + x.id + '\',\'name\',this.value)"></div><div class="w-field w-3"><label>Store</label><input value="' + _wAttr(x.store) + '" onchange="_wUpdateItem(\'registry\',\'' + x.id + '\',\'store\',this.value)"></div><div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'registry\',\'' + x.id + '\',\'status\',this.value)">' + _taskOptions(['Idea','Added','Purchased','Archived'],x.status) + '</select></div><div class="w-field w-6"><label>Link</label><input value="' + _wAttr(x.url) + '" onchange="_wUpdateItem(\'registry\',\'' + x.id + '\',\'url\',this.value)"></div><div class="w-field w-6"><label>Notes</label><input value="' + _wAttr(x.notes) + '" onchange="_wUpdateItem(\'registry\',\'' + x.id + '\',\'notes\',this.value)"></div><div class="w-field w-12" style="display:flex;gap:8px">' + (href ? '<a class="w-btn w-btn-small" href="' + href + '" target="_blank" rel="noopener">Open link ↗</a>' : '') + '<button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'registry\',\'' + x.id + '\')">Remove</button></div></div></div></details>';
  }).join('');
  return _wSectionHead('Registry','A simple shortlist for registry services, funds, and gift ideas.') +
    '<details class="w-card w-add"><summary>Add a registry idea</summary><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Item or registry</label><input id="w-reg-name" placeholder="Registry service or gift idea"></div><div class="w-field w-3"><label>Store</label><input id="w-reg-store" placeholder="Store or service"></div><div class="w-field w-3"><label>Status</label><select id="w-reg-status"><option>Idea</option><option>Added</option><option>Purchased</option></select></div><div class="w-field w-6"><label>Link</label><input id="w-reg-url" type="url" placeholder="https://"></div><div class="w-field w-6"><label>Notes</label><input id="w-reg-notes" placeholder="Optional"></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingRegistry()">Add idea</button></div></div></details><div class="w-list">' + (items || _wEmpty('🎁','No registry ideas yet','Save services, funds, and items here as they come up.')) + '</div>';
}
function addWeddingRegistry() {
  const name = _wVal('w-reg-name');
  if (!name) return showToast('Add an item or registry name first');
  weddingData.registry.push({id:_wUid('wr'),name:name,store:_wVal('w-reg-store'),status:_wSelect('w-reg-status') || 'Idea',url:_wVal('w-reg-url'),notes:_wVal('w-reg-notes')});
  _saveWeddingField('registry'); renderWedding(); showToast('Registry idea added');
}

function _renderWeddingHoneymoon() {
  const h = weddingData.honeymoon;
  const ideas = h.ideas.map(function(x) {
    const href = _wSafeHref(x.url);
    return '<details class="w-card w-item"><summary><div class="w-item-main"><div class="w-item-title">' + escHtml(x.name) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(x.type || 'Idea') + '</span>' + (x.cost ? '<span class="w-chip">' + _wMoney(x.cost) + '</span>' : '') + '</div></div></summary><div class="w-item-body"><div class="w-form"><div class="w-field w-6"><label>Idea</label><input value="' + _wAttr(x.name) + '" onchange="_wUpdateHoneymoonIdea(\'' + x.id + '\',\'name\',this.value)"></div><div class="w-field w-3"><label>Type</label><input value="' + _wAttr(x.type) + '" onchange="_wUpdateHoneymoonIdea(\'' + x.id + '\',\'type\',this.value)"></div><div class="w-field w-3"><label>Cost</label><input type="number" min="0" value="' + _wAttr(x.cost) + '" onchange="_wUpdateHoneymoonIdea(\'' + x.id + '\',\'cost\',this.value,\'number\')"></div><div class="w-field w-6"><label>Link</label><input value="' + _wAttr(x.url) + '" onchange="_wUpdateHoneymoonIdea(\'' + x.id + '\',\'url\',this.value)"></div><div class="w-field w-6"><label>Notes</label><input value="' + _wAttr(x.notes) + '" onchange="_wUpdateHoneymoonIdea(\'' + x.id + '\',\'notes\',this.value)"></div><div class="w-field w-12" style="display:flex;gap:8px">' + (href ? '<a class="w-btn w-btn-small" href="' + href + '" target="_blank" rel="noopener">Open link ↗</a>' : '') + '<button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteHoneymoonIdea(\'' + x.id + '\')">Remove</button></div></div></div></details>';
  }).join('');
  return _wSectionHead('Honeymoon','Collect possibilities without turning them into decisions yet.') +
    '<div class="w-card" style="margin-bottom:14px"><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Destination or vibe</label><input value="' + _wAttr(h.destination) + '" placeholder="Japan, beach, road trip..." onchange="_wUpdateHoneymoon(\'destination\',this.value)"></div><div class="w-field w-3"><label>Possible dates</label><input value="' + _wAttr(h.dates) + '" placeholder="TBD" onchange="_wUpdateHoneymoon(\'dates\',this.value)"></div><div class="w-field w-3"><label>Budget target</label><input type="number" min="0" value="' + _wAttr(h.budget) + '" onchange="_wUpdateHoneymoon(\'budget\',this.value,\'number\')"></div><div class="w-field w-12"><label>Shared notes</label><textarea placeholder="What would make the trip feel special?" onchange="_wUpdateHoneymoon(\'notes\',this.value)">' + escHtml(h.notes || '') + '</textarea></div></div></div>' +
    '<details class="w-card w-add"><summary>Add a honeymoon idea</summary><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Idea</label><input id="w-honey-name" placeholder="Hotel, flight, activity, destination..."></div><div class="w-field w-3"><label>Type</label><input id="w-honey-type" placeholder="Hotel"></div><div class="w-field w-3"><label>Estimated cost</label><input id="w-honey-cost" type="number" min="0"></div><div class="w-field w-6"><label>Link</label><input id="w-honey-url" type="url" placeholder="https://"></div><div class="w-field w-6"><label>Notes</label><input id="w-honey-notes" placeholder="Optional"></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingHoneymoonIdea()">Add idea</button></div></div></details><div class="w-list">' + (ideas || _wEmpty('✈️','No honeymoon ideas yet','Dream first; compare later.')) + '</div>';
}
function _wUpdateHoneymoon(field,value,type) {
  weddingData.honeymoon[field] = type === 'number' ? _wNum(value) : value;
  _saveWeddingField('honeymoon');
}
function addWeddingHoneymoonIdea() {
  const name = _wVal('w-honey-name');
  if (!name) return showToast('Add an idea first');
  weddingData.honeymoon.ideas.push({id:_wUid('wh'),name:name,type:_wVal('w-honey-type') || 'Idea',cost:_wNum(_wVal('w-honey-cost')),url:_wVal('w-honey-url'),notes:_wVal('w-honey-notes')});
  _saveWeddingField('honeymoon'); renderWedding(); showToast('Honeymoon idea added');
}
function _wUpdateHoneymoonIdea(id,field,value,type) {
  const x = weddingData.honeymoon.ideas.find(function(i) { return i.id === id; });
  if (!x) return;
  x[field] = type === 'number' ? _wNum(value) : value;
  _saveWeddingField('honeymoon');
}
function _wDeleteHoneymoonIdea(id) {
  const x = weddingData.honeymoon.ideas.find(function(i) { return i.id === id; });
  if (!x) return;
  showConfirm('Remove “' + escHtml(x.name) + '”?', function() {
    weddingData.honeymoon.ideas = weddingData.honeymoon.ideas.filter(function(i) { return i.id !== id; });
    _saveWeddingField('honeymoon'); renderWedding();
  });
}

function _renderWeddingSettings() {
  const s = weddingData.settings;
  return _wSectionHead('Wedding settings','A few shared choices that shape the dashboard. Everything can stay undecided.') +
    '<div class="w-grid w-grid-2"><div class="w-card"><div class="w-card-title">Planning basics</div><div class="w-form"><div class="w-field w-12"><label>Wedding date</label><input type="date" value="' + _wAttr(s.date) + '" onchange="_wUpdateSetting(\'date\',this.value)"><div class="w-muted" style="margin-top:5px">Leave blank until you know. The dashboard will say “Date undecided.”</div></div><div class="w-field w-6"><label>Total budget target</label><input type="number" min="0" value="' + _wAttr(s.budgetTarget) + '" placeholder="$" onchange="_wUpdateSetting(\'budgetTarget\',this.value,\'number\')"></div><div class="w-field w-6"><label>Guest target</label><input type="number" min="0" value="' + _wAttr(s.guestTarget) + '" placeholder="Rough count" onchange="_wUpdateSetting(\'guestTarget\',this.value,\'number\')"></div></div></div>' +
    '<div class="w-card"><div class="w-card-title">Connected planning</div><label class="w-toggle"><input type="checkbox"' + (s.syncMain ? ' checked' : '') + ' onchange="_wUpdateSetting(\'syncMain\',this.checked,\'boolean\')"><span><strong>Show wedding tasks in To-Dos & Calendar</strong><span>Wedding checklist items appear in a dedicated To-Do section. Tasks with due dates also appear on the Calendar.</span></span></label><div class="w-note" style="margin:14px 0 0">Wedding expenses remain separate from the household Budget, as requested.</div></div>' +
    '<div class="w-card w-later"><div class="w-card-title">For later</div><div class="w-focus-title">Seating chart & table assignments</div><div class="w-muted">Reserved for a later planning phase. Your eventual RSVP platform may also provide a seating tool.</div></div>' +
    '<div class="w-card"><div class="w-card-title">What is intentionally elsewhere</div><div class="w-muted">Pinterest remains your inspiration board. Proposal and engagement planning are not included, and all wedding planning data is shared between Amanda and Aidan.</div></div></div>';
}
function _wUpdateSetting(field,value,type) {
  weddingData.settings[field] = type === 'number' ? _wNum(value) : type === 'boolean' ? !!value : value;
  _saveWeddingField('settings');
  renderWedding();
  if (field === 'syncMain') showToast(value ? 'Wedding tasks connected' : 'Wedding tasks disconnected');
}

function _wUpdateItem(collection,id,field,value,type) {
  const list = weddingData[collection];
  if (!Array.isArray(list)) return;
  const item = list.find(function(x) { return x.id === id; });
  if (!item) return;
  item[field] = type === 'number' ? _wNum(value) : type === 'boolean' ? !!value : value;
  _saveWeddingField(collection);
}
function _wDeleteItem(collection,id) {
  const list = weddingData[collection];
  if (!Array.isArray(list)) return;
  const item = list.find(function(x) { return x.id === id; });
  if (!item) return;
  const label = item.title || item.name || item.description || 'this item';
  showConfirm('Delete “' + escHtml(label) + '”?', function() {
    weddingData[collection] = list.filter(function(x) { return x.id !== id; });
    _saveWeddingField(collection);
    renderWedding();
    showToast('Removed');
  });
}
