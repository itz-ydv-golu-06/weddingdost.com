/* Shows a full-screen "Oops! You're Offline" page when the guest loses internet. */
(function () {
  'use strict';
  var root = null;
  var retryMsg = '';

  function css() {
    if (document.getElementById('wdOfflineCss')) return;
    var s = document.createElement('style');
    s.id = 'wdOfflineCss';
    s.textContent = [
      '.wdo{position:fixed;inset:0;z-index:99999;background:#fffdf7;color:#2a2326;display:flex;flex-direction:column;font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;overflow:auto}',
      '.wdo[hidden]{display:none}',
      '.wdo-brand{font-family:"Playfair Display",Georgia,serif;font-weight:600;font-size:30px;color:#832342;text-decoration:none;padding:34px 0 0 clamp(1.25rem,6vw,80px)}',
      '.wdo-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px 20px 40px}',
      '.wdo-art{width:min(380px,80vw);height:auto}',
      '.wdo h1{font-family:"Playfair Display",Georgia,serif;font-weight:500;font-size:clamp(2.1rem,5vw,3.2rem);line-height:1.1;margin:26px 0 0}',
      '.wdo p{max-width:56ch;margin:14px 0 0;font-size:16px;line-height:1.55;color:#7c7175}',
      '.wdo-btn{margin-top:30px;min-width:215px;padding:17px 28px;background:#832342;color:#fff;border:0;border-radius:8px;font:inherit;font-size:16px;font-weight:600;cursor:pointer}',
      '.wdo-btn:hover{background:#6b1a36}',
      '.wdo-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:44px}',
      '.wdo-pill{background:#fff;color:#4a3f43;border-radius:14px;padding:9px 18px;font-size:12px;font-weight:600;box-shadow:0 6px 18px rgba(60,15,28,.06)}',
      '.wdo-pill.is-on{background:#832342;color:#fff}',
      '.wdo-foot{padding:0 20px 26px;text-align:center;font-size:12px;color:#9a9295}',
      '.wdo-msg{min-height:20px;margin-top:14px;font-size:13px;color:#b0455f}'
    ].join('');
    document.head.appendChild(s);
  }

  function build() {
    css();
    root = document.createElement('div');
    root.className = 'wdo';
    root.setAttribute('role', 'alertdialog');
    root.setAttribute('aria-label', "You're offline");
    root.hidden = true;
    root.innerHTML =
      '<a class="wdo-brand" href="#">WeddingDost</a>' +
      '<div class="wdo-main">' +
        '<svg class="wdo-art" viewBox="0 0 380 260" fill="none" aria-hidden="true">' +
          '<path d="M60 210a130 130 0 0 1 260 0H60z" fill="#fbe3ea"/>' +
          '<path d="M92 210a98 98 0 0 1 196 0H92z" fill="#f7d0dc"/>' +
          '<path d="M124 210a66 66 0 0 1 132 0H124z" fill="#f0a9bc"/>' +
          '<path d="M156 210a34 34 0 0 1 68 0h-68z" fill="#b0455f"/>' +
          '<circle cx="190" cy="210" r="10" fill="#832342"/>' +
          '<path d="M55 210h270" stroke="#f0a9bc" stroke-width="2"/>' +
          '<path d="M88 78l158 132" stroke="#832342" stroke-width="7" stroke-linecap="round"/>' +
          '<circle cx="300" cy="120" r="6" fill="#d5b477"/>' +
          '<circle cx="24" cy="150" r="4" fill="#d5b477"/>' +
          '<circle cx="330" cy="170" r="5" fill="#e88aa3"/>' +
          '<circle cx="46" cy="200" r="4" fill="#d5b477"/>' +
          '<circle cx="300" cy="218" r="4" fill="#e88aa3"/>' +
        '</svg>' +
        '<h1>Oops! You\'re Offline</h1>' +
        '<p>It looks like your internet connection has taken a little break. Please check your connection and try again.</p>' +
        '<button class="wdo-btn" type="button" id="wdoRetry">Try Again</button>' +
        '<p class="wdo-msg" id="wdoMsg" role="status"></p>' +
        '<div class="wdo-pills">' +
          '<span class="wdo-pill" data-p="check">Checking connection...</span>' +
          '<span class="wdo-pill is-on" data-p="off">No Internet Connection</span>' +
          '<span class="wdo-pill" data-p="on">Connection Restored</span>' +
        '</div>' +
      '</div>' +
      '<div class="wdo-foot">Made with \u2764\uFE0F for your special moments.</div>';
    document.body.appendChild(root);
    root.querySelector('#wdoRetry').addEventListener('click', function () {
      var msg = root.querySelector('#wdoMsg');
      if (navigator.onLine) { hide(); return; }
      msg.textContent = 'Still offline. Check your Wi-Fi or mobile data.';
      setPill('off');
    });
  }

  function setPill(which) {
    if (!root) return;
    root.querySelectorAll('.wdo-pill').forEach(function (p) {
      p.classList.toggle('is-on', p.getAttribute('data-p') === which);
    });
  }

  function show() {
    if (!document.body) return;
    if (!root) build();
    if (!navigator.onLine) { root.hidden = false; setPill('off'); }
  }

  function hide() {
    if (root) root.hidden = true;
  }

  function update() {
    if (navigator.onLine) {
      if (root && !root.hidden) {
        setPill('on');
        setTimeout(hide, 900);
      }
    } else {
      show();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show);
  else show();
  window.addEventListener('offline', update);
  window.addEventListener('online', update);

  window.WD_OFFLINE = { show: show, hide: hide };
})();
