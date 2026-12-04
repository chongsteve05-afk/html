(function () {
  
  const BUILDINGS = [
    ['Main Entrance', 'dark', 142, 324, 164, 54, 12.5],
    ['Clinic & Cashier Office', 'red', 14, 206, 124, 64, 10, ['Clinic &', 'Cashier Office']],
    ['CET', 'white', 162, 206, 124, 64, 12],
    ['Library', 'pink', 310, 206, 124, 64, 12],
    ['HEV & Cafeteria', 'white', 14, 114, 124, 64, 10.5],
    ['CICS', 'dark', 162, 114, 124, 64, 12],
    ['CABEIHM', 'red', 310, 114, 124, 64, 12],
    ['CTE', 'pink', 14, 22, 124, 64, 12],
    ['Gym', 'red', 162, 22, 124, 64, 12],
    ['CAS', 'dark', 310, 22, 124, 64, 12]
  ];

  const WORDS = {
    'Main Entrance': ['main entrance', 'main', 'entrance', 'gate', 'front'],
    'Clinic & Cashier Office': ['clinic & cashier office', 'clinic', 'cashier', 'medical', 'health', 'payment', 'fees', 'finance'],
    'CET': ['cet', 'college of engineering and technology', 'engineering', 'comlab', 'com lab'],
    'Library': ['library', 'school library', 'lib', 'books', 'reading', 'study'],
    'HEV & Cafeteria': ['hev & cafeteria', 'hev', 'cafeteria', 'canteen', 'food', 'food area'],
    'CICS': ['cics', 'computer science', 'information technology', 'ict'],
    'CABEIHM': ['cabeihm', 'cabeihsm', 'cabeinm', 'college of accountancy and business administration', 'business', 'accountancy'],
    'CTE': ['cte', 'building 11', 'college of teacher education', 'teacher education'],
    'Gym': ['gym', 'gymnasium', 'sports facility'],
    'CAS': ['cas', 'college of arts and sciences', 'arts and sciences', 'science building', 'science bldg']
  };

  const MAP_WIDTH = 448;
  const MAP_HEIGHT = 410;
  const WHOLE_MAP = [0, 0, MAP_WIDTH, MAP_HEIGHT];

  const GEO = { lat: 13.7200, lng: 120.9000, metersPerUnit: 0.9 };

  function fmtDist(m) {
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + ' m';
    return (m / 1000).toFixed(m < 10000 ? 1 : 0) + ' km';
  }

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
.fm-street { font-family: "Segoe UI", system-ui, sans-serif; font-size: 7px; font-weight: 700; letter-spacing: 1.5px; text-anchor: middle; fill: #8a5a60; pointer-events: none; }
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
.fm-layout { display: grid; gap: 12px; margin-top: 12px; grid-template-columns: minmax(0, 1fr); }
.fm-layout .fm-frame, .fm-layout .fm-info { margin-top: 0; }
.fm-tools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.fm-search { flex: 1 1 12rem; min-width: 0; }
.fm-q { width: 100%; min-height: 44px; padding: 0 14px; font: inherit; color: #2b0a0f; background: #fff; border: 1px solid rgba(220,38,38,.28); border-radius: 12px; }
.fm-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.fm-chip { min-height: 44px; padding: 0 16px; font: 600 .85rem "Segoe UI", system-ui, sans-serif; color: #7f1d1d; background: #fff; border: 1px solid #dc2626; border-radius: 999px; cursor: pointer; }
.fm-chip.fm-on { color: #fff; background: #dc2626; }
.fm-btn, .fm-reset { min-height: 44px; display: inline-flex; align-items: center; justify-content: center; }
.fm-btn:disabled { opacity: .6; cursor: wait; }
.fm-row .fm-btn { min-height: 44px; }
.fm-sub { margin: 10px 0 0; font-size: .9rem; color: #7f1d1d; }
.fm-dim { opacity: .35; }
.fm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.fm-you-ring { fill: rgba(220,38,38,.25); transform-box: fill-box; transform-origin: center; animation: fmPulse 1.6s ease-in-out infinite; }
.fm-you-dot { fill: #2b0a0f; stroke: #fff; stroke-width: 2; }
.fm-x { position: absolute; top: 6px; right: 6px; min-width: 44px; min-height: 44px; border: 0; background: transparent; color: #7f1d1d; font-size: 1.1rem; cursor: pointer; }
.fm-drawer { position: relative; }
/* >=900px: map + side drawer. Tools span the top. */
@media (min-width: 900px) {
  .fm-layout:not(.fm-single) { grid-template-columns: minmax(0, 1fr) minmax(16rem, 21rem); align-items: start; }
  .fm-tools { grid-column: 1 / -1; }
  .fm-drawer { max-height: 34rem; overflow: auto; }
  .fm-x { display: none; }
}
/* <900px: drawer becomes a bottom sheet that slides up (fixed needs no ancestor backdrop-filter) */
@media (max-width: 899.98px) {
  .fm-card { backdrop-filter: none; -webkit-backdrop-filter: none; background: rgba(255,255,255,.94); }
  .fm-drawer { position: fixed; inset: auto 0 0 0; z-index: 60; max-height: 55dvh; overflow: auto; margin: 0; padding: 18px 16px calc(14px + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0; background: rgba(255,255,255,.98); box-shadow: 0 -10px 30px rgba(127,29,29,.3);
    transform: translateY(105%); visibility: hidden; transition: transform .45s cubic-bezier(.22,1,.36,1), visibility 0s .45s; }
  .fm-drawer.fm-open { transform: none; visibility: visible; transition: transform .45s cubic-bezier(.22,1,.36,1); }
}

@media (prefers-reduced-motion: reduce) { .fm-drawer { transition: none !important; } .fm-you-ring { animation: none; } .fm-zone { transition: none; } .fm-new .fm-badge circle { animation: none; } }`;
  document.head.appendChild(style);

  

  let mapCount = 0; 

  function drawBuilding(b, id) {
    const name = b[0], color = b[1], x = b[2], y = b[3], w = b[4], h = b[5], fontSize = b[6];
    const roof = h >= 52 ? 14 : 10;
    const centerX = x + w / 2;
    const centerY = y + h / 2;
    const lines = b[7] || [name];
    const winX = Math.ceil((x + 6) / 12) * 12;
    const winW = Math.floor((x + w - 6 - winX) / 12) * 12;
    const winY = Math.ceil((y + roof + 3) / 10) * 10;
    const windowHeight = Math.floor((y + h - 20 - (lines.length - 1) * 11 - winY) / 10) * 10;
    const windowPattern = (color === 'white' || color === 'pink') ? 'fmWinR' : 'fmWinW';

    let svg = `<g class="fm-zone fm-${color}" data-zone="${name}" data-cx="${centerX}" data-cy="${centerY}" tabindex="0" role="button" aria-pressed="false" aria-label="${name}">`;
    svg += `<rect class="fm-shadow" x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="8"/>`;
    svg += `<rect class="fm-body" x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
    svg += `<rect class="fm-roof" x="${x}" y="${y}" width="${w}" height="${roof}" rx="8"/>`;
    if (windowHeight >= 10 && winW >= 12) {
      svg += `<rect class="fm-win" x="${winX}" y="${winY}" width="${winW}" height="${windowHeight}" fill="url(#${windowPattern}${id})"/>`;
    }
    lines.forEach((line, n) => {
      const ty = y + h - 8 - (lines.length - 1 - n) * 11;
      svg += `<text class="fm-name" x="${centerX}" y="${ty}" style="font-size:${fontSize}px">${escapeHtml(line)}</text>`;
    });
    svg += `<g class="fm-badge fm-hide"><circle cx="${x + w - 3}" cy="${y + 3}" r="8"/><text x="${x + w - 3}" y="${y + 6}">0</text></g>`;
    return svg + '</g>';
  }

  
  function toolsHtml(mode) {
    let t = '<div class="fm-tools">';
    t += '<label class="fm-search"><span class="fm-sr">Search reports on the map</span><input type="search" class="fm-q" placeholder="Search item or place" autocomplete="off"></label>';
    t += '<div class="fm-chips" role="group" aria-label="Filter reports">';
    t += '<button type="button" class="fm-chip fm-on" data-fm-filter="all" aria-pressed="true">All</button>';
    t += '<button type="button" class="fm-chip" data-fm-filter="lost" aria-pressed="false">Lost</button>';
    t += '<button type="button" class="fm-chip" data-fm-filter="found" aria-pressed="false">Found</button>';
    if (mode === 'admin') t += '<button type="button" class="fm-chip" data-fm-filter="review" aria-pressed="false">Needs review</button>';
    t += '</div><button type="button" class="fm-btn fm-locate">Locate me</button></div>';
    return t;
  }

  function drawMap(mode, id) {
    const roads1 = 'M8 100H440M8 192H440M8 288H440M150 12V288M298 12V288M224 288V324M224 378V398M8 398H440';
    const roads2 = 'M76 86V114M224 86V114M372 86V114M76 178V206M224 178V206M372 178V206M76 270V288M224 270V288M372 270V288';

    let html = `<h2>${TITLES[mode][0]}</h2><p class="fm-hint">${TITLES[mode][1]}</p>`;
    html += '<div class="fm-layout' + (mode === 'pick' ? ' fm-single' : '') + '">';
    if (mode !== 'pick') html += toolsHtml(mode);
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
    html += '<text x="224" y="408" class="fm-street">FRONT · STREET</text>';
    html += '<g class="fm-you fm-hide" pointer-events="none"><circle class="fm-you-ring" r="16"/><circle class="fm-you-dot" r="5.5"/></g>';
    html += '</svg>';
    html += '<button type="button" class="fm-reset fm-hide">Zoom out</button>';
    html += '</div>';
    html += '<div class="fm-info' + (mode === 'pick' ? '' : ' fm-drawer') + '" aria-live="polite"></div>';
    html += '</div>'; // end .fm-layout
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

    let selected = '';      
    let zoomedIn = false;
    let view = WHOLE_MAP.slice();
    let animation = 0;

    // filter / locate state
    let filter = 'all', query = '', here = null, onCampus = false, note = '', sheetClosed = false;
    const queryBox = host.querySelector('.fm-q');
    const locateBtn = host.querySelector('.fm-locate');
    const youDot = host.querySelector('.fm-you');

    function matches(item) {
      if ((filter === 'lost' || filter === 'found') && item.type !== filter) return false;
      if (filter === 'review' && item.verified) return false;
      if (query && ![item.name, item.desc, item.loc, item.cat].join(' ').toLowerCase().includes(query)) return false;
      return true;
    }
    function metresTo(name) {
      const b = BUILDINGS.find(x => x[0] === name);
      if (!here || !b) return null;
      return Math.hypot(here.x - (b[2] + b[4] / 2) * GEO.metersPerUnit, here.y - (b[3] + b[5] / 2) * GEO.metersPerUnit);
    }
    function distLine(name) {
      const d = metresTo(name);
      return d == null ? '' : `<p class="fm-small">About ${fmtDist(d)} from you</p>`;
    }
    function noteHtml() { return note ? `<p class="fm-small">${escapeHtml(note)}</p>` : ''; }

    

   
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
      sheetClosed = false;
      const g = [...host.querySelectorAll('.fm-zone')].find(el => el.dataset.zone === name);
      if (!g) return;
      selected = name;
      zoomedIn = true;
      zoomTo(viewAround(+g.dataset.cx, +g.dataset.cy, 160));
      if (mode === 'pick' && fillBox) setLocationBox(name);
      draw();
    }

    

    function locate() {
      if (!navigator.geolocation) { note = 'This browser cannot share your location.'; return draw(); }
      locateBtn.disabled = true;
      locateBtn.textContent = 'Locating…';
      navigator.geolocation.getCurrentPosition(pos => {
        const { latitude, longitude, accuracy } = pos.coords;
        here = {
          x: (longitude - GEO.lng) * 111320 * Math.cos(GEO.lat * Math.PI / 180),
          y: (GEO.lat - latitude) * 110574
        };
        const ux = here.x / GEO.metersPerUnit, uy = here.y / GEO.metersPerUnit;
        onCampus = ux > -30 && ux < MAP_WIDTH + 30 && uy > -30 && uy < MAP_HEIGHT + 30;
        sheetClosed = false;
        selected = '';
        if (onCampus) {
          youDot.setAttribute('transform', `translate(${ux} ${uy})`);
          zoomedIn = true;
          zoomTo(viewAround(ux, uy, 200));
          note = `You are on campus (accurate to about ${fmtDist(accuracy)}).`;
        } else {
          const away = Math.hypot(here.x - MAP_WIDTH * GEO.metersPerUnit / 2, here.y - MAP_HEIGHT * GEO.metersPerUnit / 2);
          note = `You are about ${fmtDist(away)} from campus. Distances are measured from where you are.`;
        }
        locateBtn.disabled = false; locateBtn.textContent = 'Locate me';
        draw();
      }, err => {
        note = err.code === 1 ? 'Location is blocked. Allow it in your browser settings, then try again.'
          : err.code === 3 ? 'Finding your location timed out. Try again.' : 'Your position is not available right now.';
        locateBtn.disabled = false; locateBtn.textContent = 'Locate me';
        draw();
      }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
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

    function reportRow(item) {
      const verb = item.type === 'found' ? 'Found' : 'Missing';
      return '<div class="fm-row"><div>' +
        `<span class="fm-pill fm-${item.type}">${item.type}</span><b>${escapeHtml(item.name)}</b>` +
        `<div class="fm-small">${verb} ${showDate(item.date)}</div></div>` +
        `<button type="button" class="fm-btn fm-ghost" data-act="view" data-id="${escapeHtml(item.id)}">View details</button></div>`;
    }

    function nearestHtml(byBuilding) {
      const near = Object.keys(byBuilding).map(n => [n, metresTo(n)]).filter(p => p[1] != null)
        .sort((p, q) => p[1] - q[1]).slice(0, 3);
      if (!near.length) return '<p class="fm-small">No open reports match right now.</p>';
      let t = '<h4 class="fm-sub">Nearest reports</h4>';
      near.forEach(([n, d]) => {
        t += `<div class="fm-row"><div><b>${escapeHtml(n)}</b><div class="fm-small">${fmtDist(d)} away · ${byBuilding[n].length} open</div></div>` +
          `<button type="button" class="fm-btn fm-ghost" data-fm-zone="${escapeHtml(n)}">Show on map</button></div>`;
      });
      return t;
    }

    function userPanel(byBuilding, allOpen) {
      if (selected) {
        const list = byBuilding[selected] || [];
        let t = `<b>${escapeHtml(selected)}</b>${distLine(selected)}<p>${pills(list)} open reports</p>`;
        t += '<div class="fm-actions">' +
          '<button type="button" class="fm-btn" data-fm-report="lost">Report lost here</button>' +
          '<button type="button" class="fm-btn fm-ghost" data-fm-report="found">Report found here</button></div>';
        if (!list.length) return t + '<p class="fm-small">Nothing matching is reported here.</p>';
        list.forEach(item => t += reportRow(item));
        return t;
      }
      let t = `<b>Whole campus</b><p>${pills(allOpen)} open reports</p>` + noteHtml();
      return t + (here ? nearestHtml(byBuilding) : '<p class="fm-small">Tap a building to see its reports, or use Locate me to find the nearest ones.</p>');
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
        return text + '</p>' + noteHtml() + '<p class="fm-small">Click a building to see its reports.</p>';
      }

      const list = byBuilding[selected] || [];
      let text = `<b>${escapeHtml(selected)}</b>` + distLine(selected);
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
      
      const allOpen = getItems().filter(i => i && i.status === 'Open' && (i.type === 'lost' || i.type === 'found')).filter(matches);
      const filtering = filter !== 'all' || query !== '';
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
        g.classList.toggle('fm-dim', filtering && list.length === 0);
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

      
      host.querySelectorAll('[data-fm-filter]').forEach(chip => {
        const on = chip.dataset.fmFilter === filter;
        chip.classList.toggle('fm-on', on);
        chip.setAttribute('aria-pressed', on);
      });
      youDot.classList.toggle('fm-hide', !onCampus);
      if (mode !== 'pick') {
        const open = !sheetClosed && (selected || here || note);
        info.classList.toggle('fm-open', !!open);
        if (open) info.insertAdjacentHTML('afterbegin', '<button type="button" class="fm-x" data-fm-close aria-label="Close details">✕</button>');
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

    if (queryBox) {
      queryBox.addEventListener('input', () => { query = queryBox.value.trim().toLowerCase(); draw(); });
      queryBox.addEventListener('keydown', e => {          // Enter jumps to the first matching building
        if (e.key !== 'Enter') return;
        const first = BUILDINGS.map(b => b[0]).find(n => host.querySelector(`.fm-zone[data-zone="${n}"] .fm-badge:not(.fm-hide)`));
        if (first) zoomToBuilding(first, false);
      });
    }

    // data changed in another tab (student or admin page)
    window.addEventListener('datachanged', draw);

    host.addEventListener('click', e => {
      const chip = e.target.closest('[data-fm-filter]');
      if (chip) { filter = chip.dataset.fmFilter; return draw(); }
      if (e.target.closest('.fm-locate')) return locate();
      if (e.target.closest('[data-fm-close]')) { sheetClosed = true; return zoomOut(); }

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