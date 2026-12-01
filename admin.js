let certFilter = 'all';  
let lastCert = '';        

const adminNav = [
  ['a-dash', '', 'Dashboard'],
  ['a-items', 'lost', 'Lost items'],
  ['a-items', 'found', 'Found items'],
  ['a-claims', '', 'Claim requests'],
  ['a-certs', '', 'Certificate requests'],
  ['a-resets', '', 'Password resets'],
  ['a-users', '', 'Users'],
  ['a-logs', '', 'Activity logs']
];

renderers['a-dash'] = renderAdminDash;
renderers['a-items'] = renderAdminItems;
renderers['a-claims'] = renderAdminClaims;
renderers['a-certs'] = renderAdminCerts;
renderers['a-resets'] = renderResets;
renderers['a-users'] = renderUsers;
renderers['a-logs'] = renderLogs;
renderers['v-report'] = openReport;


// ---------- Activity logs (admin actions) ----------
let activityLogs = load('activityLogs', []);
function logAction(text) {
  activityLogs = load('activityLogs', []);
  activityLogs.unshift({ id: uid(), by: me ? me.name : 'Admin', text, time: new Date().toLocaleString() });
  activityLogs = activityLogs.slice(0, 200);
  localStorage.setItem('activityLogs', JSON.stringify(activityLogs));
}
function renderLogs() {
  activityLogs = load('activityLogs', []);
  if (activityLogs.length === 0) {
    $('#alTable').innerHTML = empty;
    return;
  }
  const rows = activityLogs.map(l => [esc(l.time), esc(l.by), esc(l.text)]);
  $('#alTable').innerHTML = makeTable(['When', 'Admin', 'Action'], rows);
}

$('#adminLoginForm').onsubmit = e => {
  e.preventDefault();
  const email = $('#adminEmail').value.trim().toLowerCase();
  const pass = $('#adminPass').value;
  const admin = users.find(u => u.role === 'admin' && u.email.toLowerCase() === email && u.pass === pass);
  const message = $('#loginError');

  if (!admin) {
    message.textContent = 'Wrong admin email or password.';
    message.classList.remove('hidden');
    return;
  }
  message.classList.add('hidden');
  sessionStorage.setItem('adminSession', admin.id);
  me = admin;
  logAction('Logged in');
  e.target.reset();
  startApp(adminNav);
};

$('#logout').onclick = () => {
  sessionStorage.removeItem('adminSession');
  me = null;
  editId = null;
  $('#notifPanel').classList.add('hidden');
  $('#appView').classList.add('hidden');
  $('#authView').classList.remove('hidden');
};

$('#globalSearch').onkeydown = e => {
  if (e.key === 'Enter') toast('Use the item tables to manage reports.');
};


setUpReportForm();

function openReport() {
  $('#reportTitle').textContent = 'Edit report';
  labels();
}

$('#reportForm').onsubmit = e => {
  e.preventDefault();
  if (!editId) return;
  if ($('#rDate').value > today()) return toast('The date cannot be in the future.', 'err');

  const data = {
    type: $('#rType').value,
    name: $('#rName').value.trim(),
    cat: $('#rCat').value,
    desc: $('#rDesc').value.trim(),
    date: $('#rDate').value,
    loc: $('#rLoc').value.trim()
  };
  const item = items.find(i => i.id === editId);
  Object.assign(item, data);
  if (imgData) item.img = imgData;
  save();
  logAction(`Edited ${data.type} report "${data.name}"`);
  editId = null;
  toast('Report updated.');
  showView('a-items', data.type);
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
  $('#rImg').value = '';
  $('#preview').src = item.img;
  $('#preview').classList.toggle('hidden', !item.img);
  labels();
}

function deleteItem(id) {
  if (!confirm('Delete this report? This cannot be undone.')) return;
  const gone = items.find(i => i.id === id);
  items = items.filter(i => i.id !== id);
  claims = claims.filter(c => c.itemId !== id);
  save();
  if (gone) logAction(`Deleted ${gone.type} report "${gone.name}"`);
  toast('Report deleted.');
  showView('a-items', $('#aiTitle').dataset.type);
}

function itemButtons(id) {
  return actionButton('View', 'view', id) + actionButton('Edit', 'edit', id) + actionButton('Delete', 'del', id, 'danger');
}


function renderAdminDash() {
  const countType = type => items.filter(i => i.type === type).length;
  const countStatus = status => items.filter(i => i.status === status).length;
  const countClaims = status => claims.filter(c => c.status === status).length;

  $('#aStats').innerHTML = stat('Registered users', users.filter(u => u.role === 'user').length) +
    stat('Lost reports', countType('lost')) +
    stat('Found reports', countType('found')) +
    stat('Pending claims', countClaims('Pending')) +
    stat('Awaiting verification', items.filter(i => !i.verified).length) +
    stat('Pending certificates', certs.filter(c => c.status === 'Pending').length) +
    stat('Password resets', resets.filter(r => r.status === 'Pending').length);

  $('#aReport').innerHTML =
    `<p>Open: <b>${countStatus('Open')}</b> · Claimed: <b>${countStatus('Claimed')}</b> · Returned: <b>${countStatus('Returned')}</b></p>` +
    `<p>Approved claims: <b>${countClaims('Approved')}</b> · Rejected: <b>${countClaims('Rejected')}</b></p>`;
}


function renderAdminItems(type) {
  type = type || $('#aiTitle').dataset.type || 'lost';
  $('#aiTitle').dataset.type = type;
  $('#aiTitle').textContent = 'Manage ' + type + ' items';

  const list = items.filter(i => i.type === type);
  if (list.length === 0) {
    $('#aiTable').innerHTML = empty;
    return;
  }
  const rows = list.map(item => {
    let statusBox = `<select data-act="status" data-id="${item.id}">`;
    ['Open', 'Claimed', 'Returned'].forEach(status => {
      statusBox += `<option ${status === item.status ? 'selected' : ''}>${status}</option>`;
    });
    statusBox += '</select>';
    const verified = item.verified ? 'Yes' : actionButton('Verify', 'verify', item.id);
    return [esc(item.name), esc(item.ownerName), item.date, statusBox, verified, itemButtons(item.id)];
  });
  $('#aiTable').innerHTML = makeTable(['Item', 'Reported by', 'Date', 'Status', 'Verified', 'Actions'], rows);
}


function renderAdminClaims() {
  if (claims.length === 0) {
    $('#acTable').innerHTML = empty;
    return;
  }
  const rows = claims.map(claim => {
    let decision = '-';
    if (claim.status === 'Pending') {
      decision = actionButton('Approve', 'approve', claim.id) + actionButton('Reject', 'reject', claim.id, 'danger');
    }
    return [esc(claim.itemName), esc(claim.userName), esc(claim.proof), esc(claim.info || '-'),
      `<span class="pill ${claim.status}">${claim.status}</span>`, decision];
  });
  $('#acTable').innerHTML = makeTable(['Item', 'User', 'Proof', 'Extra info', 'Status', 'Decision'], rows);
}

function decide(id, approve) {
  if (!me || me.role !== 'admin') return;
  const claim = claims.find(c => c.id === id);
  if (!claim || claim.status !== 'Pending') return;

  claim.status = approve ? 'Approved' : 'Rejected';
  let pointsAdded = 0;
  let waitingForVerify = false;

  if (approve) {
    const item = items.find(i => i.id === claim.itemId);
    if (item) {
      item.status = 'Claimed';
      // +7 points for the finder, only if the found item was verified
      pointsAdded = syncItemPoints(item);
      const finderIsUser = users.some(u => u.id === item.owner && u.role === 'user');
      waitingForVerify = item.type === 'found' && !item.verified && finderIsUser;
    }
  }
  logAction(`${claim.status} claim for "${claim.itemName}" by ${claim.userName}`);
  notify(claim.userId, `Your claim for "${claim.itemName}" was ${claim.status.toLowerCase()}.`);
  save();

  let message = 'Claim ' + claim.status.toLowerCase() + '.';
  if (pointsAdded) message += ` ${pointsAdded} credit points awarded to the finder.`;
  if (waitingForVerify) message += " The finder's points are added once the report is verified.";
  toast(message);
  renderAdminClaims();
}


function renderResets() {
  let html = '<p class="small left">Confirm the person\'s identity (school ID or in person) before approving. After approval, the user sets a new password from the Forgot password screen.</p>';
  html += '<div class="glass table-wrap">';
  if (resets.length === 0) {
    html += '<p class="empty">No password reset requests.</p>';
  } else {
    html += '<table><tr><th>Name</th><th>Student ID</th><th>Gsuite</th><th>Requested</th><th>Status</th><th>Decision</th></tr>';
    [...resets].reverse().forEach(r => {
      const user = users.find(u => u.id === r.userId);
      let buttons = '-';
      if (r.status === 'Pending') {
        buttons = `<button class="btn sm" data-act="reset-approve" data-id="${r.id}">Approve</button>` +
                  `<button class="btn sm danger" data-act="reset-reject" data-id="${r.id}">Reject</button>`;
      }
      html += `<tr><td>${esc(user ? user.name : '-')}</td><td>${esc(r.sid)}</td><td>${esc(r.email)}</td><td>${r.date}</td>` +
              `<td><span class="pill ${r.status}">${r.status}</span></td><td>${buttons}</td></tr>`;
    });
    html += '</table>';
  }
  $('#arBody').innerHTML = html + '</div>';
}
function resetDecide(id, approve) {
  if (!me || me.role !== 'admin') return;
  const request = resets.find(r => r.id === id);
  if (!request || request.status !== 'Pending') return;
  request.status = approve ? 'Approved' : 'Rejected';
  request.decidedDate = today();
  save();
  logAction(`${request.status} password reset request from ${request.email}`);
  toast('Reset request ' + request.status.toLowerCase() + '.');
  renderResets();
}
function renderUsers() {
  const list = users.filter(u => u.role === 'user');
  if (list.length === 0) {
    $('#auTable').innerHTML = empty;
    return;
  }
  const rows = list.map(user => {
    const reports = items.filter(i => i.owner === user.id).length;
    return [esc(user.name), esc(user.sid), esc(user.email), reports, getPoints(user.id)];
  });
  $('#auTable').innerHTML = makeTable(['Name', 'Student ID', 'Email', 'Reports', 'Points'], rows);
}


const CERT_STATUSES = ['Pending', 'Approved', 'Rejected', 'Not requested', 'Claimed'];

function nextCertRef() {
  let biggest = 0;
  certs.forEach(c => {
    const n = parseInt((c.ref || '').split('-').pop(), 10) || 0;
    if (n > biggest) biggest = n;
  });
  return 'FU-' + new Date().getFullYear() + '-' + String(biggest + 1).padStart(4, '0');
}


function certRows() {
  const rows = [];
  users.filter(u => u.role === 'user').forEach(u => {
    const milestones = [];
    for (let k = 1; k <= milestonesOf(u.id); k++) milestones.push(k);
    certs.filter(c => c.userId === u.id).forEach(c => {
      if (!milestones.includes(c.milestone)) milestones.push(c.milestone);
    });
    milestones.forEach(k => {
      const rec = certRec(u.id, k);
      rows.push({ user: u, k, rec, status: rec ? rec.status : 'Not requested' });
    });
  });
  rows.sort((a, b) => CERT_STATUSES.indexOf(a.status) - CERT_STATUSES.indexOf(b.status) || a.user.name.localeCompare(b.user.name));
  return rows;
}
function certActions(rec) {
  if (!rec) return '-';
  if (rec.status === 'Pending') return actionButton('Approve', 'cert-approve', rec.id) + actionButton('Reject', 'cert-reject', rec.id, 'danger');
  if (rec.status === 'Approved') return actionButton('View / print', 'cert-view', rec.id) + actionButton('Mark released', 'cert-release', rec.id);
  if (rec.status === 'Claimed') return actionButton('View / print', 'cert-view', rec.id);
  return '-';
}
function renderAdminCerts() {
  const rows = certRows();
  const count = status => rows.filter(r => r.status === status).length;
  const badRows = pointLog.length - validRows().length;
  const userIds = [];
  rows.forEach(r => { if (!userIds.includes(r.user.id)) userIds.push(r.user.id); });

  let html = '';
  if (badRows) html += `<div class="glass pad pts-banner warn">Warning: ${badRows} point record(s) failed the check and are being ignored.</div>`;

  html += '<div class="stats">';
  html += stat('Users with 100+ points', userIds.length);
  html += stat('Pending requests', count('Pending'));
  html += stat('Approved, not yet released', count('Approved'));
  html += stat('Released / claimed', count('Claimed'));
  html += '</div>';

  
  html += '<h3>Certificate requests</h3>';
  html += '<div class="glass pad toolbar"><label for="certFilter">Show</label><select id="certFilter"><option value="all">All</option>';
  CERT_STATUSES.forEach(s => html += `<option ${s === certFilter ? 'selected' : ''}>${s}</option>`);
  html += '</select></div>';

  const shown = rows.filter(r => certFilter === 'all' || r.status === certFilter);
  html += '<div class="glass table-wrap">';
  if (shown.length === 0) {
    html += '<p class="empty">No records match this filter.</p>';
  } else {
    const tableRows = shown.map(r => {
      const rec = r.rec;
      const points = rec ? rec.points : getPoints(r.user.id);
      const milestone = PTS.MILESTONE + ' pts' + (r.k > 1 ? ' (#' + r.k + ')' : '');
      const statusText = r.status === 'Claimed' ? 'Claimed / Released' : r.status;
      return [esc(r.user.name), esc(r.user.sid), points, milestone, rec ? rec.requestDate : '-',
        `<span class="pill ${pillClass(r.status)}">${statusText}</span>`, rec && rec.releasedDate ? rec.releasedDate : '-', certActions(rec)];
    });
    html += makeTable(['Name', 'Student ID', 'Points', 'Milestone', 'Requested', 'Status', 'Released', 'Actions'], tableRows);
  }
  html += '</div>';

 
  html += '<h3>Certificate settings</h3><form id="certCfgForm" class="glass pad form">';
  html += `<label for="cfgSchool">School / institution name</label><input id="cfgSchool" value="${esc(certCfg.school)}" required>`;
  html += `<label for="cfgSignName">Authorized administrator name</label><input id="cfgSignName" value="${esc(certCfg.signName)}" required>`;
  html += `<label for="cfgSignTitle">Administrator title</label><input id="cfgSignTitle" value="${esc(certCfg.signTitle)}" required>`;
  html += '<label for="cfgSign">Signature image (optional, otherwise the name is printed in script style)</label>';
  html += '<input type="file" id="cfgSign" accept="image/*">';
  if (certCfg.signImg) {
    html += `<img class="sign-prev" src="${certCfg.signImg}" alt="Signature">`;
    html += '<button type="button" class="btn sm ghost" data-act="sign-clear">Remove signature image</button>';
  }
  html += '<button class="btn">Save settings</button></form>';

  $('#acertBody').innerHTML = html;
}

function certDecide(id, approve) {
  if (!me || me.role !== 'admin') return;
  const rec = certs.find(c => c.id === id);
  if (!rec || rec.status !== 'Pending') return;
  const user = users.find(u => u.id === rec.userId);

  if (approve) {
    if (!user || milestonesOf(user.id) < rec.milestone) {
      return toast('This user no longer has enough valid points.', 'err');
    }
    rec.status = 'Approved';
    rec.decidedDate = today();
    rec.decidedBy = me.name;
    rec.ref = nextCertRef();
    rec.name = user.name;   
    rec.sid = user.sid;
    notify(rec.userId, `Your Certificate of Recognition request was approved (Ref. ${rec.ref}). The admin will release it to you.`);
  } else {
    const reason = prompt('Reason for rejecting this request (optional):');
    if (reason === null) return; // admin pressed cancel
    rec.status = 'Rejected';
    rec.decidedDate = today();
    rec.decidedBy = me.name;
    rec.reason = reason.trim();
    notify(rec.userId, 'Your Certificate of Recognition request was rejected' + (rec.reason ? ': ' + rec.reason : '.'));
  }
  logAction(`${approve ? 'Approved' : 'Rejected'} certificate request of ${rec.name || (user ? user.name : 'user')}`);
  save();
  toast('Request ' + (approve ? 'approved.' : 'rejected.'));
  renderAdminCerts();
}

function releaseDialog(id) {
  const rec = certs.find(c => c.id === id);
  if (!rec || rec.status !== 'Approved') return;
  $('#modalBody').innerHTML = `<h3 style="margin-top:0">Mark certificate as released</h3>
    <p class="small left">${esc(rec.name)} · Ref. ${esc(rec.ref)}</p>
    <form id="relForm" class="form" data-id="${id}">
      <label for="relDate">Release date</label>
      <input type="date" id="relDate" value="${today()}" min="${rec.decidedDate}" max="${today()}" required>
      <button class="btn">Mark as claimed / released</button>
    </form>`;
  $('#modal').showModal();
}
function certRelease(id, date) {
  if (!me || me.role !== 'admin') return;
  const rec = certs.find(c => c.id === id);
  if (!rec || rec.status !== 'Approved') return;
  if (date < rec.decidedDate || date > today()) {
    return toast('Choose a date between the approval date and today.', 'err');
  }
  rec.status = 'Claimed';
  rec.releasedDate = date;
  notify(rec.userId, `Your Certificate of Recognition (Ref. ${rec.ref}) was released on ${fmtDate(date)}.`);
  save();
  logAction(`Released certificate ${rec.ref} to ${rec.name}`);
  $('#modal').close();
  toast('Certificate marked as released.');
  renderAdminCerts();
}


function certHTML(rec) {
  const signature = certCfg.signImg
    ? `<img src="${certCfg.signImg}" alt="">`
    : `<span class="cert-val cert-script">${esc(certCfg.signName)}</span>`;

  return `<div class="cert-page"><div class="cert-frame"><div class="cert-inner">
    <div class="cert-crest">★</div>
    <p class="cert-school">${esc(certCfg.school)}</p>
    <p class="cert-program">Found U · Lost and Found Program</p>
    <h1 class="cert-title">Certificate of Recognition</h1>
    <p class="cert-lead">This certificate is proudly presented to</p>
    <p class="cert-name">${esc(rec.name)}</p>
    <p class="cert-sid">Student SR-Code: ${esc(rec.sid)}</p>
    <p class="cert-text">in recognition of active participation in the Lost and Found Program and for the honest return of lost belongings to their rightful owners, having earned a total of <b>${rec.points} Credit Points</b>.</p>
    <div class="cert-foot">
      <div class="cert-sign"><div class="cert-top"><span class="cert-val">${fmtDate(rec.decidedDate)}</span></div><i></i><small>Date of issuance</small></div>
      <div class="cert-seal"><span>★</span></div>
      <div class="cert-sign"><div class="cert-top">${signature}</div><i></i><b>${esc(certCfg.signName)}</b><small>${esc(certCfg.signTitle)}</small></div>
    </div>
    <p class="cert-ref">Certificate Reference No. ${esc(rec.ref)}</p>
  </div></div></div>`;
}
function viewCert(id) {
  if (!me || me.role !== 'admin') return;
  const rec = certs.find(c => c.id === id);
  if (!rec || (rec.status !== 'Approved' && rec.status !== 'Claimed')) return;

  lastCert = certHTML(rec);
  $('#modalBody').innerHTML = `<h3 style="margin-top:0">Certificate ${esc(rec.ref)}</h3>
    <div class="cert-scale"><div class="cert-zoom">${lastCert}</div></div>
    <button class="btn" data-act="cert-print">Print certificate</button>`;
  $('#modal').classList.add('wide');
  $('#modal').showModal();

  
  const zoom = $('.cert-zoom');
  let scale = $('#modalBody').clientWidth / zoom.offsetWidth;
  if (scale > 1) scale = 1;
  zoom.style.transform = 'scale(' + scale + ')';
  $('.cert-scale').style.height = zoom.offsetHeight * scale + 'px';
}
function printCert() {
  let box = $('#certPrint');
  if (!box) {
    box = document.createElement('div');
    box.id = 'certPrint';
    document.body.appendChild(box);
  }
  box.innerHTML = lastCert;

  const pageStyle = document.createElement('style');
  pageStyle.textContent = '@page { size: A4 landscape; margin: 0; }';
  document.head.appendChild(pageStyle);
  document.body.classList.add('printing-cert');

  function cleanUp() {
    document.body.classList.remove('printing-cert');
    pageStyle.remove();
    box.innerHTML = '';
    window.removeEventListener('afterprint', cleanUp);
  }
  window.addEventListener('afterprint', cleanUp);
  window.print();
}


$('#modal').addEventListener('close', () => $('#modal').classList.remove('wide'));


document.addEventListener('click', e => {
  const btn = e.target.closest('[data-act]');
  if (!btn || btn.tagName === 'SELECT' || !me || me.role !== 'admin') return;
  const act = btn.dataset.act;
  const id = btn.dataset.id;

  if (act === 'view') viewItem(id);
  if (act === 'edit') editItem(id);
  if (act === 'del') deleteItem(id);
  if (act === 'approve') decide(id, true);
  if (act === 'reject') decide(id, false);
  if (act === 'reset-approve') resetDecide(id, true);
  if (act === 'reset-reject') resetDecide(id, false);
  if (act === 'cert-approve') certDecide(id, true);
  if (act === 'cert-reject') certDecide(id, false);
  if (act === 'cert-release') releaseDialog(id);
  if (act === 'cert-view') viewCert(id);
  if (act === 'cert-print') printCert();

  if (act === 'verify') {
    const item = items.find(x => x.id === id);
    item.verified = true;
    const added = syncItemPoints(item);
    save();
    logAction(`Verified ${item.type} report "${item.name}"`);
    toast(added ? `Item verified. ${added} credit points awarded to ${item.ownerName}.` : 'Item verified.');
    renderAdminItems();
  }
  if (act === 'sign-clear') {
    certCfg.signImg = '';
    save();
    renderAdminCerts();
  }
});

document.addEventListener('change', async e => {
  if (e.target.id === 'certFilter') {
    certFilter = e.target.value;
    return renderAdminCerts();
  }
  if (e.target.id === 'cfgSign') {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file.', 'err');
    certCfg.signImg = await readImage(file);
    save();
    toast('Signature image saved.');
    return renderAdminCerts();
  }
  
  if (e.target.dataset.act !== 'status') return;
  const item = items.find(x => x.id === e.target.dataset.id);
  item.status = e.target.value;
  logAction(`Changed status of "${item.name}" to ${item.status}`);
  notify(item.owner, `Status of "${item.name}" changed to ${item.status}.`);
  toast('Status updated.');
});

document.addEventListener('submit', e => {
  if (e.target.id === 'certCfgForm') {
    e.preventDefault();
    certCfg.school = $('#cfgSchool').value.trim();
    certCfg.signName = $('#cfgSignName').value.trim();
    certCfg.signTitle = $('#cfgSignTitle').value.trim();
    save();
    toast('Certificate settings saved.');
  }
  if (e.target.id === 'relForm') {
    e.preventDefault();
    certRelease(e.target.dataset.id, $('#relDate').value);
  }
});


window.addEventListener('datachanged', () => refreshView(['a-dash', 'a-items', 'a-claims', 'a-certs', 'a-resets', 'a-users']));


const adminId = sessionStorage.getItem('adminSession');
me = users.find(u => u.id === adminId && u.role === 'admin') || null;
if (me) startApp(adminNav);