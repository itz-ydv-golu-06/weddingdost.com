/* Shows the loader animation in the middle of the screen while the page loads. The page stays visible. */
(function () {
  'use strict';
  if (window.__wdLoader) return;
  window.__wdLoader = true;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) return;

  var src = (document.currentScript && document.currentScript.src) || '';
  var imgUrl = src.replace(/js\/wd-loader\.js(\?.*)?$/, 'assets/img/wd-loader.svg');

  var css = document.createElement('style');
  css.id = 'wdLoaderCss';
  css.textContent = [
    '.wdld{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;pointer-events:none;background:transparent;opacity:1;transition:opacity 320ms ease}',
    '.wdld.is-out{opacity:0}',
    '.wdld-img{width:min(280px,46vw);height:auto;max-height:60vh;object-fit:contain;display:block;background:transparent}',
    '.wdld[hidden]{display:none}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  var root = document.createElement('div');
  root.className = 'wdld';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<img class="wdld-img" src="' + imgUrl + '" alt="" width="500" height="370" />';

  var startedAt = Date.now();
  var done = false;
  var pageLoaded = document.readyState === 'complete';

  function mount() {
    if (!document.body) return;
    if (!root.parentNode) document.body.appendChild(root);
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

  var img = root.querySelector('img');
  if (img) img.addEventListener('error', function () { hide(true); });
})();
