// =============================================================================
// Apple UI Micro-interactions & Motion Engine
// Handles: glass navbar scroll state, floating dock scroll progress & back-to-top,
// Dynamic Island toast, copy email/BibTeX, iOS segmented control spring thumb,
// subtle Bento card specular pointer sheen, and IntersectionObserver reveals.
// =============================================================================

(function () {
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // --- Dynamic Island Toast HUD ----------------------------------------------
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById('apple-toast');
    var msgEl = document.getElementById('apple-toast-msg');
    if (!toast || !msgEl) return;
    msgEl.textContent = message;
    toast.classList.add('toast-visible');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('toast-visible');
    }, 2400);
  }

  function copyText(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, function () {
        fallbackCopy(text, onDone);
      });
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {}
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  // --- Animated Segmented Control Thumb --------------------------------------
  function positionSegmentedControl(control) {
    var thumb = control.querySelector('.segmented-thumb');
    var active = control.querySelector('.segmented-btn.active');
    if (!thumb || !active) return;

    var x = active.offsetLeft;
    var y = active.offsetTop;
    var w = active.offsetWidth;
    var h = active.offsetHeight;

    if (w > 0 && h > 0) {
      active.classList.remove('no-thumb');
      thumb.style.width = w + 'px';
      thumb.style.height = h + 'px';
      thumb.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
      thumb.classList.add('is-ready');
    } else {
      active.classList.add('no-thumb');
    }
  }

  function updateSegmentedControls() {
    document.querySelectorAll('.segmented-control').forEach(positionSegmentedControl);
  }
  window.updateSegmentedControls = updateSegmentedControls;

  // --- Scroll: Navbar glass depth + Floating Dock progress ring --------------
  var navbar = document.getElementById('navbar');
  var dock = document.getElementById('apple-dock');
  var progressBar = document.getElementById('dock-progress-bar');
  var RING_CIRCUMFERENCE = 100.53;
  var scrollTicking = false;

  function updateScrollState() {
    scrollTicking = false;
    var y = window.scrollY || window.pageYOffset || 0;

    if (navbar) {
      if (y > 12) navbar.classList.add('is-scrolled');
      else navbar.classList.remove('is-scrolled');
    }

    if (dock) {
      if (y > 200) dock.classList.add('dock-top-visible');
      else dock.classList.remove('dock-top-visible');
    }

    if (progressBar) {
      var docH = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      var pct = Math.min(Math.max(y / docH, 0), 1);
      progressBar.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - pct)).toFixed(2);
    }

    // Safety fallback: reveal any block that entered or passed the viewport
    document.querySelectorAll('.apple-reveal:not(.is-visible)').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight + 60) {
        el.classList.add('is-visible');
      }
    });
  }

  function onScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollState);
    }
  }
  window.updateAppleScroll = updateScrollState;

  // --- Init on DOM Ready -----------------------------------------------------
  function init() {
    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () {
      updateScrollState();
      updateSegmentedControls();
    }, { passive: true });

    // Back-to-top inside floating dock
    var topBtn = document.getElementById('dock-back-to-top');
    if (topBtn) {
      topBtn.addEventListener('click', function () {
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      });
    }

    // Dock theme cycle button
    document.querySelectorAll('[data-theme-cycle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof toggleThemeSetting === 'function') {
          toggleThemeSetting();
          var setting = typeof determineThemeSetting === 'function' ? determineThemeSetting() : '';
          var label = setting ? setting.charAt(0).toUpperCase() + setting.slice(1) : 'Updated';
          showToast('Appearance: ' + label);
        }
      });
    });

    // Copy email buttons (Hero CTA + Floating Dock)
    document.querySelectorAll('[data-copy-email]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var email = btn.getAttribute('data-copy-email');
        if (!email) return;
        copyText(email, function () {
          showToast('Email copied · ' + email);
          btn.classList.add('has-copied');
          var icon = btn.querySelector('i');
          var prevClass = icon ? icon.className : '';
          if (icon) icon.className = 'ti ti-check';
          window.setTimeout(function () {
            btn.classList.remove('has-copied');
            if (icon && prevClass) icon.className = prevClass;
          }, 1800);
        });
      });
    });

    // Copy BibTeX buttons inside expanded BibTeX drawers
    document.querySelectorAll('[data-copy-bibtex]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var box = btn.closest('.bibtex');
        var code = box ? box.querySelector('pre') : null;
        if (!code) return;
        copyText(code.textContent.trim(), function () {
          showToast('BibTeX copied to clipboard');
          btn.classList.add('has-copied');
          window.setTimeout(function () {
            btn.classList.remove('has-copied');
          }, 1600);
        });
      });
    });

    // Subtle Apple Card pointer sheen on Bento cards (desktop fine pointers)
    if (finePointer && !reducedMotion) {
      document.querySelectorAll('.bento-card').forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
          card.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
        });
      });
    }

    // Segmented controls positioning (after layout + font load)
    updateSegmentedControls();
    window.setTimeout(updateSegmentedControls, 120);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateSegmentedControls);
    }

    // Smooth IntersectionObserver scroll reveals
    var reveals = Array.prototype.slice.call(document.querySelectorAll('.apple-reveal'));
    if (!reducedMotion && 'IntersectionObserver' in window && reveals.length > 0) {
      document.documentElement.classList.add('js-reveal-ready');
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
      );
      reveals.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 40) {
          el.classList.add('is-visible');
        } else {
          io.observe(el);
        }
      });
    }
  }

  if (document.readyState !== 'loading') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
