// QR share button (student page). Needs the #qrBtn button in index.html and common.js loaded first.
(function () {
  const button = $('#qrBtn');
  if (!button) return;

  const LIB_URL = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  let libPromise = null;

  function loadLib() {
    if (window.QRCode) return Promise.resolve();
    if (!libPromise) {
      libPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = LIB_URL;
        script.onload = resolve;
        script.onerror = () => { libPromise = null; reject(); };
        document.head.appendChild(script);
      });
    }
    return libPromise;
  }

  function pageUrl() {
    return location.href.split('#')[0].split('?')[0];
  }
  function savedUrl() {
    return localStorage.getItem('shareUrl') || pageUrl();
  }
  function onlyThisDevice(url) {
    return /^file:/i.test(url) || /^https?:\/\/(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(url);
  }

  function drawQr(url) {
    const box = $('#qrBox');
    const warn = $('#qrWarn');
    if (!box) return;
    warn.classList.toggle('hidden', !onlyThisDevice(url));
    box.innerHTML = '';
    if (!url) return;
    loadLib().then(() => {
      box.innerHTML = '';
      new QRCode(box, { text: url, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M });
    }).catch(() => {
      box.innerHTML = '<p class="small">The QR code needs an internet connection to load. You can still copy the link below.</p>';
    });
  }

  function copyLink(url) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(() => toast('Link copied.'), () => toast('Could not copy the link.', 'err'));
      return;
    }
    const input = $('#qrUrl');
    input.select();
    document.execCommand('copy');
    toast('Link copied.');
  }

  function openQr() {
    const url = savedUrl();
    let html = '<h3 style="margin-top:0">Open Found U on a phone</h3>';
    html += '<p class="small left">Ask the other person to scan this QR code with their phone camera.</p>';
    html += '<div class="qr-box" id="qrBox"></div>';
    html += '<label for="qrUrl">Link inside the QR code</label>';
    html += `<input id="qrUrl" type="url" value="${esc(url)}" inputmode="url" autocomplete="off">`;
    html += '<p id="qrWarn" class="small left hidden">This address only works on this device. Replace it with your hosted link, or with this computer\'s Wi-Fi address (for example http://192.168.1.5:5500/index.html), so other phones can open it.</p>';
    html += '<div class="pts-row"><button type="button" class="btn sm" id="qrCopy">Copy link</button>';
    if (navigator.share) html += '<button type="button" class="btn sm ghost" id="qrShare">Share</button>';
    html += '</div>';
    $('#modalBody').innerHTML = html;
    $('#modal').showModal();
    drawQr(url);

    let timer;
    $('#qrUrl').oninput = e => {
      const value = e.target.value.trim();
      localStorage.setItem('shareUrl', value);
      clearTimeout(timer);
      timer = setTimeout(() => drawQr(value), 300);
    };
    $('#qrCopy').onclick = () => copyLink($('#qrUrl').value.trim());
    const share = $('#qrShare');
    if (share) share.onclick = () => navigator.share({ title: 'Found U', url: $('#qrUrl').value.trim() }).catch(() => {});
  }

  button.onclick = openQr;
})();