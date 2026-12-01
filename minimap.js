(function () {
  
  const BUILDINGS = [
    ['CAS', 'red', 10, 28, 98, 62, 11],
    ['CTE', 'white', 120, 28, 98, 62, 11],
    ['CABEIHSM', 'dark', 230, 28, 98, 62, 11],
    ['Hostel', 'pink', 340, 28, 98, 62, 11],
    ['CICS', 'white', 10, 112, 98, 62, 11],
    ['HEV', 'red', 120, 112, 98, 62, 11],
    ['Science Bldg', 'pink', 230, 112, 98, 62, 10.5],
    ['Gymnasium', 'dark', 340, 112, 98, 62, 10.5],
    ['CIT', 'dark', 10, 236, 68, 52, 10.5],
    ['T. Valencia', 'pink', 87, 236, 76, 52, 10],
    ['Food Area', 'red', 170, 236, 48, 52, 8.5],
    ['Student Ctr', 'white', 232, 236, 66, 52, 9.5],
    ['Elementary', 'dark', 308, 236, 68, 52, 10],
    ['Main Entrance', 'red', 189, 352, 72, 34, 8.5]
  ];

  
  const WORDS = {
    'CAS': ['cas'],
    'CTE': ['cte'],
    'CABEIHSM': ['cabeihsm', 'cabe'],
    'Hostel': ['hostel'],
    'CICS': ['cics'],
    'HEV': ['hev'],
    'Science Bldg': ['science\\w*', 'sci bldg'],
    'Gymnasium': ['gym\\w*', 'court'],
    'CIT': ['cit'],
    'T. Valencia': ['t\\.? ?valencia', 'valencia'],
    'Food Area': ['food', 'canteen', 'cafeteria', 'cafe'],
    'Student Ctr': ['student (center|centre|ctr)'],
    'Elementary': ['elementary'],
    'Main Entrance': ['main entrance', 'entrance', 'gate', 'guard']
  };

  const MAP_WIDTH = 448;
  const MAP_HEIGHT = 410;
  const WHOLE_MAP = [0, 0, MAP_WIDTH, MAP_HEIGHT];

  const TITLES = {
    user: ['Campus map', 'Click the building where something went missing, then report it from here.'],
    pick: ['Pick the location on the map', 'Click the building where the item was lost or found. It fills in the Location field below.'],
    admin: ['Report map', 'Open reports by location. A pulsing badge means a report is waiting for verification.']
  };

  
  function findBuilding(location) {
    for (const name in WORDS) {
      const pattern = new RegExp('\\b(' + WORDS[name].join('|') + ')\\b', 'i');
      if (pattern.test(String(location))) return name;
    }
    return '';
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function showDate(text) {
    const d = new Date(text + 'T00:00:00');
    if (isNaN(d)) return '-';
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function getItems() {
    try {
      if (typeof items !== 'undefined' && Array.isArray(items)) return items;
    } catch (err) { /* fall back to localStorage */ }
    try {
      return JSON.parse(localStorage.getItem('items') || '[]') || [];
    } catch (err) {
      return [];
    }
  }

  

  const style = document.createElement('style');
  style.textContent = `
.fm-card { padding: 20px; color: #2b0a0f; background: rgba(255,255,255,.88); border: 1px solid rgba(220,38,38,.28); border-radius: 20px;
  box-shadow: 0 8px 32px rgba(127,29,29,.22); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); text-align: left; }
.fm-block { margin: 18px 0; }
.fm-narrow { max-width: 640px; margin-bottom: 18px; }
.fm-card h2 { margin: 0 0 4px; font-size: 1.3rem; color: #7f1d1d; }
.fm-hint { margin: 0; font-size: .85rem; color: #8a5a60; }
.fm-frame { position: relative; margin-top: 12px; border: 6px solid #7f1d1d; border-radius: 18px; overflow: hidden; background: #fff7f7;
  box-shadow: inset 0 0 0 3px #dc2626, 0 6px 18px rgba(127,29,29,.3); }
.fm-svg { display: block; width: 100%; height: auto; cursor: zoom-in; }
.fm-focus .fm-svg { cursor: zoom-out; }
.fm-reset { position: absolute; top: 8px; right: 8px; z-index: 2; padding: 6px 12px; font: 600 .85rem "Segoe UI", system-ui, sans-serif; color: #7f1d1d;
  background: rgba(255,255,255,.95); border: 1px solid #dc2626; border-radius: 10px; cursor: pointer; }
.fm-reset:hover { background: #fee2e2; }
.fm-hide { display: none !important; }
.fm-ground { fill: #fff7f7; }
.fm-roads path { fill: none; stroke: #2b0a0f; stroke-width: 5; stroke-linecap: round; }
.fm-zone { cursor: pointer; outline: none; transition: opacity .3s, transform .2s; }
.fm-zone:hover { transform: translateY(-2px); }
.fm-shadow { fill: rgba(43,10,15,.35); }
.fm-body { stroke: #3b0a0a; stroke-width: 1.5; }
.fm-zone:hover .fm-body, .fm-zone:focus-visible .fm-body { stroke-width: 3; }
.fm-zone.fm-active .fm-body { stroke: #2b0a0f; stroke-width: 3.5; }
.fm-focus .fm-zone:not(.fm-active) { opacity: .4; }
.fm-red .fm-body { fill: #ef4444; } .fm-dark .fm-body { fill: #b91c1c; } .fm-white .fm-body { fill: #fff; } .fm-pink .fm-body { fill: #fecaca; }
.fm-red .fm-roof, .fm-dark .fm-roof { fill: rgba(255,255,255,.3); }
.fm-white .fm-roof, .fm-pink .fm-roof { fill: rgba(220,38,38,.35); }
.fm-name { font-family: "Segoe UI", system-ui, sans-serif; font-weight: 700; text-anchor: middle; paint-order: stroke; stroke-width: 2.6px; stroke-linejoin: round; pointer-events: none; fill: #fff; stroke: #3b0a0a; }
.fm-white .fm-name, .fm-pink .fm-name { fill: #7f1d1d; stroke: #fff; }
.fm-win { pointer-events: none; }
.fm-badge circle { fill: #2b0a0f; stroke: #fff; stroke-width: 1.5; }
.fm-badge text { font-family: "Segoe UI", system-ui, sans-serif; fill: #fff; font-size: 9px; font-weight: 700; text-anchor: middle; pointer-events: none; }
.fm-new .fm-badge circle { fill: #dc2626; transform-box: fill-box; transform-origin: center; animation: fmPulse 1.3s ease-in-out infinite; }
@keyframes fmPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.35); } }
.fm-info, .fm-feed { margin-top: 12px; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(220,38,38,.28); background: rgba(255,255,255,.7); font-size: .92rem; }
.fm-info p, .fm-feed p { margin: 6px 0 0; }
.fm-small { font-size: .82rem; color: #8a5a60; }
.fm-pill { display: inline-block; font-size: .72rem; padding: 3px 9px; border-radius: 20px; margin-right: 4px; background: rgba(0,0,0,.08); }
.fm-lost { background: rgba(220,38,38,.22); } .fm-found { background: rgba(34,197,94,.3); } .fm-warn { background: rgba(250,204,21,.45); }
.fm-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.fm-btn { padding: 8px 14px; font: 600 .85rem "Segoe UI", system-ui, sans-serif; color: #fff; border: 0; border-radius: 10px; cursor: pointer; background: linear-gradient(135deg, #dc2626, #f87171); }
.fm-btn.fm-ghost { color: #7f1d1d; background: #fff; border: 1px solid #dc2626; }
.fm-btn:hover { filter: brightness(1.06); }
.fm-feed h3 { margin: 0 0 6px; font-size: 1rem; color: #7f1d1d; }
.fm-row { display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; padding: 8px 0; border-top: 1px solid rgba(220,38,38,.2); }
.fm-row:first-of-type { border-top: 0; }
.fm-row > div { flex: 1 1 200px; min-width: 0; }
.fm-row .fm-btn { padding: 5px 10px; font-size: .78rem; }
@media (prefers-reduced-motion: reduce) { .fm-zone { transition: none; } .fm-new .fm-badge circle { animation: none; } }`;
  document.head.appendChild(style);

  

  let mapCount = 0; 

  function drawBuilding(b, id) {
    const name = b[0], color = b[1], x = b[2], y = b[3], w = b[4], h = b[5], fontSize = b[6];
    const roof = h >= 52 ? 14 : 10;
    const centerX = x + w / 2;
    const centerY = y + h / 2;
    const windowHeight = h - roof - 4 - 20;
    const windowPattern = (color === 'white' || color === 'pink') ? 'fmWinR' : 'fmWinW';

    let svg = `<g class="fm-zone fm-${color}" data-zone="${name}" data-cx="${centerX}" data-cy="${centerY}" tabindex="0" role="button" aria-pressed="false" aria-label="${name}">`;
    svg += `<rect class="fm-shadow" x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="8"/>`;
    svg += `<rect class="fm-body" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
    svg += `<rect class="fm-roof" x="${x}" y="${y}" width="${w}" height="${roof}" rx="8"/>`;
    if (windowHeight >= 8) {
      svg += `<rect class="fm-win" x="${x + 6}" y="${y + roof + 4}" width="${w - 12}" height="${windowHeight}" fill="url(#${windowPattern}${id})"/>`;
    }
    svg += `<text class="fm-name" x="${centerX}" y="${y + h - 8}" style="font-size:${fontSize}px">${name}</text>`;
    svg += `<g class="fm-badge fm-hide"><circle cx="${x + w - 3}" cy="${y + 3}" r="8"/><text x="${x + w - 3}" y="${y + 6}">0</text></g>`;
    return svg + '</g>';
  }

  function drawMap(mode, id) {
    const roads1 = 'M8 100H440M8 205H440M224 100V352M114 100V205M334 100V205';
    const roads2 = 'M59 90V100M169 90V100M279 90V100M389 90V100M59 174V205M169 174V205M279 174V205M389 174V205M44 205V236M125 205V236M194 205V236M265 205V236M342 205V236';

    let html = `<h2>${TITLES[mode][0]}</h2><p class="fm-hint">${TITLES[mode][1]}</p>`;
    html += '<div class="fm-frame">';
    html += '<svg class="fm-svg" viewBox="0 0 448 410" role="group" aria-label="Interactive campus map. Click a building to zoom in.">';
    html += '<defs>';
    html += `<pattern id="fmWinW${id}" width="12" height="10" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="7" height="5" rx="1.5" fill="#fff" opacity=".35"/></pattern>`;
    html += `<pattern id="fmWinR${id}" width="12" height="10" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="7" height="5" rx="1.5" fill="#dc2626" opacity=".22"/></pattern>`;
    html += `<pattern id="fmGrass${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r="1.2" fill="#dc2626" opacity=".08"/><circle cx="10" cy="10" r="1.2" fill="#dc2626" opacity=".08"/></pattern>`;
    html += '</defs>';
    html += '<rect class="fm-ground" x="-300" y="-300" width="1048" height="1010"/>';
    html += `<rect x="-300" y="-300" width="1048" height="1010" fill="url(#fmGrass${id})"/>`;
    html += `<g class="fm-roads"><path d="${roads1}"/><path d="${roads2}"/></g>`;
    BUILDINGS.forEach(b => html += drawBuilding(b, id));
    html += '</svg>';
    html += '<button type="button" class="fm-reset fm-hide">Zoom out</button>';
    html += '</div>';
    html += '<div class="fm-info" aria-live="polite"></div>';
    if (mode === 'admin') html += '<div class="fm-feed"></div>';
    return html;
  }

  

  function makeMap(host, mode) {
    mapCount++;
    host.innerHTML = drawMap(mode, mapCount);

    const svg = host.querySelector('.fm-svg');
    const frame = host.querySelector('.fm-frame');
    const resetButton = host.querySelector('.fm-reset');
    const info = host.querySelector('.fm-info');
    const feed = host.querySelector('.fm-feed');

    let selected = '';      // building that is clicked right now
    let zoomedIn = false;
    let view = WHOLE_MAP.slice();
    let animation = 0;

    

   
    function viewAround(cx, cy, width) {
      const height = width * MAP_HEIGHT / MAP_WIDTH;
      let x = cx - width / 2;
      let y = cy - height / 2;
      x = Math.min(Math.max(x, 0), MAP_WIDTH - width);
      y = Math.min(Math.max(y, 0), MAP_HEIGHT - height);
      return [x, y, width, height];
    }

    
    function zoomTo(target) {
      const start = view.slice();
      cancelAnimationFrame(animation);

      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        view = target.slice();
        svg.setAttribute('viewBox', view.join(' '));
        return;
      }

      const startTime = performance.now();
      function step(now) {
        let t = (now - startTime) / 450;
        if (t > 1) t = 1;
        const ease = 1 - Math.pow(1 - t, 3);
        view = start.map((value, i) => value + (target[i] - value) * ease);
        svg.setAttribute('viewBox', view.join(' '));
        if (t < 1) animation = requestAnimationFrame(step);
      }
      animation = requestAnimationFrame(step);
    }

    function zoomOut() {
      selected = '';
      zoomedIn = false;
      zoomTo(WHOLE_MAP);
      draw();
    }

    
    function zoomToBuilding(name, fillBox) {
      const g = [...host.querySelectorAll('.fm-zone')].find(el => el.dataset.zone === name);
      if (!g) return;
      selected = name;
      zoomedIn = true;
      zoomTo(viewAround(+g.dataset.cx, +g.dataset.cy, 150));
      if (mode === 'pick' && fillBox) setLocationBox(name);
      draw();
    }

    

    function setLocationBox(text) {
      const box = document.getElementById('rLoc');
      if (!box) return;
      box.value = text;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    }

    
    function followLocationBox() {
      const box = document.getElementById('rLoc');
      const name = box ? findBuilding(box.value) : '';
      if (name === selected) return;
      if (name) zoomToBuilding(name, false);
      else zoomOut();
    }

    
    function reportHere(type) {
      if (typeof showView !== 'function' || !selected) return;
      try { editId = null; } catch (err) { /* ignore */ }
      showView('v-report', type);
      setLocationBox(selected);
    }

    

    function pills(list) {
      const lost = list.filter(i => i.type === 'lost').length;
      const found = list.length - lost;
      return `<span class="fm-pill fm-lost">${lost} lost</span><span class="fm-pill fm-found">${found} found</span>`;
    }

    function userPanel(byBuilding, allOpen) {
      if (selected) {
        return `<b>${escapeHtml(selected)}</b><p>${pills(byBuilding[selected] || [])} open reports</p>` +
          '<div class="fm-actions">' +
          '<button type="button" class="fm-btn" data-fm-report="lost">Report lost here</button>' +
          '<button type="button" class="fm-btn fm-ghost" data-fm-report="found">Report found here</button></div>';
      }
      return `<b>Whole campus</b><p>${pills(allOpen)} open reports</p>` +
        '<p class="fm-small">Click a building to report where something went missing.</p>';
    }

    function pickPanel() {
      if (selected) {
        return `<b>Selected: ${escapeHtml(selected)}</b><p class="fm-small">Location filled in below. You can add more detail, such as the room or floor.</p>`;
      }
      return '<p class="fm-small" style="margin:0">No building selected yet. Click one on the map.</p>';
    }

    function adminPanel(byBuilding, allOpen) {
      if (!selected) {
        const waiting = allOpen.filter(i => !i.verified).length;
        const other = (byBuilding.Other || []).length;
        let text = `<b>Whole campus</b><p>${pills(allOpen)} open reports · <span class="fm-pill fm-warn">${waiting} awaiting verification</span>`;
        if (other) text += ` · ${other} at other locations`;
        return text + '</p><p class="fm-small">Click a building to see its reports.</p>';
      }

      const list = byBuilding[selected] || [];
      let text = `<b>${escapeHtml(selected)}</b>`;
      if (list.length === 0) return text + '<p>No open reports here.</p>';

      list.forEach(item => {
        const verb = item.type === 'found' ? 'Found' : 'Missing';
        const warning = item.verified ? '' : ' · <span class="fm-pill fm-warn">Needs verification</span>';
        text += '<div class="fm-row"><div>';
        text += `<span class="fm-pill fm-${item.type}">${item.type}</span><b>${escapeHtml(item.name)}</b>`;
        text += `<div class="fm-small">${verb} ${showDate(item.date)} · by ${escapeHtml(item.ownerName || '-')}${warning}</div></div>`;
        text += `<button type="button" class="fm-btn fm-ghost" data-act="view" data-id="${escapeHtml(item.id)}">Details</button></div>`;
      });
      return text;
    }

    
    function latestReports() {
      const latest = getItems()
        .filter(i => i && i.owner !== 'seed' && (i.type === 'lost' || i.type === 'found'))
        .slice(0, 6);

      let text = '<h3>Latest reports: where and when</h3>';
      if (latest.length === 0) return text + '<p class="fm-small" style="margin:0">No reports yet.</p>';

      latest.forEach(item => {
        const verb = item.type === 'found' ? 'Found' : 'Missing';
        const building = findBuilding(item.loc);
        text += '<div class="fm-row"><div>';
        text += `<span class="fm-pill fm-${item.type}">${item.type}</span><b>${escapeHtml(item.name)}</b>`;
        text += `<div class="fm-small">${verb} at ${escapeHtml(item.loc)} · ${showDate(item.date)} · by ${escapeHtml(item.ownerName || '-')}</div></div>`;
        if (building) text += `<button type="button" class="fm-btn fm-ghost" data-fm-zone="${escapeHtml(building)}">Show on map</button>`;
        text += '</div>';
      });
      return text;
    }

    

    function draw() {
      
      const allOpen = getItems().filter(i => i && i.status === 'Open' && (i.type === 'lost' || i.type === 'found'));
      const byBuilding = {};
      allOpen.forEach(item => {
        const name = findBuilding(item.loc) || 'Other';
        if (!byBuilding[name]) byBuilding[name] = [];
        byBuilding[name].push(item);
      });

      host.querySelectorAll('.fm-zone').forEach(g => {
        const name = g.dataset.zone;
        const list = byBuilding[name] || [];
        const badge = g.querySelector('.fm-badge');
        badge.classList.toggle('fm-hide', list.length === 0);
        badge.querySelector('text').textContent = list.length;
        g.classList.toggle('fm-active', name === selected);
        g.classList.toggle('fm-new', mode === 'admin' && list.some(i => !i.verified));
        g.setAttribute('aria-pressed', name === selected);
        g.setAttribute('aria-label', name + ': ' + list.length + (list.length === 1 ? ' open report' : ' open reports'));
      });

      frame.classList.toggle('fm-focus', zoomedIn);
      resetButton.classList.toggle('fm-hide', !zoomedIn);

      if (mode === 'user') info.innerHTML = userPanel(byBuilding, allOpen);
      if (mode === 'pick') info.innerHTML = pickPanel();
      if (mode === 'admin') {
        info.innerHTML = adminPanel(byBuilding, allOpen);
        feed.innerHTML = latestReports();
      }
    }

    

    function clickBuilding(g) {
      if (g.dataset.zone === selected) zoomOut();
      else zoomToBuilding(g.dataset.zone, true);
    }

    svg.addEventListener('click', e => {
      const g = e.target.closest('.fm-zone');
      if (g) return clickBuilding(g);

      if (zoomedIn) return zoomOut();

      
      const point = svg.createSVGPoint();
      point.x = e.clientX;
      point.y = e.clientY;
      const spot = point.matrixTransform(svg.getScreenCTM().inverse());
      zoomedIn = true;
      zoomTo(viewAround(spot.x, spot.y, MAP_WIDTH / 2));
      draw();
    });

    svg.addEventListener('keydown', e => {
      if (e.key === 'Escape') return zoomOut();
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const g = e.target.closest('.fm-zone');
      if (g) {
        e.preventDefault();
        clickBuilding(g);
      }
    });

    resetButton.addEventListener('click', zoomOut);

    // data changed in another tab (student or admin page)
    window.addEventListener('datachanged', draw);

    host.addEventListener('click', e => {
      const reportButton = e.target.closest('[data-fm-report]');
      if (reportButton) return reportHere(reportButton.dataset.fmReport);

      const showButton = e.target.closest('[data-fm-zone]');
      if (showButton) zoomToBuilding(showButton.dataset.fmZone, false);
    });

    
    const section = host.closest('.view');
    if (section) {
      new MutationObserver(() => {
        if (section.classList.contains('hidden')) return;
        if (mode === 'pick') followLocationBox();
        draw();
      }).observe(section, { attributes: true, attributeFilter: ['class'] });
    }
    if (mode === 'pick') {
      document.addEventListener('input', e => {
        if (e.target.id === 'rLoc') followLocationBox();
      });
    }

    draw();
  }

  

  function newCard(extraClass) {
    const card = document.createElement('aside');
    card.className = 'fm-card ' + extraClass;
    return card;
  }

  
  const userDash = document.getElementById('v-dashboard');
  if (userDash) {
    const card = newCard('fm-block');
    const heading = userDash.querySelector('h3');
    if (heading) userDash.insertBefore(card, heading);
    else userDash.appendChild(card);
    makeMap(card, 'user');
  }

  
  const reportForm = document.getElementById('reportForm');
  if (reportForm) {
    const card = newCard('fm-narrow');
    reportForm.parentNode.insertBefore(card, reportForm);
    makeMap(card, 'pick');
  }

  
  const adminDash = document.getElementById('a-dash');
  if (adminDash) {
    const card = newCard('fm-block');
    adminDash.appendChild(card);
    makeMap(card, 'admin');
  }
})();