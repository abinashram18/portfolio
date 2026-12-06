(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero diff: one reveal on load, plus a split/unified toggle.
  function initDiff(root) {
    if (!root) return;
    var toggle = root.querySelector('#diff-toggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var unified = root.getAttribute('data-view') === 'split';
        root.setAttribute('data-view', unified ? 'unified' : 'split');
        toggle.setAttribute('aria-pressed', String(unified));
        toggle.textContent = unified ? 'Split view' : 'Unified view';
      });
    }
    if (reduce) return;
    var pairs = root.querySelectorAll('.pair');
    root.classList.add('play');
    pairs.forEach(function (p, i) { p.style.transitionDelay = (i * 160 + 150) + 'ms'; });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.add('go'); });
    });
  }

  // Career pipeline: collapse every stage except the current one; click to expand.
  function initPipeline(root) {
    if (!root) return;
    root.querySelectorAll('.stage').forEach(function (stage) {
      var btn = stage.querySelector('button');
      var panel = stage.querySelector('.details');
      var open = stage.getAttribute('data-state') === 'current';
      function set(v) {
        btn.setAttribute('aria-expanded', String(v));
        panel.hidden = !v;
      }
      set(open);
      btn.addEventListener('click', function () {
        set(btn.getAttribute('aria-expanded') !== 'true');
      });
    });
  }

  // Copy email to clipboard, with a visible confirmation.
  function initCopyEmail(btn) {
    if (!btn) return;
    var label = btn.textContent;
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email');
      var done = function () {
        btn.textContent = 'Copied';
        setTimeout(function () { btn.textContent = label; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { window.location.href = 'mailto:' + email; });
      } else {
        window.location.href = 'mailto:' + email;
      }
    });
  }

  initDiff(document.getElementById('diff'));
  initPipeline(document.querySelector('.pipeline'));
  initCopyEmail(document.getElementById('copy-email'));
})();
