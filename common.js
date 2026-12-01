function $(selector) {
  return document.querySelector(selector);
}
function $$(selector) {
  return [...document.querySelectorAll(selector)];
}

function load(key, fallback) {
  return JSON.parse(localStorage.getItem(key) || 'null') || fallback;
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

function esc(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, ch => map[ch]);
}

const CATS = ['Electronics', 'Books', 'Clothing', 'ID & Cards', 'Accessories', 'Bags', 'Other'];


const ADMIN = { id: 'admin', name: 'Administrator', sid: '-', email: 'admin123@g.batstate-u.edu.ph', pass: 'admin123', role: 'admin' };

function sampleItem(id, type, name, cat, desc, loc) {
  return { id, type, name, cat, desc, loc, date: today(), img: '', status: 'Open', verified: true, owner: 'seed', ownerName: 'Sample data' };
}
function sampleItems() {
  return [
    sampleItem('s1', 'lost', 'Blue Backpack', 'Bags', 'Navy backpack with a laptop sleeve.', 'Library'),
    sampleItem('s2', 'found', 'Scientific Calculator', 'Electronics', 'Casio calculator with initials "JM".', 'Room 204')
  ];
}

let users, items, claims, notifs, pointLog, certs, resets, certCfg;

function loadData() {
  users = load('users', [ADMIN]);
  items = load('items', sampleItems());
  claims = load('claims', []);
  notifs = load('notifs', []);
  pointLog = load('pointLog', []);
  certs = load('certs', []);
  resets = load('resets', []);
  certCfg = { school: 'Your School Name', signName: 'Administrator', signTitle: 'Authorized Administrator', signImg: '', ...load('certCfg', {}) };
}
loadData();

let me = null;       
let editId = null;   
let imgData = '';    
function save() {
  localStorage.setItem('users', JSON.stringify(users));
  localStorage.setItem('items', JSON.stringify(items));
  localStorage.setItem('claims', JSON.stringify(claims));
  localStorage.setItem('notifs', JSON.stringify(notifs));
  localStorage.setItem('pointLog', JSON.stringify(pointLog));
  localStorage.setItem('certs', JSON.stringify(certs));
  localStorage.setItem('certCfg', JSON.stringify(certCfg));
  localStorage.setItem('resets', JSON.stringify(resets));
}


function notify(to, message) {
  notifs.unshift({ id: uid(), to, msg: message, date: today(), read: false });
  save();
}


function fixAdminAccount() {
  const admin = users.find(u => u.role === 'admin');
  if (!admin) {
    users.push(ADMIN);
    save();
  } else if (admin.email === 'admin@school.edu') {
    admin.email = ADMIN.email;
    save();
  }
}
fixAdminAccount();

let toastTimer;
function toast(message, type = 'ok') {
  const box = $('#toast');
  box.textContent = message;
  box.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.className = 'toast', 3000);
}


const DATA_KEYS = ['users', 'items', 'claims', 'notifs', 'pointLog', 'certs', 'resets', 'certCfg'];

window.addEventListener('storage', e => {
  if (e.key && !DATA_KEYS.includes(e.key)) return;
  loadData();
  if (me) {
    me = users.find(u => u.id === me.id) || null;
    if (!me) return;
    updateBadge();
  }
  window.dispatchEvent(new Event('datachanged'));
});


function refreshView(list) {
  const view = $('.view:not(.hidden)');
  if (me && view && list.includes(view.id)) renderers[view.id]();
}


const renderers = {}; 


function startApp(navList) {
  $('#authView').classList.add('hidden');
  $('#appView').classList.remove('hidden');
  let buttons = '';
  navList.forEach(n => buttons += `<button data-view="${n[0]}" data-type="${n[1]}">${n[2]}</button>`);
  $('#nav').innerHTML = buttons;
  showView(navList[0][0]);
  updateBadge();
}

$('#nav').onclick = e => {
  const button = e.target.closest('button');
  if (!button) return;
  editId = null;
  showView(button.dataset.view, button.dataset.type);
};

function showView(view, type) {
  $$('.view').forEach(section => section.classList.toggle('hidden', section.id !== view));
  $$('#nav button').forEach(button => {
    const active = button.dataset.view === view && button.dataset.type === (type || '');
    button.classList.toggle('active', active);
  });
  $('#sidebar').classList.remove('open');
  $('#notifPanel').classList.add('hidden');
  renderers[view](type);
}

$('#menuBtn').onclick = () => $('#sidebar').classList.toggle('open');

function isMine(note) {
  return note.to === me.id || (me.role === 'admin' && note.to === 'admin');
}
function updateBadge() {
  const unread = notifs.filter(n => isMine(n) && !n.read).length;
  $('#badge').textContent = unread;
  $('#badge').classList.toggle('hidden', unread === 0);
}
$('#bell').onclick = () => {
  const list = notifs.filter(isMine);
  const panel = $('#notifPanel');
  let html = '';
  list.forEach(n => html += `<p>${esc(n.msg)} <small>(${n.date})</small></p>`);
  panel.innerHTML = html || '<p>No notifications yet.</p>';
  panel.classList.toggle('hidden');
  list.forEach(n => n.read = true);
  save();
  updateBadge();
};


function stat(label, value) {
  return `<div class="glass stat"><h3>${value}</h3><p>${label}</p></div>`;
}
const empty = '<p class="empty">Nothing here yet.</p>';

function viewItem(id) {
  const item = items.find(i => i.id === id);
  let html = '';
  if (item.img) html += `<img class="big" src="${item.img}" alt="">`;
  html += `<h2>${esc(item.name)}</h2><p>${esc(item.desc)}</p>`;
  html += `<p class="small">Category: ${item.cat}<br>${item.type === 'lost' ? 'Lost' : 'Found'} on ${item.date} at ${esc(item.loc)}<br>`;
  html += `Status: ${item.status} | Reported by ${esc(item.ownerName)}</p>`;
  if (me.role === 'user' && item.status === 'Open' && item.owner !== me.id) {
    html += `<button class="btn" data-act="claim" data-id="${item.id}">Claim this item</button>`;
  }
  $('#modalBody').innerHTML = html;
  $('#modal').showModal();
}


function fillCats(select, firstOption) {
  let html = firstOption ? `<option value="">${firstOption}</option>` : '';
  CATS.forEach(cat => html += `<option>${cat}</option>`);
  select.innerHTML = html;
}
function labels() {
  const found = $('#rType').value === 'found';
  $('#dateLabel').textContent = found ? 'Date found' : 'Date lost';
  $('#rLoc').placeholder = found ? 'Location found' : 'Location lost';
}
function readImage(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 400 / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function setUpReportForm() {
  fillCats($('#rCat'));
  $('#rType').onchange = labels;
  $('#rImg').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file.', 'err');
    imgData = await readImage(file);
    $('#preview').src = imgData;
    $('#preview').classList.remove('hidden');
  };
}


const PTS = { FOUND: 3, RETURNED: 7, MILESTONE: 100 };
const SECRET = 'foundu-credit-v1';
const GIVE_OLD_ITEMS_POINTS = true; 

function makeCheck(text) {
  let h = 0x811c9dc5;
  text = text + SECRET;
  for (let i = 0; i < text.length; i++) {
    h = h ^ text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16);
}
function rowText(row) {
  return [row.key, row.userId, row.itemId, row.action, row.points, row.date].join('|');
}
function validRows() {
  return pointLog.filter(row => row.sig === makeCheck(rowText(row)));
}
function userEntries(userId) {
  return validRows().filter(row => row.userId === userId);
}
function getPoints(userId) {
  let total = 0;
  userEntries(userId).forEach(row => total += row.points);
  return total;
}
function milestonesOf(userId) {
  return Math.floor(getPoints(userId) / PTS.MILESTONE);
}
function congrats() {
  return 'Congratulations! You have reached ' + PTS.MILESTONE + ' Credit Points. You are now eligible to request your Certificate of Recognition from the Admin Dashboard.';
}


function addPoints(user, item, action, points, desc) {
  const key = user.id + ':' + item.id + ':' + action;
  if (pointLog.some(row => row.key === key)) return 0;

  const before = milestonesOf(user.id);
  const row = { id: uid(), key, userId: user.id, itemId: item.id, itemName: item.name, action, points, desc, date: today() };
  row.sig = makeCheck(rowText(row));
  pointLog.push(row);

  notify(user.id, `You earned +${points} credit points: ${desc}.`);
  if (milestonesOf(user.id) > before) notify(user.id, congrats());
  save();
  return points;
}


function syncItemPoints(item) {
  if (!item || item.type !== 'found' || !item.verified) return 0;
  const finder = users.find(u => u.id === item.owner && u.role === 'user');
  if (!finder) return 0;

  let added = addPoints(finder, item, 'REPORT_FOUND', PTS.FOUND, `found item "${item.name}" verified`);
  const returned = claims.some(c => c.itemId === item.id && c.status === 'Approved' && c.userId !== finder.id);
  if (returned) {
    added += addPoints(finder, item, 'CLAIM_RETURNED', PTS.RETURNED, `"${item.name}" returned to its owner`);
  }
  return added;
}
function backfillPoints() {
  if (!GIVE_OLD_ITEMS_POINTS || localStorage.getItem('pointsBackfilled')) return;
  items.forEach(item => syncItemPoints(item));
  localStorage.setItem('pointsBackfilled', '1');
}


function pointsInfo(userId) {
  const total = getPoints(userId);
  const used = certs.filter(c => c.userId === userId).length;
  let cur = total - used * PTS.MILESTONE;
  if (cur < 0) cur = 0;
  if (cur > PTS.MILESTONE) cur = PTS.MILESTONE;
  return { total, cur, target: PTS.MILESTONE, pct: cur, left: PTS.MILESTONE - cur };
}
function progressBar(pct) {
  return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div>`;
}

function certRec(userId, k) {
  return certs.find(c => c.userId === userId && c.milestone === k);
}
function milestoneStatus(userId, k) {
  const rec = certRec(userId, k);
  return rec ? rec.status : 'Eligible';
}

function certOverview(userId) {
  const reached = milestonesOf(userId);
  if (reached === 0) return { status: 'Not Eligible', milestone: 0 };

  
  for (let k = 1; k <= reached; k++) {
    if (milestoneStatus(userId, k) === 'Eligible') return { status: 'Eligible', milestone: k };
  }
  for (let k = 1; k <= reached; k++) {
    const status = milestoneStatus(userId, k);
    if (status !== 'Claimed') return { status, milestone: k };
  }
  return { status: 'Claimed', milestone: reached };
}
function pillClass(text) {
  return text.replace(/\s/g, '');
}
function fmtDate(d) {
  if (!d) return '-';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
function actionButton(text, act, id, extraClass) {
  return `<button class="btn sm ${extraClass || ''}" data-act="${act}" data-id="${id}">${text}</button>`;
}
function certButton(userId, k) {
  const status = milestoneStatus(userId, k);
  if (status === 'Eligible') return actionButton('Request certificate', 'cert-request', k);
  if (status === 'Rejected') return actionButton('Request again', 'cert-request', k);
  return '';
}
function certDetail(rec) {
  if (!rec) return 'You can send a certificate request to the admin now.';
  if (rec.status === 'Pending') return `Request sent on ${fmtDate(rec.requestDate)}. Waiting for admin review.`;
  if (rec.status === 'Approved') return `Approved on ${fmtDate(rec.decidedDate)} (Ref. ${esc(rec.ref)}). The admin will release your printed certificate.`;
  if (rec.status === 'Rejected') {
    const why = rec.reason ? ': ' + esc(rec.reason) : '.';
    return `Rejected on ${fmtDate(rec.decidedDate)}${why} You can send a new request.`;
  }
  return `Released on ${fmtDate(rec.releasedDate)} (Ref. ${esc(rec.ref)}).`;
}
function congratsBanner(milestone, big) {
  const cls = big ? 'glass pad pts-banner' : 'pts-banner inline';
  return `<div class="${cls}"><span>${esc(congrats())}</span>${actionButton('Request certificate', 'cert-request', milestone)}</div>`;
}
function makeTable(headings, rows) {
  let html = '<table><tr>';
  headings.forEach(h => html += `<th>${h}</th>`);
  html += '</tr>';
  rows.forEach(row => {
    html += '<tr>';
    row.forEach(cell => html += `<td>${cell}</td>`);
    html += '</tr>';
  });
  return html + '</table>';
}



backfillPoints();