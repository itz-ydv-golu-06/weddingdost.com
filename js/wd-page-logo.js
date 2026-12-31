/* Shows the logo animation in the middle of the screen while the page loads. The page stays visible. */
(function () {
  'use strict';
  if (window.__wdPageLogo) return;
  window.__wdPageLogo = true;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;

  var src = (document.currentScript && document.currentScript.src) || '';
  var videoUrl = src.replace(/js\/wd-page-logo\.js(\?.*)?$/, 'assets/video/logo-intro.webm');

  var css = document.createElement('style');
  css.id = 'wdPageLogoCss';
  css.textContent = [
    '.wdpl{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;pointer-events:none;background:transparent;opacity:1;transition:opacity 320ms ease}',
    '.wdpl.is-out{opacity:0}',
    '.wdpl-video{width:min(300px,46vw);height:auto;max-height:60vh;object-fit:contain;display:block;background:transparent}',
    '.wdpl[hidden]{display:none}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  var root = document.createElement('div');
  root.className = 'wdpl';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML =
    '<video class="wdpl-video" muted autoplay loop playsinline preload="auto">' +
      '<source src="' + videoUrl + '" type="video/webm" />' +
    '</video>';

  var startedAt = Date.now();
  var done = false;
  var pageLoaded = document.readyState === 'complete';

  function mount() {
    if (!document.body) return;
    if (!root.parentNode) document.body.appendChild(root);
    var video = root.querySelector('video');
    if (video) {
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* no animation */ });
    }
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  function hide(now) {
    if (done) return;
    done = true;
    var wait = now ? 0 : Math.max(0, 800 - (Date.now() - startedAt));
    setTimeout(function () {
      root.classList.add('is-out');
      setTimeout(function () { root.hidden = true; }, 340);
    }, wait);
  }

  if (!pageLoaded) window.addEventListener('load', function () { hide(false); });
  else hide(false);

  /* Safety net: never stay longer than 5 seconds. */
  setTimeout(function () { hide(true); }, 5000);

  var v = root.querySelector('video');
  if (v) v.addEventListener('error', function () { hide(true); });
})();
