
let claimItem = ''; 

const userNav = [
  ['v-dashboard', '', 'Dashboard'],let claimItem = ''; 

const userNav = [
  ['v-dashboard', '', 'Dashboard'],
  ['v-report', 'lost', 'Report lost'],
  ['v-report', 'found', 'Report found'],
  ['v-browse', '', 'Browse items'],
  ['v-claims', '', 'Claim requests'],
  ['v-points', '', 'Credit points'],
  ['v-profile', '', 'My profile']
];

renderers['v-dashboard'] = renderDash;
renderers['v-report'] = openReport;
renderers['v-browse'] = renderBrowse;
renderers['v-claims'] = renderClaims;
renderers['v-points'] = renderPoints;
renderers['v-profile'] = renderProfile;


function showForm(id) {
  const slider = id === 'loginForm' || id === 'registerForm';
  $('#authSlider').classList.toggle('hidden', !slider);
  $('#adminBtn').classList.toggle('hidden', !slider);
  $('#authSingle').classList.toggle('hidden', slider);
  $('#authSlider').classList.toggle('right-active', id === 'registerForm');
  if (!slider) {
    $$('#authSingle .form').forEach(form => form.classList.toggle('hidden', form.id !== id));
  }
}

$$('[data-form]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showForm(el.dataset.form);
  });
});

$('#adminLoginForm').onsubmit = e => {
  e.preventDefault();
  const email = $('#adminEmail').value.trim().toLowerCase();
  const pass = $('#adminPass').value;
  const admin = users.find(u => u.role === 'admin' && u.email.toLowerCase() === email && u.pass === pass);
  if (!admin) return toast('Wrong admin email or password.', 'err');
  sessionStorage.setItem('adminSession', admin.id);
  location.href = 'admin.html';
};

function doLogin(email, pass) {
  const user = users.find(u => u.email === email.trim().toLowerCase() && u.pass === pass && u.role === 'user');
  if (!user) return toast('Wrong email or password.', 'err');

  const storage = $('#remember').checked ? localStorage : sessionStorage;
  storage.setItem('session', user.id);
  me = user;
  startApp(userNav);
}
$('#loginForm').onsubmit = e => {
  e.preventDefault();
  doLogin($('#loginEmail').value, $('#loginPass').value);
};

$('#registerForm').onsubmit = e => {
  e.preventDefault();
  const name = $('#regName').value.trim();
  const srCode = $('#regSid').value.trim();
  const email = $('#regEmail').value.trim().toLowerCase();
  const pass = $('#regPass').value;

  if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email address.', 'err');
  if (pass.length < 6) return toast('Password needs at least 6 characters.', 'err');
  if (pass !== $('#regConfirm').value) return toast('Passwords do not match.', 'err');
  if (users.some(u => u.email === email)) return toast('This email is already registered.', 'err');

  users.push({ id: uid(), name, sid: srCode, email, pass, role: 'user' });
  notify('admin', 'New user registered: ' + name);
  e.target.reset();
  showForm('loginForm');
  toast('Account created. You can log in now.');
};

$('#logout').onclick = () => {
  localStorage.removeItem('session');
  sessionStorage.removeItem('session');
  me = null;
  $('#appView').classList.add('hidden');
  $('#authView').classList.remove('hidden');
};

$('#globalSearch').onkeydown = e => {
  if (e.key !== 'Enter') return;
  showView('v-browse');
  $('#bSearch').value = e.target.value;
  renderBrowse();
};


function itemCard(item) {
  let html = '<article class="glass card">';
  html += item.img ? `<img src="${item.img}" alt="${esc(item.name)}">` : '<div class="noimg">No photo</div>';
  html += '<div class="card-body">';
  html += `<span class="pill ${item.type}">${item.type}</span><span class="pill">${item.status}</span>`;
  if (item.verified) html += '<span class="pill ok">Verified</span>';
  html += `<h3>${esc(item.name)}</h3><p>${esc(item.desc).slice(0, 70)}</p>`;
  html += `<small>${esc(item.loc)} · ${item.date}</small>`;
  html += `<button class="btn sm" data-act="view" data-id="${item.id}">View details</button>`;
  return html + '</div></article>';
}

function renderDash() {
  $('#welcome').textContent = 'Welcome back, ' + me.name.split(' ')[0];

  const lostCount = items.filter(i => i.type === 'lost').length;
  const foundCount = items.filter(i => i.type === 'found').length;
  const myReports = items.filter(i => i.owner === me.id).length;
  const myClaims = claims.filter(c => c.userId === me.id).length;
  $('#stats').innerHTML = stat('Total lost items', lostCount) +
    stat('Total found items', foundCount) +
    stat('My reports', myReports) +
    stat('My claims', myClaims) +
    stat('Credit points', getPoints(me.id));

  
  if (!$('#dashPoints')) $('#stats').insertAdjacentHTML('afterend', '<div id="dashPoints"></div>');
  $('#dashPoints').innerHTML = pointsMini();

  $('#recent').innerHTML = items.slice(0, 4).map(itemCard).join('') || empty;
}


setUpReportForm();
fillCats($('#bCat'), 'All categories');

function openReport(type) {
  if (!editId) {
    $('#reportForm').reset();
    imgData = '';
    $('#preview').classList.add('hidden');
    $('#rType').value = type || 'lost';
  }
  $('#reportTitle').textContent = editId ? 'Edit report' : `Report ${type === 'found' ? 'found' : 'lost'} item`;
  labels();
}

$('#reportForm').onsubmit = e => {
  e.preventDefault();
  if ($('#rDate').value > today()) return toast('The date cannot be in the future.', 'err');

  const data = {
    type: $('#rType').value,
    name: $('#rName').value.trim(),
    cat: $('#rCat').value,
    desc: $('#rDesc').value.trim(),
    date: $('#rDate').value,
    loc: $('#rLoc').value.trim()
  };

  if (editId) {
    const item = items.find(i => i.id === editId);
    const fields = ['type', 'name', 'cat', 'desc', 'date', 'loc'];
    const changed = item.verified && (imgData !== '' || fields.some(f => item[f] !== data[f]));
    Object.assign(item, data);
    if (imgData) item.img = imgData;
    if (changed) {
      item.verified = false;
      notify('admin', `"${item.name}" was edited and needs to be verified again.`);
    }
    toast(changed ? 'Report updated. An admin must verify it again.' : 'Report updated.');
  } else {
    items.unshift({ id: uid(), ...data, img: imgData, status: 'Open', verified: false, owner: me.id, ownerName: me.name });
    const verb = data.type === 'found' ? 'found' : 'missing';
    notify('admin', `${me.name} reported a ${data.type} item: "${data.name}" ${verb} at ${data.loc} on ${fmtDate(data.date)}.`);
    toast(data.type === 'found' ? 'Report submitted. You earn 3 credit points once an admin verifies it.' : 'Report submitted. Thank you!');
  }
  save();
  editId = null;
  showView('v-browse');
};

function editItem(id) {
  const item = items.find(i => i.id === id);
  editId = id;
  showView('v-report');
  $('#rType').value = item.type;
  $('#rName').value = item.name;
  $('#rCat').value = item.cat;
  $('#rDesc').value = item.desc;
  $('#rDate').value = item.date;
  $('#rLoc').value = item.loc;
  imgData = '';
  $('#preview').src = item.img;
  $('#preview').classList.toggle('hidden', !item.img);
  labels();
}

function deleteItem(id) {
  if (!confirm('Delete this report? This cannot be undone.')) return;
  items = items.filter(i => i.id !== id);
  claims = claims.filter(c => c.itemId !== id);
  save();
  toast('Report deleted.');
  showView('v-profile');
}


function renderBrowse() {
  const search = $('#bSearch').value.toLowerCase();
  const category = $('#bCat').value;
  const type = $('#bType').value;
  const status = $('#bStatus').value;

  const list = items.filter(item => {
    const text = (item.name + item.desc + item.loc).toLowerCase();
    if (search && !text.includes(search)) return false;
    if (category && item.cat !== category) return false;
    if (type && item.type !== type) return false;
    if (status && item.status !== status) return false;
    return true;
  });
  $('#browseGrid').innerHTML = list.map(itemCard).join('') || '<p class="empty">No items match your search.</p>';
}
['#bSearch', '#bCat', '#bType', '#bStatus'].forEach(id => $(id).oninput = renderBrowse);


function renderClaims() {
  let options = '<option value="">Select the item you are claiming</option>';
  items.filter(i => i.status === 'Open' && i.owner !== me.id).forEach(item => {
    options += `<option value="${item.id}">${esc(item.name)} (${item.type})</option>`;
  });
  $('#cItem').innerHTML = options;
  $('#cItem').value = claimItem;
  claimItem = '';

  const myClaims = claims.filter(c => c.userId === me.id);
  if (myClaims.length === 0) {
    $('#claimList').innerHTML = empty;
    return;
  }
  const rows = myClaims.map(c => [esc(c.itemName), c.date, `<span class="pill ${c.status}">${c.status}</span>`]);
  $('#claimList').innerHTML = makeTable(['Item', 'Date', 'Status'], rows);
}

$('#claimForm').onsubmit = e => {
  e.preventDefault();
  const item = items.find(i => i.id === $('#cItem').value);
  if (!item) return toast('Please select an item.', 'err');

  const alreadyPending = claims.some(c => c.itemId === item.id && c.userId === me.id && c.status === 'Pending');
  if (alreadyPending) return toast('You already have a pending claim for this item.', 'err');

  claims.unshift({
    id: uid(), itemId: item.id, itemName: item.name, userId: me.id, userName: me.name,
    proof: $('#cProof').value.trim(), info: $('#cInfo').value.trim(), status: 'Pending', date: today()
  });
  notify('admin', `${me.name} requested a claim for "${item.name}"`);
  e.target.reset();
  toast('Claim request sent. Wait for admin review.');
  renderClaims();
};


function renderProfile() {
  $('#pName').value = me.name;
  $('#pSid').value = me.sid;
  $('#pEmail').value = me.email;

  const myItems = items.filter(i => i.owner === me.id);
  if (myItems.length === 0) {
    $('#myReports').innerHTML = empty;
    return;
  }
  const rows = myItems.map(item => [esc(item.name), item.type, item.status, myReportButtons(item.id)]);
  $('#myReports').innerHTML = makeTable(['Item', 'Type', 'Status', 'Actions'], rows);
}
function myReportButtons(id) {
  return actionButton('Edit', 'edit', id) + actionButton('Delete', 'del', id, 'danger');
}

$('#profileForm').onsubmit = e => {
  e.preventDefault();
  me.name = $('#pName').value.trim();
  me.sid = $('#pSid').value.trim();
  save();
  toast('Profile saved.');
};

$('#passForm').onsubmit = e => {
  e.preventDefault();
  if ($('#oldPass').value !== me.pass) return toast('Current password is incorrect.', 'err');
  if ($('#newPass').value.length < 6) return toast('New password needs at least 6 characters.', 'err');
  me.pass = $('#newPass').value;
  save();
  e.target.reset();
  toast('Password updated.');
};


function pointsMini() {
  const info = pointsInfo(me.id);
  const cert = certOverview(me.id);
  let html = `<div class="glass pad pts-mini">`;
  html += `<div class="pts-row"><b>Credit points: ${info.cur} / ${info.target}</b>`;
  html += `<button class="btn sm" data-act="go-points">View details</button></div>`;
  html += progressBar(info.pct);
  html += `<small class="muted">${info.left} points remaining · Total earned: ${info.total} · Certificate: ${cert.status}</small>`;
  if (cert.status === 'Eligible') html += congratsBanner(cert.milestone, false);
  return html + '</div>';
}


function renderPoints() {
  const info = pointsInfo(me.id);
  const cert = certOverview(me.id);
  const reached = milestonesOf(me.id);
  const rec = cert.milestone ? certRec(me.id, cert.milestone) : null;
  let html = '';

  if (cert.status === 'Eligible') html += congratsBanner(cert.milestone, true);

  
  html += '<div class="two"><div class="glass pad"><h3 style="margin-top:0">Your points</h3>';
  html += `<p class="pts-big">Current Points: <b>${info.cur}</b> / ${info.target}</p>`;
  html += progressBar(info.pct);
  html += `<p>Progress: <b>${info.pct}%</b></p>`;
  html += `<p>Points Remaining: <b>${info.left}</b></p>`;
  html += `<p class="small left">Total points earned: <b>${info.total}</b>. The bar starts again from 0 each time you request a certificate.</p>`;
  html += `<p class="small left">Report a found item: <b>+${PTS.FOUND}</b> once an admin verifies it. When its owner's claim is approved: <b>+${PTS.RETURNED}</b> more. That is ${PTS.FOUND + PTS.RETURNED} points per returned item.</p></div>`;

  
  html += '<div class="glass pad"><h3 style="margin-top:0">Certificate of Recognition</h3>';
  html += `<p>Eligibility: <b>${reached ? 'Eligible' : 'Not eligible yet'}</b></p>`;
  html += `<p>Request status: <span class="pill ${pillClass(cert.status)}">${cert.status}</span></p>`;
  if (reached) {
    html += `<p class="small left">${certDetail(rec)}</p>`;
    html += certButton(me.id, cert.milestone);
  } else {
    html += `<p class="small left">Reach ${PTS.MILESTONE} credit points to request a certificate. You need ${info.left} more.</p>`;
  }
  html += '</div></div>';

  
  if (reached > 1) {
    const rows = [];
    for (let k = 1; k <= reached; k++) {
      const status = milestoneStatus(me.id, k);
      rows.push(['Certificate #' + k, `<span class="pill ${pillClass(status)}">${status}</span>`, certDetail(certRec(me.id, k)), certButton(me.id, k)]);
    }
    html += '<h3>Certificate milestones</h3><div class="glass table-wrap">' + makeTable(['Milestone', 'Status', 'Details', ''], rows) + '</div>';
  }

  
  html += '<h3>Credit point history</h3><div class="glass table-wrap">';
  const history = userEntries(me.id).reverse();
  if (history.length === 0) {
    html += '<p class="empty">No points yet. Report a found item to start earning.</p>';
  } else {
    const rows = history.map(row => [row.date, esc(row.desc), `<span class="plus">+${row.points}</span>`]);
    rows.push(['', '<b>Total</b>', `<b>${info.total}</b>`]);
    html += makeTable(['Date', 'Activity', 'Points'], rows);
  }
  html += '</div>';

  $('#ptsBody').innerHTML = html;
}

function requestCert(k) {
  if (!me || me.role !== 'user') return;
  if (!Number.isInteger(k) || k < 1 || k > milestonesOf(me.id)) {
    return toast('You have not reached this milestone yet.', 'err');
  }
  const rec = certRec(me.id, k);
  if (rec && rec.status !== 'Rejected') {
    return toast('A certificate request for this milestone already exists.', 'err');
  }

  const points = getPoints(me.id);
  if (rec) {
    rec.status = 'Pending';
    rec.requestDate = today();
    rec.points = points;
    rec.decidedDate = '';
    rec.reason = '';
  } else {
    certs.push({ id: uid(), userId: me.id, milestone: k, points, requestDate: today(), status: 'Pending',
      ref: '', name: '', sid: '', decidedDate: '', decidedBy: '', releasedDate: '', reason: '' });
  }

  const label = k > 1 ? ' #' + k : '';
  notify('admin', `${me.name} requested a Certificate of Recognition (100-point milestone${label}).`);
  save();
  toast('Certificate request sent to the admin.');
  if ($('#v-points').classList.contains('hidden')) showView('v-points');
  else renderPoints();
}



document.addEventListener('click', e => {
  const button = e.target.closest('[data-act]');
  if (!button) return;
  const act = button.dataset.act;
  const id = button.dataset.id;

  if (act === 'view') viewItem(id);
  if (act === 'claim') {
    $('#modal').close();
    claimItem = id;
    showView('v-claims');
  }
  if (act === 'edit') editItem(id);
  if (act === 'del') deleteItem(id);
  if (act === 'go-points') showView('v-points');
  if (act === 'cert-request') requestCert(Number(id));
});

window.addEventListener('datachanged', () => refreshView(['v-dashboard', 'v-browse', 'v-claims', 'v-points']));


const sessionId = localStorage.getItem('session') || sessionStorage.getItem('session');
me = users.find(u => u.id === sessionId && u.role === 'user') || null;
if (me) startApp(userNav);
  ['v-report', 'lost', 'Report lost'],
  ['v-report', 'found', 'Report found'],
  ['v-browse', '', 'Browse items'],
  ['v-claims', '', 'Claim requests'],
  ['v-points', '', 'Credit points'],
  ['v-profile', '', 'My profile']
];

renderers['v-dashboard'] = renderDash;
renderers['v-report'] = openReport;
renderers['v-browse'] = renderBrowse;
renderers['v-claims'] = renderClaims;
renderers['v-points'] = renderPoints;
renderers['v-profile'] = renderProfile;


function showForm(id) {
  $$('.form').forEach(form => {
    if (form.closest('.auth-card')) form.classList.toggle('hidden', form.id !== id);
  });
  $$('.auth-tab').forEach(tab => {
    const on = tab.dataset.form === id;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

$$('[data-form]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showForm(el.dataset.form);
  });
  if (el.classList.contains('auth-tab')) {
    el.addEventListener('mouseenter', () => showForm(el.dataset.form));
  }
});

$('#adminLoginForm').onsubmit = e => {
  e.preventDefault();
  const email = $('#adminEmail').value.trim().toLowerCase();
  const pass = $('#adminPass').value;
  const admin = users.find(u => u.role === 'admin' && u.email.toLowerCase() === email && u.pass === pass);
  if (!admin) return toast('Wrong admin email or password.', 'err');
  sessionStorage.setItem('adminSession', admin.id);
  location.href = 'admin.html';
};

function doLogin(email, pass) {
  const user = users.find(u => u.email === email.trim().toLowerCase() && u.pass === pass && u.role === 'user');
  if (!user) return toast('Wrong email or password.', 'err');

  const storage = $('#remember').checked ? localStorage : sessionStorage;
  storage.setItem('session', user.id);
  me = user;
  startApp(userNav);
}
$('#loginForm').onsubmit = e => {
  e.preventDefault();
  doLogin($('#loginEmail').value, $('#loginPass').value);
};

$('#registerForm').onsubmit = e => {
  e.preventDefault();
  const name = $('#regName').value.trim();
  const srCode = $('#regSid').value.trim();
  const email = $('#regEmail').value.trim().toLowerCase();
  const pass = $('#regPass').value;

  if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Enter a valid email address.', 'err');
  if (pass.length < 6) return toast('Password needs at least 6 characters.', 'err');
  if (pass !== $('#regConfirm').value) return toast('Passwords do not match.', 'err');
  if (users.some(u => u.email === email)) return toast('This email is already registered.', 'err');

  users.push({ id: uid(), name, sid: srCode, email, pass, role: 'user' });
  notify('admin', 'New user registered: ' + name);
  e.target.reset();
  showForm('loginForm');
  toast('Account created. You can log in now.');
};

$('#logout').onclick = () => {
  localStorage.removeItem('session');
  sessionStorage.removeItem('session');
  me = null;
  $('#appView').classList.add('hidden');
  $('#authView').classList.remove('hidden');
};

$('#globalSearch').onkeydown = e => {
  if (e.key !== 'Enter') return;
  showView('v-browse');
  $('#bSearch').value = e.target.value;
  renderBrowse();
};


function itemCard(item) {
  let html = '<article class="glass card">';
  html += item.img ? `<img src="${item.img}" alt="${esc(item.name)}">` : '<div class="noimg">No photo</div>';
  html += '<div class="card-body">';
  html += `<span class="pill ${item.type}">${item.type}</span><span class="pill">${item.status}</span>`;
  if (item.verified) html += '<span class="pill ok">Verified</span>';
  html += `<h3>${esc(item.name)}</h3><p>${esc(item.desc).slice(0, 70)}</p>`;
  html += `<small>${esc(item.loc)} · ${item.date}</small>`;
  html += `<button class="btn sm" data-act="view" data-id="${item.id}">View details</button>`;
  return html + '</div></article>';
}

function renderDash() {
  $('#welcome').textContent = 'Welcome back, ' + me.name.split(' ')[0];

  const lostCount = items.filter(i => i.type === 'lost').length;
  const foundCount = items.filter(i => i.type === 'found').length;
  const myReports = items.filter(i => i.owner === me.id).length;
  const myClaims = claims.filter(c => c.userId === me.id).length;
  $('#stats').innerHTML = stat('Total lost items', lostCount) +
    stat('Total found items', foundCount) +
    stat('My reports', myReports) +
    stat('My claims', myClaims) +
    stat('Credit points', getPoints(me.id));

  
  if (!$('#dashPoints')) $('#stats').insertAdjacentHTML('afterend', '<div id="dashPoints"></div>');
  $('#dashPoints').innerHTML = pointsMini();

  $('#recent').innerHTML = items.slice(0, 4).map(itemCard).join('') || empty;
}


setUpReportForm();
fillCats($('#bCat'), 'All categories');

function openReport(type) {
  if (!editId) {
    $('#reportForm').reset();
    imgData = '';
    $('#preview').classList.add('hidden');
    $('#rType').value = type || 'lost';
  }
  $('#reportTitle').textContent = editId ? 'Edit report' : `Report ${type === 'found' ? 'found' : 'lost'} item`;
  labels();
}

$('#reportForm').onsubmit = e => {
  e.preventDefault();
  if ($('#rDate').value > today()) return toast('The date cannot be in the future.', 'err');

  const data = {
    type: $('#rType').value,
    name: $('#rName').value.trim(),
    cat: $('#rCat').value,
    desc: $('#rDesc').value.trim(),
    date: $('#rDate').value,
    loc: $('#rLoc').value.trim()
  };

  if (editId) {
    const item = items.find(i => i.id === editId);
    const fields = ['type', 'name', 'cat', 'desc', 'date', 'loc'];
    const changed = item.verified && (imgData !== '' || fields.some(f => item[f] !== data[f]));
    Object.assign(item, data);
    if (imgData) item.img = imgData;
    if (changed) {
      item.verified = false;
      notify('admin', `"${item.name}" was edited and needs to be verified again.`);
    }
    toast(changed ? 'Report updated. An admin must verify it again.' : 'Report updated.');
  } else {
    items.unshift({ id: uid(), ...data, img: imgData, status: 'Open', verified: false, owner: me.id, ownerName: me.name });
    const verb = data.type === 'found' ? 'found' : 'missing';
    notify('admin', `${me.name} reported a ${data.type} item: "${data.name}" ${verb} at ${data.loc} on ${fmtDate(data.date)}.`);
    toast(data.type === 'found' ? 'Report submitted. You earn 3 credit points once an admin verifies it.' : 'Report submitted. Thank you!');
  }
  save();
  editId = null;
  showView('v-browse');
};

function editItem(id) {
  const item = items.find(i => i.id === id);
  editId = id;
  showView('v-report');
  $('#rType').value = item.type;
  $('#rName').value = item.name;
  $('#rCat').value = item.cat;
  $('#rDesc').value = item.desc;
  $('#rDate').value = item.date;
  $('#rLoc').value = item.loc;
  imgData = '';
  $('#preview').src = item.img;
  $('#preview').classList.toggle('hidden', !item.img);
  labels();
}

function deleteItem(id) {
  if (!confirm('Delete this report? This cannot be undone.')) return;
  items = items.filter(i => i.id !== id);
  claims = claims.filter(c => c.itemId !== id);
  save();
  toast('Report deleted.');
  showView('v-profile');
}


function renderBrowse() {
  const search = $('#bSearch').value.toLowerCase();
  const category = $('#bCat').value;
  const type = $('#bType').value;
  const status = $('#bStatus').value;

  const list = items.filter(item => {
    const text = (item.name + item.desc + item.loc).toLowerCase();
    if (search && !text.includes(search)) return false;
    if (category && item.cat !== category) return false;
    if (type && item.type !== type) return false;
    if (status && item.status !== status) return false;
    return true;
  });
  $('#browseGrid').innerHTML = list.map(itemCard).join('') || '<p class="empty">No items match your search.</p>';
}
['#bSearch', '#bCat', '#bType', '#bStatus'].forEach(id => $(id).oninput = renderBrowse);


function renderClaims() {
  let options = '<option value="">Select the item you are claiming</option>';
  items.filter(i => i.status === 'Open' && i.owner !== me.id).forEach(item => {
    options += `<option value="${item.id}">${esc(item.name)} (${item.type})</option>`;
  });
  $('#cItem').innerHTML = options;
  $('#cItem').value = claimItem;
  claimItem = '';

  const myClaims = claims.filter(c => c.userId === me.id);
  if (myClaims.length === 0) {
    $('#claimList').innerHTML = empty;
    return;
  }
  const rows = myClaims.map(c => [esc(c.itemName), c.date, `<span class="pill ${c.status}">${c.status}</span>`]);
  $('#claimList').innerHTML = makeTable(['Item', 'Date', 'Status'], rows);
}

$('#claimForm').onsubmit = e => {
  e.preventDefault();
  const item = items.find(i => i.id === $('#cItem').value);
  if (!item) return toast('Please select an item.', 'err');

  const alreadyPending = claims.some(c => c.itemId === item.id && c.userId === me.id && c.status === 'Pending');
  if (alreadyPending) return toast('You already have a pending claim for this item.', 'err');

  claims.unshift({
    id: uid(), itemId: item.id, itemName: item.name, userId: me.id, userName: me.name,
    proof: $('#cProof').value.trim(), info: $('#cInfo').value.trim(), status: 'Pending', date: today()
  });
  notify('admin', `${me.name} requested a claim for "${item.name}"`);
  e.target.reset();
  toast('Claim request sent. Wait for admin review.');
  renderClaims();
};


function renderProfile() {
  $('#pName').value = me.name;
  $('#pSid').value = me.sid;
  $('#pEmail').value = me.email;

  const myItems = items.filter(i => i.owner === me.id);
  if (myItems.length === 0) {
    $('#myReports').innerHTML = empty;
    return;
  }
  const rows = myItems.map(item => [esc(item.name), item.type, item.status, myReportButtons(item.id)]);
  $('#myReports').innerHTML = makeTable(['Item', 'Type', 'Status', 'Actions'], rows);
}
function myReportButtons(id) {
  return actionButton('Edit', 'edit', id) + actionButton('Delete', 'del', id, 'danger');
}

$('#profileForm').onsubmit = e => {
  e.preventDefault();
  me.name = $('#pName').value.trim();
  me.sid = $('#pSid').value.trim();
  save();
  toast('Profile saved.');
};

$('#passForm').onsubmit = e => {
  e.preventDefault();
  if ($('#oldPass').value !== me.pass) return toast('Current password is incorrect.', 'err');
  if ($('#newPass').value.length < 6) return toast('New password needs at least 6 characters.', 'err');
  me.pass = $('#newPass').value;
  save();
  e.target.reset();
  toast('Password updated.');
};


function pointsMini() {
  const info = pointsInfo(me.id);
  const cert = certOverview(me.id);
  let html = `<div class="glass pad pts-mini">`;
  html += `<div class="pts-row"><b>Credit points: ${info.cur} / ${info.target}</b>`;
  html += `<button class="btn sm" data-act="go-points">View details</button></div>`;
  html += progressBar(info.pct);
  html += `<small class="muted">${info.left} points remaining · Total earned: ${info.total} · Certificate: ${cert.status}</small>`;
  if (cert.status === 'Eligible') html += congratsBanner(cert.milestone, false);
  return html + '</div>';
}


function renderPoints() {
  const info = pointsInfo(me.id);
  const cert = certOverview(me.id);
  const reached = milestonesOf(me.id);
  const rec = cert.milestone ? certRec(me.id, cert.milestone) : null;
  let html = '';

  if (cert.status === 'Eligible') html += congratsBanner(cert.milestone, true);

  
  html += '<div class="two"><div class="glass pad"><h3 style="margin-top:0">Your points</h3>';
  html += `<p class="pts-big">Current Points: <b>${info.cur}</b> / ${info.target}</p>`;
  html += progressBar(info.pct);
  html += `<p>Progress: <b>${info.pct}%</b></p>`;
  html += `<p>Points Remaining: <b>${info.left}</b></p>`;
  html += `<p class="small left">Total points earned: <b>${info.total}</b>. The bar starts again from 0 each time you request a certificate.</p>`;
  html += `<p class="small left">Report a found item: <b>+${PTS.FOUND}</b> once an admin verifies it. When its owner's claim is approved: <b>+${PTS.RETURNED}</b> more. That is ${PTS.FOUND + PTS.RETURNED} points per returned item.</p></div>`;

  
  html += '<div class="glass pad"><h3 style="margin-top:0">Certificate of Recognition</h3>';
  html += `<p>Eligibility: <b>${reached ? 'Eligible' : 'Not eligible yet'}</b></p>`;
  html += `<p>Request status: <span class="pill ${pillClass(cert.status)}">${cert.status}</span></p>`;
  if (reached) {
    html += `<p class="small left">${certDetail(rec)}</p>`;
    html += certButton(me.id, cert.milestone);
  } else {
    html += `<p class="small left">Reach ${PTS.MILESTONE} credit points to request a certificate. You need ${info.left} more.</p>`;
  }
  html += '</div></div>';

  
  if (reached > 1) {
    const rows = [];
    for (let k = 1; k <= reached; k++) {
      const status = milestoneStatus(me.id, k);
      rows.push(['Certificate #' + k, `<span class="pill ${pillClass(status)}">${status}</span>`, certDetail(certRec(me.id, k)), certButton(me.id, k)]);
    }
    html += '<h3>Certificate milestones</h3><div class="glass table-wrap">' + makeTable(['Milestone', 'Status', 'Details', ''], rows) + '</div>';
  }

  
  html += '<h3>Credit point history</h3><div class="glass table-wrap">';
  const history = userEntries(me.id).reverse();
  if (history.length === 0) {
    html += '<p class="empty">No points yet. Report a found item to start earning.</p>';
  } else {
    const rows = history.map(row => [row.date, esc(row.desc), `<span class="plus">+${row.points}</span>`]);
    rows.push(['', '<b>Total</b>', `<b>${info.total}</b>`]);
    html += makeTable(['Date', 'Activity', 'Points'], rows);
  }
  html += '</div>';

  $('#ptsBody').innerHTML = html;
}

function requestCert(k) {
  if (!me || me.role !== 'user') return;
  if (!Number.isInteger(k) || k < 1 || k > milestonesOf(me.id)) {
    return toast('You have not reached this milestone yet.', 'err');
  }
  const rec = certRec(me.id, k);
  if (rec && rec.status !== 'Rejected') {
    return toast('A certificate request for this milestone already exists.', 'err');
  }

  const points = getPoints(me.id);
  if (rec) {
    rec.status = 'Pending';
    rec.requestDate = today();
    rec.points = points;
    rec.decidedDate = '';
    rec.reason = '';
  } else {
    certs.push({ id: uid(), userId: me.id, milestone: k, points, requestDate: today(), status: 'Pending',
      ref: '', name: '', sid: '', decidedDate: '', decidedBy: '', releasedDate: '', reason: '' });
  }

  const label = k > 1 ? ' #' + k : '';
  notify('admin', `${me.name} requested a Certificate of Recognition (100-point milestone${label}).`);
  save();
  toast('Certificate request sent to the admin.');
  if ($('#v-points').classList.contains('hidden')) showView('v-points');
  else renderPoints();
}



document.addEventListener('click', e => {
  const button = e.target.closest('[data-act]');
  if (!button) return;
  const act = button.dataset.act;
  const id = button.dataset.id;

  if (act === 'view') viewItem(id);
  if (act === 'claim') {
    $('#modal').close();
    claimItem = id;
    showView('v-claims');
  }
  if (act === 'edit') editItem(id);
  if (act === 'del') deleteItem(id);
  if (act === 'go-points') showView('v-points');
  if (act === 'cert-request') requestCert(Number(id));
});

window.addEventListener('datachanged', () => refreshView(['v-dashboard', 'v-browse', 'v-claims', 'v-points']));


const sessionId = localStorage.getItem('session') || sessionStorage.getItem('session');
me = users.find(u => u.id === sessionId && u.role === 'user') || null;
if (me) startApp(userNav);