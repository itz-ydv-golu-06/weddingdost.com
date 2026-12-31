/* Full-screen loading bar with the logo animation video. Hides when the page is ready. */
(function () {
  'use strict';
  if (window.__wdLoader) return;
  window.__wdLoader = true;

  var src = (document.currentScript && document.currentScript.src) || '';
  var videoUrl = src.replace(/js\/wd-loader\.js(\?.*)?$/, 'assets/video/logo-loader.mp4');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = document.createElement('style');
  css.id = 'wdLoaderCss';
  css.textContent = [
    'html.wd-loading,html.wd-loading body{overflow:hidden}',
    '.wdl{position:fixed;inset:0;z-index:99998;background:#fffdf7;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:1;transition:opacity 420ms ease}',
    '.wdl.is-out{opacity:0;pointer-events:none}',
    '.wdl[hidden]{display:none}',
    '.wdl-video{width:min(420px,72vw);height:auto;max-height:55vh;object-fit:contain;display:block;border-radius:8px}',
    '.wdl-bar{width:min(240px,56vw);height:3px;border-radius:999px;background:#eadfd8;overflow:hidden}',
    '.wdl-bar span{display:block;height:100%;width:40%;border-radius:999px;background:linear-gradient(90deg,#832342,#d5b477);animation:wdlSlide 1.1s ease-in-out infinite}',
    '@keyframes wdlSlide{0%{transform:translateX(-110%)}100%{transform:translateX(260%)}}',
    '.wdl-name{font-family:"Playfair Display",Georgia,serif;font-weight:600;font-size:22px;color:#832342;letter-spacing:-0.01em}',
    '@media (prefers-reduced-motion: reduce){.wdl-bar span{animation:none;width:100%}}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  var root = document.createElement('div');
  root.className = 'wdl';
  root.setAttribute('role', 'status');
  root.setAttribute('aria-label', 'Loading');
  root.innerHTML =
    '<video class="wdl-video" muted autoplay playsinline preload="auto" aria-hidden="true">' +
      '<source src="' + videoUrl + '" type="video/mp4" />' +
    '</video>' +
    '<p class="wdl-name">WeddingDost</p>' +
    '<div class="wdl-bar" aria-hidden="true"><span></span></div>';

  document.documentElement.classList.add('wd-loading');
  function mount() {
    if (!document.body) return;
    if (!root.parentNode) document.body.appendChild(root);
    var video = root.querySelector('video');
    if (video && !reduce) {
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* poster stays */ });
    }
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  var done = false;
  var pageReady = document.readyState === 'complete';
  var videoDone = false;

  function hide() {
    if (done || !pageReady || !videoDone) return;
    done = true;
    root.classList.add('is-out');
    document.documentElement.classList.remove('wd-loading');
    setTimeout(function () { root.hidden = true; }, 460);
  }

  if (pageReady) pageReady = true;
  else window.addEventListener('load', function () { pageReady = true; hide(); });

  var videoEl = root.querySelector('video');
  if (videoEl) {
    videoEl.addEventListener('ended', function () { videoDone = true; hide(); });
    videoEl.addEventListener('error', function () { videoDone = true; hide(); });
    if (reduce) { videoDone = true; setTimeout(hide, 250); }
  } else {
    videoDone = true;
  }

  /* Safety net: never keep the page covered for more than 5 seconds. */
  setTimeout(function () { videoDone = true; pageReady = true; hide(); }, 5000);
})();
