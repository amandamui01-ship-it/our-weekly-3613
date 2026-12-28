// ─── OUR WEDDING: CONNECTED PLANNING ─────────────────────────────────────────
// This layer adds the decision board, safer per-section persistence, linked vendor workflows,
// date-relative deadlines, neutral guest transfer, and privacy guardrails.

const WEDDING_DOC_MAP = {
  settings:'weddingSettings',
  tasks:'weddingTasks',
  budgetItems:'weddingBudget',
  guests:'weddingGuests',
  vendors:'weddingVendors',
  timeline:'weddingTimeline',
  registry:'weddingRegistry',
  honeymoon:'weddingHoneymoon',
  decisions:'weddingDecisions'
};
const WEDDING_LIST_FIELDS = new Set(['tasks','budgetItems','guests','vendors','timeline','registry','decisions']);
const WEDDING_DECISION_TEMPLATE_VERSION = 1;
const WEDDING_SEED_DECISIONS = [
  {id:'wd-music',title:'Music experience',category:'Experience',status:'Decided',choice:'Make excellent music a must-have',priority:'Must-have',owner:'Both',rationale:'Good music is one of our biggest priorities. The next decision is DJ, band, or another format.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-bar',title:'Bar service',category:'Food & Drink',status:'Decided',choice:'Open bar',priority:'Must-have',owner:'Both',rationale:'We want guests to enjoy an open bar.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-budget',title:'Overall budget',category:'Budget',status:'Leaning',choice:'About $17,000',priority:'Must-have',owner:'Both',rationale:'Treat $17K as the working target until venue and catering quotes make it more concrete.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-date-season',title:'Wedding date or season',category:'Timing',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Choose a target season or a few possible dates before venue availability narrows the options.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-guest-count',title:'Target guest count',category:'Guests',status:'Deciding',choice:'',priority:'Must-have',owner:'Both',rationale:'A working headcount will shape the venue, catering, and overall budget.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-kids',title:'Adults-only or include children',category:'Guests',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Decide the general policy early so it can be applied consistently across families.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-plus-ones',title:'Plus-one policy',category:'Guests',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Choose who receives a plus-one before the guest list and invitations are finalized.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-location',title:'Wedding location',category:'Venue',status:'Deciding',choice:'',priority:'Must-have',owner:'Both',rationale:'Decide whether to stay local, choose a nearby destination, or consider a destination wedding.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-venue-priorities',title:'Venue style and priorities',category:'Venue',status:'Deciding',choice:'',priority:'Must-have',owner:'Both',rationale:'Clarify indoor versus outdoor, ceremony on-site, accessibility, capacity, and overall atmosphere.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-ceremony',title:'Ceremony style',category:'Ceremony',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Discuss religious, secular, traditional, personalized, and length preferences.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-officiant',title:'Who will officiate',category:'Ceremony',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Choose a professional, faith leader, friend, or family member and confirm local requirements.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-music-format',title:'DJ, band, or another music format',category:'Music',status:'Deciding',choice:'',priority:'Must-have',owner:'Both',rationale:'Compare the energy, flexibility, space needs, and cost of each option.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-food-style',title:'Dinner service style',category:'Food & Drink',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Choose plated, buffet, family-style, stations, or another format that fits the guest experience and budget.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-bar-package',title:'Open-bar package details',category:'Food & Drink',status:'Deciding',choice:'',priority:'Must-have',owner:'Both',rationale:'Decide full bar versus beer and wine, signature drinks, service hours, and any last-call plan.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-photo-coverage',title:'Photography coverage',category:'Vendors',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Decide the coverage hours, second photographer, engagement session, and album priorities.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-video',title:'Videography',category:'Vendors',status:'Deciding',choice:'',priority:'Flexible',owner:'Both',rationale:'Decide whether a wedding film or ceremony recording is worth room in the budget.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-wedding-party',title:'Wedding party size and roles',category:'People',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Choose whether to have a wedding party, who to include, and which additional roles matter.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-formality',title:'Dress code and formality',category:'Style',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Align the venue, attire, invitations, and guest expectations around one level of formality.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-coordinator',title:'Planner or day-of coordinator',category:'Logistics',status:'Deciding',choice:'',priority:'Important',owner:'Both',rationale:'Decide how much professional planning support you want and what the venue already provides.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-transport',title:'Guest transportation',category:'Logistics',status:'Deciding',choice:'',priority:'Flexible',owner:'Both',rationale:'Determine whether shuttles, parking coordination, or rideshare guidance will be needed.',relatedVendorId:'',relatedBudgetId:'',suggested:true},
  {id:'wd-hotel',title:'Hotel room block',category:'Logistics',status:'Deciding',choice:'',priority:'Flexible',owner:'Both',rationale:'Estimate out-of-town attendance and decide whether a courtesy room block would help.',relatedVendorId:'',relatedBudgetId:'',suggested:true}
];
const WEDDING_RELATIVE_DATES = {
  'Research and shortlist venues':14,
  'Tour favorite venues':13,
  'Choose and book the venue':12,
  'Research photographer options':11,
  'Research catering options':10,
  'Research music or entertainment':10,
  'Choose wedding party':10,
  'Create a wedding website':8,
  'Choose save-the-dates and invitations':8,
  'Start the registry':7,
  'Research attire':9,
  'Research florist and decor':9,
  'Make a day-of timeline':1
};

const _wBaseBlankState = _weddingBlankState;
const _wBaseNormalize = _weddingNormalize;
const _wBaseRenderOverview = _renderWeddingOverview;
const _wBaseRenderGuests = _renderWeddingGuests;
const _wBaseRenderSettings = _renderWeddingSettings;

_weddingBlankState = function() {
  const d = _wBaseBlankState();
  d.settings.budgetTarget = 17000;
  d.decisions = WEDDING_SEED_DECISIONS.map(function(x) { return Object.assign({}, x); });
  d.tasks = _wEnhanceRelativeTasks(d.tasks);
  return d;
};
function _wBudgetTarget(value) {
  if (value === undefined || value === null) return 17000;
  const n = Number(value);
  return Number.isFinite(n) ? n : 17000;
}
_weddingNormalize = function(raw) {
  const d = _wBaseNormalize(raw);
  d.settings.budgetTarget = _wBudgetTarget(d.settings.budgetTarget);
  d.decisions = Array.isArray(raw && raw.decisions) ? raw.decisions : WEDDING_SEED_DECISIONS.map(function(x) { return Object.assign({}, x); });
  d.tasks = _wEnhanceRelativeTasks(d.tasks);
  return d;
};
weddingData = _weddingNormalize(weddingData);

function _wEnhanceRelativeTasks(tasks) {
  return (tasks || []).map(function(t) {
    if (t.monthsBefore != null || WEDDING_RELATIVE_DATES[t.title] == null) return t;
    return Object.assign({}, t, {monthsBefore:WEDDING_RELATIVE_DATES[t.title]});
  });
}
function _wDocPayload(field, value) {
  return WEDDING_LIST_FIELDS.has(field) ? {items:value} : {value:value};
}
function _wLegacyField(field, legacy) {
  const blank = _weddingBlankState();
  let value = legacy && legacy[field] !== undefined ? legacy[field] : blank[field];
  if (field === 'settings') value = Object.assign({}, blank.settings, value || {}, {budgetTarget:_wBudgetTarget(value && value.budgetTarget)});
  if (field === 'tasks') value = _wEnhanceRelativeTasks(Array.isArray(value) ? value : blank.tasks);
  if (field === 'decisions' && (!Array.isArray(value) || !value.length)) value = blank.decisions;
  return value;
}
function _wApplyIncoming(field, value) {
  weddingData[field] = value;
  if (field === 'tasks' || field === 'settings') _syncWeddingTasksToMain();
  if (isActive('wedding') && !_hasTypingFocus('#page-wedding')) renderWedding();
}

let _weddingMigrationRetry = null;
initWeddingFirestore = function() {
  if (_weddingFirestoreInited) return;
  _weddingFirestoreInited = true;
  const pending = new Set();
  const legacyRef = db.collection('state').doc('wedding');
  const readLegacy = function() { return legacyRef.get().then(function(s) { return s.exists ? s.data() : {}; }); };
  const finishMigration = function(field, legacy) {
    if (!pending.has(field)) return;
    pending.delete(field);
    const value = _wLegacyField(field, legacy);
    weddingData[field] = value;
    db.collection('state').doc(WEDDING_DOC_MAP[field]).set(_wDocPayload(field, value)).catch(_onSaveErr);
    _wApplyIncoming(field, value);
  };
  const clearRetry = function() {
    if (!_weddingMigrationRetry) return;
    window.removeEventListener('online', _weddingMigrationRetry);
    _weddingMigrationRetry = null;
  };
  const armRetry = function() {
    if (_weddingMigrationRetry) return;
    _weddingMigrationRetry = function() {
      readLegacy().then(function(legacy) {
        Array.from(pending).forEach(function(field) { finishMigration(field, legacy); });
        clearRetry();
        showToast('Wedding data migration finished');
      }).catch(function() {
        showToast('Wedding data migration is waiting for a connection');
      });
    };
    window.addEventListener('online', _weddingMigrationRetry);
  };
  const legacyPromise = readLegacy().catch(function() {
    showToast('Wedding data migration will finish when you are back online');
    armRetry();
    return null;
  });
  Object.keys(WEDDING_DOC_MAP).forEach(function(field) {
    const docName = WEDDING_DOC_MAP[field];
    _listen(docName, function(snap) {
      if (snap.exists) {
        const data = snap.data() || {};
        let value = WEDDING_LIST_FIELDS.has(field) ? (data.items || []) : (data.value || _weddingBlankState()[field]);
        if (field === 'decisions' && _wNum(data.templateVersion) < WEDDING_DECISION_TEMPLATE_VERSION) {
          const ids = new Set(value.map(function(d) { return d.id; }));
          const missing = WEDDING_SEED_DECISIONS.filter(function(d) { return !ids.has(d.id); }).map(function(d) { return Object.assign({}, d); });
          if (missing.length) value = value.concat(missing);
          const patch = {templateVersion:WEDDING_DECISION_TEMPLATE_VERSION};
          if (missing.length) patch.items = firebase.firestore.FieldValue.arrayUnion.apply(firebase.firestore.FieldValue, missing);
          db.collection('state').doc(docName).update(patch).catch(_onSaveErr);
        }
        if (field === 'tasks') value = _wEnhanceRelativeTasks(value);
        if (field === 'settings') value = Object.assign({}, _weddingBlankState().settings, value, {budgetTarget:_wBudgetTarget(value.budgetTarget)});
        _wApplyIncoming(field, value);
        return;
      }
      pending.add(field);
      legacyPromise.then(function(legacy) {
        if (legacy === null) return;
        finishMigration(field, legacy);
      });
    });
  });
};

_saveWeddingField = function(field) {
  const docName = WEDDING_DOC_MAP[field];
  if (!docName) return;
  db.collection('state').doc(docName).set(_wDocPayload(field, weddingData[field])).catch(_onSaveErr);
  if (field === 'tasks' || field === 'settings') _syncWeddingTasksToMain();
};
function _wAtomicAdd(field, item) {
  const list = weddingData[field];
  list.push(item);
  const docName = WEDDING_DOC_MAP[field];
  _updateOrCreate(docName, {items:firebase.firestore.FieldValue.arrayUnion(item)}, function() { return {items:list}; });
}
function _wSaveValueFields(docName, localValue, fields) {
  const values = {};
  fields.forEach(function(field) { values[field] = localValue[field]; });
  return _txUpdateDoc(docName, function(data) {
    const next = Object.assign({}, data.value || {});
    fields.forEach(function(field) {
      if (values[field] === undefined) delete next[field];
      else next[field] = values[field];
    });
    return {value:next};
  }, function() { return {value:localValue}; });
}

renderWedding = function() {
  const content = document.getElementById('wedding-content');
  if (!content) return;
  const dateLine = document.getElementById('wedding-date-line');
  const date = weddingData.settings.date;
  if (_isDateStr(date)) {
    const days = _daysBetween(new Date(_todayLocal() + 'T00:00:00'), new Date(date + 'T00:00:00'));
    dateLine.textContent = _wNiceDate(date) + (days >= 0 ? ' · ' + days.toLocaleString() + ' days to go' : '');
  } else dateLine.textContent = 'Date undecided — dreaming comes first';
  document.querySelectorAll('#wedding-tabs button').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.wtab === _weddingTab);
  });
  const renderers = {
    overview:_renderWeddingOverview,decisions:_renderWeddingDecisions,checklist:_renderWeddingChecklist,
    budget:_renderWeddingBudget,guests:_renderWeddingGuests,vendors:_renderWeddingVendors,
    timeline:_renderWeddingTimeline,registry:_renderWeddingRegistry,honeymoon:_renderWeddingHoneymoon,
    settings:_renderWeddingSettings
  };
  content.innerHTML = (renderers[_weddingTab] || _renderWeddingOverview)();
};

_renderWeddingOverview = function() {
  const base = _wBaseRenderOverview();
  const decided = weddingData.decisions.filter(function(d) { return d.status === 'Decided'; });
  const open = weddingData.decisions.filter(function(d) { return d.status !== 'Decided'; });
  const priority = weddingData.decisions.filter(function(d) { return d.priority === 'Must-have'; }).slice(0, 4);
  return base +
    '<div class="w-card w-decision-pulse" style="margin-top:14px"><div class="w-card-title">Decision pulse</div>' +
    '<div style="display:flex;justify-content:space-between;gap:12px;align-items:start;flex-wrap:wrap"><div><div class="w-focus-title">' + decided.length + ' decided · ' + open.length + ' still open</div><div class="w-item-meta">' +
    priority.map(function(d) { return '<span class="w-chip w-chip-rose">' + escHtml(d.choice || d.title) + '</span>'; }).join('') +
    '</div></div><button class="w-btn w-btn-primary" onclick="showWeddingTab(\'decisions\')">Open decision board</button></div></div>';
};

function _renderWeddingDecisions() {
  const order = {Deciding:0,Leaning:1,Decided:2,Parked:3};
  const items = weddingData.decisions.slice().sort(function(a,b) { return (order[a.status] || 0) - (order[b.status] || 0); }).map(function(d) {
    const vendor = weddingData.vendors.find(function(v) { return v.id === d.relatedVendorId; });
    const budget = weddingData.budgetItems.find(function(b) { return b.id === d.relatedBudgetId; });
    const statusClass = d.status === 'Decided' ? ' w-chip-sage' : d.status === 'Leaning' ? ' w-chip-warn' : '';
    return '<details class="w-card w-item"><summary><div class="w-decision-mark">' + (d.status === 'Decided' ? '✓' : '?') + '</div><div class="w-item-main"><div class="w-item-title">' + escHtml(d.title) + '</div><div class="w-item-meta"><span class="w-chip' + statusClass + '">' + escHtml(d.status) + '</span><span class="w-chip w-chip-rose">' + escHtml(d.priority) + '</span>' + (d.suggested ? '<span class="w-chip">Suggested</span>' : '') + (d.choice ? '<span class="w-chip">' + escHtml(d.choice) + '</span>' : '') + '</div></div></summary>' +
      '<div class="w-item-body"><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Decision</label><input value="' + _wAttr(d.title) + '" onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'title\',this.value)"></div><div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'status\',this.value);renderWedding()">' + _taskOptions(['Deciding','Leaning','Decided','Parked'],d.status) + '</select></div><div class="w-field w-3"><label>Importance</label><select onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'priority\',this.value)">' + _taskOptions(['Must-have','Important','Flexible'],d.priority) + '</select></div>' +
      '<div class="w-field w-6 w-mobile-full"><label>Current choice / direction</label><input value="' + _wAttr(d.choice) + '" placeholder="What are we leaning toward?" onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'choice\',this.value)"></div><div class="w-field w-3"><label>Owner</label><select onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'owner\',this.value)">' + _taskOptions(['Both','Amanda','Aidan'],d.owner) + '</select></div><div class="w-field w-3"><label>Category</label><input value="' + _wAttr(d.category) + '" onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'category\',this.value)"></div>' +
      '<div class="w-field w-12"><label>Why / tradeoffs</label><textarea onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'rationale\',this.value)">' + escHtml(d.rationale || '') + '</textarea></div>' +
      '<div class="w-field w-6"><label>Related vendor</label><select onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'relatedVendorId\',this.value)"><option value="">None</option>' + weddingData.vendors.map(function(v) { return '<option value="' + _wAttr(v.id) + '"' + (v.id === d.relatedVendorId ? ' selected' : '') + '>' + escHtml(v.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="w-field w-6"><label>Related budget item</label><select onchange="_wUpdateItem(\'decisions\',\'' + d.id + '\',\'relatedBudgetId\',this.value)"><option value="">None</option>' + weddingData.budgetItems.map(function(b) { return '<option value="' + _wAttr(b.id) + '"' + (b.id === d.relatedBudgetId ? ' selected' : '') + '>' + escHtml(b.description) + '</option>'; }).join('') + '</select></div>' +
      '<div class="w-field w-12">' + (vendor ? '<span class="w-chip">Vendor: ' + escHtml(vendor.name) + '</span> ' : '') + (budget ? '<span class="w-chip">Budget: ' + escHtml(budget.description) + '</span> ' : '') + '<button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'decisions\',\'' + d.id + '\')">Delete decision</button></div></div></div></details>';
  }).join('');
  return _wSectionHead('Decision board','Work through the choices that shape the day. Every suggested decision is editable or removable.') +
    '<div class="w-note"><strong>Your current north stars:</strong> excellent music, an open bar, and a working budget around $17,000. We added a one-time starter set of decisions covering guests, venue, ceremony, food, vendors, style, and logistics.</div>' +
    '<details class="w-card w-add"><summary>Add an important decision</summary><div class="w-form"><div class="w-field w-6 w-mobile-full"><label>Decision</label><input id="w-dec-title" placeholder="DJ or band?"></div><div class="w-field w-3"><label>Category</label><input id="w-dec-cat" placeholder="Music"></div><div class="w-field w-3"><label>Status</label><select id="w-dec-status"><option>Deciding</option><option>Leaning</option><option>Decided</option><option>Parked</option></select></div><div class="w-field w-6 w-mobile-full"><label>Current choice / direction</label><input id="w-dec-choice" placeholder="What are we considering?"></div><div class="w-field w-3"><label>Importance</label><select id="w-dec-priority"><option>Must-have</option><option>Important</option><option>Flexible</option></select></div><div class="w-field w-3"><label>Owner</label><select id="w-dec-owner"><option>Both</option><option>Amanda</option><option>Aidan</option></select></div><div class="w-field w-12"><label>Why / tradeoffs</label><input id="w-dec-why" placeholder="What makes this important?"></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingDecision()">Add decision</button></div></div></details><div class="w-list">' + (items || _wEmpty('💭','No decisions yet','Add the choices that will shape the day.')) + '</div>';
}
function addWeddingDecision() {
  const title = _wVal('w-dec-title');
  if (!title) return showToast('Add a decision first');
  const item = {id:_wUid('wd'),title:title,category:_wVal('w-dec-cat') || 'Planning',status:_wSelect('w-dec-status') || 'Deciding',choice:_wVal('w-dec-choice'),priority:_wSelect('w-dec-priority') || 'Important',owner:_wSelect('w-dec-owner') || 'Both',rationale:_wVal('w-dec-why'),relatedVendorId:'',relatedBudgetId:''};
  _wAtomicAdd('decisions', item); renderWedding(); showToast('Decision added');
}

function _wSelectOptions(items, current, labelFn) {
  return items.map(function(x) { return '<option value="' + _wAttr(x.id) + '"' + (x.id === current ? ' selected' : '') + '>' + escHtml(labelFn(x)) + '</option>'; }).join('');
}
_renderWeddingVendors = function() {
  const sorted = weddingData.vendors.slice().sort(function(a,b) { return Number(!!b.favorite) - Number(!!a.favorite) || _wNum(b.score) - _wNum(a.score); });
  const items = sorted.map(function(v) {
    const links = [['Proposal',v.proposalUrl],['Contract',v.contractUrl],['Email thread',v.threadUrl]].filter(function(x) { return _wSafeHref(x[1]); });
    const linked = weddingData.budgetItems.find(function(b) { return b.vendorId === v.id || b.id === v.budgetItemId; });
    return '<details class="w-card w-item"><summary>' + (v.favorite ? '<span class="w-favorite">♥</span>' : '') + '<div class="w-item-main"><div class="w-item-title">' + escHtml(v.name) + '</div><div class="w-item-meta"><span class="w-chip w-chip-rose">' + escHtml(v.type) + '</span><span class="w-chip' + (v.status === 'Booked' ? ' w-chip-sage' : '') + '">' + escHtml(v.status) + '</span><span class="w-chip">' + _wMoney(v.quote) + '</span>' + (v.score ? '<span class="w-score">' + '★'.repeat(Math.max(0,Math.min(5,_wNum(v.score)))) + '</span>' : '') + (linked ? '<span class="w-chip w-chip-sage">Budget linked</span>' : '') + '</div></div></summary><div class="w-item-body"><div class="w-form">' +
      '<div class="w-field w-3"><label>Type</label><select onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'type\',this.value)">' + _taskOptions(['Venue','Photographer','Catering','Music','Florist','Planner','Officiant','Hair & Makeup','Rentals','Cake','Bar','Other'],v.type) + '</select></div><div class="w-field w-6 w-mobile-full"><label>Name</label><input value="' + _wAttr(v.name) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'name\',this.value)"></div><div class="w-field w-3"><label>Status</label><select onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'status\',this.value);renderWedding()">' + _taskOptions(['Researching','Contacted','Touring','Quoted','Booked','Passed'],v.status) + '</select></div>' +
      '<div class="w-field w-3"><label>Quote</label><input type="number" min="0" value="' + _wAttr(v.quote) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'quote\',this.value,\'number\')"></div><div class="w-field w-3"><label>Deposit</label><input type="number" min="0" value="' + _wAttr(v.deposit) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'deposit\',this.value,\'number\')"></div><div class="w-field w-3"><label>Deposit due</label><input type="date" value="' + _wAttr(v.depositDue) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'depositDue\',this.value)"></div><div class="w-field w-3"><label>Score (1–5)</label><input type="number" min="0" max="5" value="' + _wAttr(v.score) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'score\',this.value,\'number\')"></div>' +
      '<div class="w-field w-6"><label>Contact</label><input value="' + _wAttr(v.contact) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'contact\',this.value)"></div><div class="w-field w-6"><label>Website</label><input value="' + _wAttr(v.url) + '" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'url\',this.value)"></div>' +
      '<div class="w-field w-4"><label>Proposal link</label><input value="' + _wAttr(v.proposalUrl) + '" placeholder="Google Drive or web link" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'proposalUrl\',this.value)"></div><div class="w-field w-4"><label>Contract link</label><input value="' + _wAttr(v.contractUrl) + '" placeholder="Google Drive or web link" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'contractUrl\',this.value)"></div><div class="w-field w-4"><label>Email thread link</label><input value="' + _wAttr(v.threadUrl) + '" placeholder="Link to the conversation" onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'threadUrl\',this.value)"></div>' +
      '<div class="w-field w-12"><label>Comparison notes</label><textarea onchange="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'notes\',this.value)">' + escHtml(v.notes || '') + '</textarea></div>' +
      '<div class="w-field w-12" style="display:flex;gap:8px;flex-wrap:wrap"><button class="w-btn w-btn-small" onclick="_wUpdateItem(\'vendors\',\'' + v.id + '\',\'favorite\',' + (!v.favorite) + ',\'boolean\');renderWedding()">' + (v.favorite ? 'Remove favorite' : '♥ Favorite') + '</button><button class="w-btn w-btn-small" onclick="_wCreateVendorWorkflow(\'' + v.id + '\',true)">↗ Link tasks & payments</button>' + links.map(function(x) { return '<a class="w-btn w-btn-small" href="' + _wSafeHref(x[1]) + '" target="_blank" rel="noopener">' + x[0] + ' ↗</a>'; }).join('') + '<button class="w-btn w-btn-danger w-btn-small" onclick="_wDeleteItem(\'vendors\',\'' + v.id + '\')">Remove option</button></div></div></div></details>';
  }).join('');
  return _wSectionHead('Venues & vendors','Compare options, keep proposals and contracts close, then create linked tasks and payments when you book.') +
    '<details class="w-card w-add"><summary>Add a venue or vendor</summary><div class="w-form"><div class="w-field w-3"><label>Type</label><select id="w-vendor-type"><option>Venue</option><option>Music</option><option>Bar</option><option>Photographer</option><option>Catering</option><option>Florist</option><option>Planner</option><option>Officiant</option><option>Hair & Makeup</option><option>Rentals</option><option>Cake</option><option>Other</option></select></div><div class="w-field w-6 w-mobile-full"><label>Name</label><input id="w-vendor-name" placeholder="Option name"></div><div class="w-field w-3"><label>Status</label><select id="w-vendor-status"><option>Researching</option><option>Contacted</option><option>Touring</option><option>Quoted</option><option>Booked</option></select></div><div class="w-field w-3"><label>Quote</label><input id="w-vendor-quote" type="number" min="0" placeholder="$"></div><div class="w-field w-3"><label>Score (1–5)</label><input id="w-vendor-score" type="number" min="0" max="5"></div><div class="w-field w-6"><label>Contact</label><input id="w-vendor-contact" placeholder="Email or phone"></div><div class="w-field w-6"><label>Website</label><input id="w-vendor-url" type="url" placeholder="https://"></div><div class="w-field w-6 w-mobile-full"><label>Comparison notes</label><input id="w-vendor-notes" placeholder="Pros, cons, capacity, vibe..."></div><div class="w-field w-12"><button class="w-btn w-btn-primary" onclick="addWeddingVendor()">Add option</button></div></div></details><div class="w-list">' + (items || _wEmpty('🏛️','No options saved yet','Start with venues, music, and bar options as you research.')) + '</div>';
};

function _wWorkflowId(prefix, vendorId, kind) {
  return prefix + '-' + vendorId + (kind ? '-' + kind : '');
}
function _wUpsertWorkflowItem(field, item, match, fields) {
  const list = weddingData[field];
  const localIndex = list.findIndex(match);
  if (localIndex < 0) list.push(item);
  else {
    fields.forEach(function(name) { list[localIndex][name] = item[name]; });
    item = list[localIndex];
  }
  const snapshot = JSON.parse(JSON.stringify(item));
  return _txUpdateItems(WEDDING_DOC_MAP[field], function(items) {
    const index = items.findIndex(match);
    if (index < 0) items.push(snapshot);
    else {
      const merged = Object.assign({}, items[index]);
      fields.forEach(function(name) { merged[name] = snapshot[name]; });
      items[index] = merged;
    }
    return items;
  }, function() { return list; });
}
function _wCreateVendorWorkflow(id, announce, changedField) {
  const v = weddingData.vendors.find(function(x) { return x.id === id; });
  if (!v) return;
  const full = !changedField || changedField === 'status';
  let budget = weddingData.budgetItems.find(function(x) { return x.vendorId === id; });
  const budgetIsNew = !budget;
  if (!budget) {
    budget = {id:_wWorkflowId('wbv',id),vendorId:id,description:v.name + ' — ' + v.type,category:v.type,estimated:_wNum(v.quote),actual:0,due:v.depositDue || '',payer:'Unassigned',notes:v.deposit ? 'Deposit: ' + _wMoney(v.deposit) : '',paid:false};
  }
  const budgetFields = budgetIsNew || full ? ['description','category','estimated','due','notes'] :
    changedField === 'name' ? ['description'] : changedField === 'type' ? ['description','category'] :
    changedField === 'quote' ? ['estimated'] : changedField === 'depositDue' ? ['due'] :
    changedField === 'deposit' ? ['notes'] : [];
  const budgetNext = Object.assign({}, budget, {
    description:v.name + ' — ' + v.type,
    category:v.type,
    estimated:_wNum(v.quote),
    due:v.depositDue || '',
    notes:v.deposit ? 'Deposit: ' + _wMoney(v.deposit) : ''
  });
  if (budgetFields.length) _wUpsertWorkflowItem('budgetItems', budgetNext, function(x) { return x.vendorId === id; }, budgetFields);
  v.budgetItemId = budget.id;
  const needed = [
    {kind:'contract',title:'Review and sign contract with ' + v.name,due:'',notes:v.contractUrl || ''},
    {kind:'deposit',title:'Pay deposit to ' + v.name,due:v.depositDue || '',notes:v.deposit ? _wMoney(v.deposit) : ''}
  ];
  needed.forEach(function(n) {
    const match = function(t) { return t.vendorId === id && t.vendorTaskKind === n.kind; };
    const existing = weddingData.tasks.find(match);
    const item = Object.assign({id:_wWorkflowId('wtv',id,n.kind),vendorId:id,vendorTaskKind:n.kind,category:'Vendors',assignee:'Both',priority:'high',done:false,suggested:false}, existing || {}, {title:n.title,due:n.due,notes:n.notes});
    const fields = !existing || full ? ['title','due','notes'] :
      changedField === 'name' ? ['title'] :
      changedField === 'depositDue' && n.kind === 'deposit' ? ['due'] :
      changedField === 'deposit' && n.kind === 'deposit' ? ['notes'] :
      changedField === 'contractUrl' && n.kind === 'contract' ? ['notes'] : [];
    if (fields.length) _wUpsertWorkflowItem('tasks', item, match, fields);
  });
  const timelineMatch = function(x) { return x.vendorId === id; };
  const timelineExisting = weddingData.timeline.find(timelineMatch);
  const timeline = Object.assign({id:_wWorkflowId('wmv',id),vendorId:id,stage:'Vendor booking',notes:'Contract, deposit, and final details',done:false}, timelineExisting || {}, {title:'Finalize ' + v.name,date:v.depositDue || ''});
  const timelineFields = !timelineExisting || full ? ['title','date'] : changedField === 'name' ? ['title'] : changedField === 'depositDue' ? ['date'] : [];
  if (timelineFields.length) _wUpsertWorkflowItem('timeline', timeline, timelineMatch, timelineFields);
  _saveItemFields(WEDDING_DOC_MAP.vendors, weddingData.vendors, v.id, ['budgetItemId']);
  _syncWeddingTasksToMain();
  renderWedding();
  if (announce) showToast('Vendor linked to budget, tasks, and timeline');
}

addWeddingVendor = function() {
  const name = _wVal('w-vendor-name');
  if (!name) return showToast('Add a name first');
  const item = {id:_wUid('wv'),type:_wSelect('w-vendor-type') || 'Venue',name:name,status:_wSelect('w-vendor-status') || 'Researching',quote:_wNum(_wVal('w-vendor-quote')),deposit:0,depositDue:'',score:_wNum(_wVal('w-vendor-score')),contact:_wVal('w-vendor-contact'),url:_wVal('w-vendor-url'),proposalUrl:'',contractUrl:'',threadUrl:'',notes:_wVal('w-vendor-notes'),favorite:false};
  _wAtomicAdd('vendors', item);
  if (item.status === 'Booked') _wCreateVendorWorkflow(item.id, false);
  renderWedding(); showToast('Option added');
};

_renderWeddingGuests = function() {
  return _wBaseRenderGuests() +
    '<div class="w-card w-transfer"><div class="w-card-title">Portable guest data</div><div class="w-focus-title">Stay platform-neutral</div><div class="w-muted">Download a clean CSV anytime, or import a spreadsheet from another tool. Common columns such as name, household, party size, RSVP/status, and notes are mapped automatically.</div><div class="w-quick-actions"><button class="w-btn w-btn-primary" onclick="exportWeddingGuests()">Download neutral CSV</button><label class="w-btn" for="w-guest-import">Import CSV</label><input id="w-guest-import" type="file" accept=".csv,text/csv" style="display:none" onchange="importWeddingGuests(this.files[0])"></div><div class="w-privacy-note">🔒 Privacy guardrail: this planner intentionally does not ask for addresses, phone numbers, dietary details, or email addresses. Keep those in your eventual RSVP platform until Firestore rules are independently verified.</div></div>';
};
function _wCsvCell(value) {
  const s = String(value == null ? '' : value);
  return '"' + s.replace(/"/g,'""') + '"';
}
function exportWeddingGuests() {
  const rows = [['Name','Household','Party Size','Status','Notes']].concat(weddingData.guests.map(function(g) {
    return [g.name,g.household,g.partySize,g.status,g.notes];
  }));
  const csv = rows.map(function(r) { return r.map(_wCsvCell).join(','); }).join('\r\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'our-wedding-guests-' + _todayLocal() + '.csv'; a.click();
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
}
function _wParseCsv(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); if (row.some(function(x) { return x.trim(); })) rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  row.push(cell); if (row.some(function(x) { return x.trim(); })) rows.push(row);
  return rows;
}
function _wGuestCsvColumns(heads) {
  const normalized = heads.map(function(x) { return String(x || '').replace(/^\uFEFF/, '').trim().toLowerCase(); });
  const exact = function(names) { return normalized.findIndex(function(h) { return names.includes(h); }); };
  return {
    name:exact(['name','full name','guest','guest name','guest full name']),
    first:exact(['first name','firstname','given name']),
    last:exact(['last name','lastname','surname','family name']),
    household:exact(['household','household name','group','group name','side']),
    size:exact(['party size','party count','number in party','guest count','number of guests','count']),
    status:exact(['status','rsvp','rsvp status','invitation status']),
    notes:exact(['notes','note','guest notes'])
  };
}
function importWeddingGuests(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function() {
    const rows = _wParseCsv(String(reader.result || ''));
    if (rows.length < 2) return showToast('No guest rows found');
    const cols = _wGuestCsvColumns(rows[0]);
    let added = 0;
    rows.slice(1).forEach(function(r) {
      const name = (cols.name >= 0 ? r[cols.name] : ((r[cols.first] || '') + ' ' + (r[cols.last] || ''))).trim();
      if (!name) return;
      const item = {id:_wUid('wg'),name:name,household:cols.household >= 0 ? (r[cols.household] || '') : '',partySize:Math.max(1,_wNum(cols.size >= 0 ? r[cols.size] : 1)),status:cols.status >= 0 ? (r[cols.status] || 'Considering') : 'Considering',notes:cols.notes >= 0 ? (r[cols.notes] || '') : ''};
      if (!weddingData.guests.some(function(g) { return g.name.toLowerCase() === item.name.toLowerCase() && String(g.household || '').toLowerCase() === item.household.toLowerCase(); })) {
        _wAtomicAdd('guests', item); added++;
      }
    });
    renderWedding(); showToast('Imported ' + added + ' guest entr' + (added === 1 ? 'y' : 'ies'));
  };
  reader.readAsText(file);
}

_renderWeddingSettings = function() {
  return _wBaseRenderSettings() +
    '<div class="w-grid w-grid-2" style="margin-top:14px"><div class="w-card"><div class="w-card-title">Automatic planning dates</div><div class="w-focus-title">Deadlines that follow the wedding date</div><div class="w-muted">When you choose or change a date, suggested tasks without custom deadlines are scheduled relative to it. Any date you edit manually stays yours.</div>' + (weddingData.settings.date ? '<div class="w-quick-actions"><button class="w-btn" onclick="_wApplyRelativeDates(\'' + _wAttr(weddingData.settings.date) + '\',true)">Refresh suggested deadlines</button></div>' : '') + '</div><div class="w-card"><div class="w-card-title">Privacy check</div><div class="w-focus-title">Detailed guest data stays external</div><div class="w-muted">The repository does not include deployable Firestore security rules, so this app keeps guest tracking to names, household, count, status, and notes. Before adding contact or dietary data, verify the project rules in Firebase Console.</div></div></div>';
};
function _wApplyRelativeDates(date, announce) {
  if (!_isDateStr(date)) return;
  let changed = 0;
  weddingData.tasks.forEach(function(t) {
    if (t.monthsBefore == null) return;
    if (t.due && !t.autoDue) return;
    const due = _isoAddMonths(date, -Math.abs(_wNum(t.monthsBefore)));
    if (due === t.due) return;
    t.due = due; t.autoDue = true; changed++;
    _saveItemFields(WEDDING_DOC_MAP.tasks, weddingData.tasks, t.id, ['due','autoDue']);
  });
  _syncWeddingTasksToMain();
  if (announce) { renderWedding(); showToast(changed ? 'Suggested deadlines refreshed' : 'Suggested deadlines already current'); }
}
_wUpdateSetting = function(field,value,type) {
  weddingData.settings[field] = type === 'number' ? _wNum(value) : type === 'boolean' ? !!value : value;
  _wSaveValueFields(WEDDING_DOC_MAP.settings, weddingData.settings, [field]);
  if (field === 'syncMain') _syncWeddingTasksToMain();
  if (field === 'date' && value) _wApplyRelativeDates(value, false);
  renderWedding();
  if (field === 'syncMain') showToast(value ? 'Wedding tasks connected' : 'Wedding tasks disconnected');
};

addWeddingTask = function() {
  const title = _wVal('w-task-title');
  if (!title) return showToast('Add a task name first');
  const item = {id:_wUid('wt'),title:title,category:_wVal('w-task-category') || 'Planning',assignee:_wSelect('w-task-assignee') || 'Both',due:_wSelect('w-task-due'),priority:_wSelect('w-task-priority') || 'normal',notes:_wVal('w-task-notes'),done:false,suggested:false};
  _wAtomicAdd('tasks', item); _weddingTaskFilter = 'open'; _syncWeddingTasksToMain(); renderWedding(); showToast('Wedding task added');
};
toggleWeddingTask = function(id) {
  const t = weddingData.tasks.find(function(x) { return x.id === id; });
  if (!t) return;
  t.done = !t.done;
  _saveItemFields(WEDDING_DOC_MAP.tasks, weddingData.tasks, id, ['done']);
  _syncWeddingTasksToMain(); renderWedding();
  if (t.done) showToast('One step closer 💕');
};
addWeddingBudgetItem = function() {
  const description = _wVal('w-budget-desc');
  if (!description) return showToast('Add a description first');
  _wAtomicAdd('budgetItems', {id:_wUid('wb'),description:description,category:_wVal('w-budget-cat') || 'Misc',estimated:_wNum(_wVal('w-budget-est')),actual:_wNum(_wVal('w-budget-actual')),due:_wSelect('w-budget-due'),payer:_wSelect('w-budget-payer') || 'Unassigned',notes:_wVal('w-budget-notes'),paid:false});
  renderWedding(); showToast('Budget item added');
};
addWeddingGuest = function() {
  const name = _wVal('w-guest-name');
  if (!name) return showToast('Add a name first');
  _wAtomicAdd('guests', {id:_wUid('wg'),name:name,household:_wVal('w-guest-house'),partySize:Math.max(1,_wNum(_wVal('w-guest-size'))),status:_wSelect('w-guest-status') || 'Considering',notes:_wVal('w-guest-notes')});
  renderWedding(); showToast('Guest added');
};
addWeddingTimeline = function() {
  const title = _wVal('w-time-title');
  if (!title) return showToast('Add a milestone first');
  _wAtomicAdd('timeline', {id:_wUid('wm'),title:title,stage:_wVal('w-time-stage') || 'Planning',date:_wSelect('w-time-date'),notes:_wVal('w-time-notes'),done:false});
  renderWedding(); showToast('Milestone added');
};
addWeddingRegistry = function() {
  const name = _wVal('w-reg-name');
  if (!name) return showToast('Add an item or registry name first');
  _wAtomicAdd('registry', {id:_wUid('wr'),name:name,store:_wVal('w-reg-store'),status:_wSelect('w-reg-status') || 'Idea',url:_wVal('w-reg-url'),notes:_wVal('w-reg-notes')});
  renderWedding(); showToast('Registry idea added');
};

_wUpdateItem = function(collection,id,field,value,type) {
  const list = weddingData[collection];
  if (!Array.isArray(list)) return;
  const item = list.find(function(x) { return x.id === id; });
  if (!item) return;
  item[field] = type === 'number' ? _wNum(value) : type === 'boolean' ? !!value : value;
  if (collection === 'tasks' && field === 'due') item.autoDue = false;
  const fields = collection === 'tasks' && field === 'due' ? [field,'autoDue'] : [field];
  _saveItemFields(WEDDING_DOC_MAP[collection], list, id, fields);
  if (collection === 'tasks') _syncWeddingTasksToMain();
  if (collection === 'vendors' && (item.status === 'Booked' || item.budgetItemId)) {
    const linkedFields = ['status','name','type','quote','deposit','depositDue','contractUrl'];
    if (linkedFields.includes(field)) _wCreateVendorWorkflow(id, field === 'status' && value === 'Booked', field);
  }
};
_wDeleteItem = function(collection,id) {
  const list = weddingData[collection];
  if (!Array.isArray(list)) return;
  const item = list.find(function(x) { return x.id === id; });
  if (!item) return;
  const label = item.title || item.name || item.description || 'this item';
  showConfirm('Delete “' + escHtml(label) + '”?', function() {
    weddingData[collection] = list.filter(function(x) { return x.id !== id; });
    db.collection('state').doc(WEDDING_DOC_MAP[collection]).update({items:firebase.firestore.FieldValue.arrayRemove(item)}).catch(_onSaveErr);
    if (collection === 'tasks') _syncWeddingTasksToMain();
    renderWedding(); showToast('Removed');
  });
};
