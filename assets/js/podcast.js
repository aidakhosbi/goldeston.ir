// ──────────────────────────────────────────
//  رادیو گلدستون — Audio Player (Inline per item)
// ──────────────────────────────────────────
(function () {
  const audio = document.getElementById('radio-audio');
  let activeItem = null;
  let isDragging = false;
  let dragBar = null;
  // آیتمی که هنوز فعال نشده ولی کاربر روی بارش کلیک/درگ کرده
  let pendingSeekItem = null;
  let pendingSeekRatio = 0;

  function fmt(sec) {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function getEls(item) {
    if (!item) return null;
    return {
      progress: item.querySelector('.podcast-progress'),
      fill: item.querySelector('.podcast-fill'),
      current: item.querySelector('.podcast-current'),
      duration: item.querySelector('.podcast-duration'),
      icon: item.querySelector('.podcast-play-btn .material-symbols-outlined'),
    };
  }

  function resetItem(item) {
    if (!item) return;
    const els = getEls(item);
    item.classList.remove('bg-white/5');
    if (els.fill) els.fill.style.width = '0%';
    if (els.current) els.current.textContent = '0:00';
    if (els.duration) els.duration.textContent = '0:00';
    if (els.icon) els.icon.textContent = 'play_circle';
    // توجه: دیگه progress رو hidden نمی‌کنیم — همیشه قابل مشاهده و کلیک‌پذیره
  }

  audio.addEventListener('timeupdate', function () {
    if (!activeItem || !audio.duration || isDragging) return;
    const els = getEls(activeItem);
    const pct = (audio.currentTime / audio.duration) * 100;
    if (els.fill) els.fill.style.width = pct + '%';
    if (els.current) els.current.textContent = fmt(audio.currentTime);
  });

  audio.addEventListener('loadedmetadata', function () {
    if (!activeItem) return;
    const els = getEls(activeItem);
    if (els.duration) els.duration.textContent = fmt(audio.duration);

    // اگه قبل از لود کامل، کاربر روی بار همین آیتم کلیک/درگ کرده بود
    if (pendingSeekItem === activeItem) {
      audio.currentTime = pendingSeekRatio * audio.duration;
      pendingSeekItem = null;
    }
  });

  audio.addEventListener('ended', function () {
    if (!activeItem) return;
    const els = getEls(activeItem);
    if (els.icon) els.icon.textContent = 'play_circle';
  });

  // لود و پخش از ابتدا (کلیک روی دکمه پلی / خود آیتم)
  window.loadAndPlay = function (el) {
    if (activeItem === el) {
      window.togglePlayPause();
      return;
    }
    activateItem(el, el.dataset.voiceUrl, 0);
  };

  // فعال‌سازی یک آیتم و پخش از نسبت مشخص (0 تا 1)
  function activateItem(el, url, ratio) {
    if (activeItem && activeItem !== el) {
      resetItem(activeItem);
    }

    const isSameItem = activeItem === el;
    activeItem = el;
    el.classList.add('bg-white/5');

    if (isSameItem && audio.src) {
      // همون فایل از قبل لود شده، فقط seek کن
      if (audio.duration) {
        audio.currentTime = ratio * audio.duration;
      }
      if (audio.paused) audio.play();
      return;
    }

    audio.src = url;
    audio.load();

    if (ratio > 0) {
      // منتظر لود متادیتا می‌مونیم تا duration رو داشته باشیم
      pendingSeekItem = el;
      pendingSeekRatio = ratio;
    }

    audio.play().then(function () {
      const els = getEls(el);
      if (els.icon) els.icon.textContent = 'pause_circle';
    }).catch(function (err) {
      console.warn('Auto-play blocked:', err);
    });
  }

  // Toggle Play/Pause
  window.togglePlayPause = function () {
    if (!audio.src || !activeItem) return;
    const els = getEls(activeItem);
    if (audio.paused) {
      audio.play();
      if (els.icon) els.icon.textContent = 'pause_circle';
    } else {
      audio.pause();
      if (els.icon) els.icon.textContent = 'play_circle';
    }
  };

  // ── محاسبه‌ی نسبت کلیک/درگ روی نوار ──
  // نوار همیشه فیزیکی از چپ پر می‌شه (fill با left-0 ساخته شده)
  // پس بدون توجه به جهت صفحه (RTL/LTR) همیشه چپ-به-راست حساب می‌شه
  function calcRatio(clientX, bar) {
    const rect = bar.getBoundingClientRect();
    const ratio = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(1, ratio));
  }

  function updateBarVisual(bar, ratio) {
    const item = bar.closest('.podcast-item');
    if (!item) return;
    const els = getEls(item);
    if (els.fill) els.fill.style.width = (ratio * 100) + '%';
    if (item === activeItem && audio.duration) {
      if (els.current) els.current.textContent = fmt(ratio * audio.duration);
    }
  }

  // کلیک تکی روی نوار (بدون درگ) — روی هر آیتمی، فعال یا غیرفعال
  window.seekAudio = function (e, bar) {
    const item = bar.closest('.podcast-item');
    if (!item) return;
    const ratio = calcRatio(e.clientX, bar);

    if (item === activeItem) {
      if (audio.duration) {
        audio.currentTime = ratio * audio.duration;
      }
    } else {
      // آیتم غیرفعال: پخشش کن و بعد از لود متادیتا به این نقطه seek کن
      updateBarVisual(bar, ratio);
      activateItem(item, item.dataset.voiceUrl, ratio);
    }
  };

  // ── شروع درگ ──
  function startDrag(clientX, bar) {
    isDragging = true;
    dragBar = bar;
    const ratio = calcRatio(clientX, bar);
    updateBarVisual(bar, ratio);
  }

  // ── حین درگ ──
  function moveDrag(clientX) {
    if (!isDragging || !dragBar) return;
    const ratio = calcRatio(clientX, dragBar);
    updateBarVisual(dragBar, ratio);
  }

  // ── پایان درگ: اعمال واقعی روی صدا ──
  function endDrag(clientX) {
    if (!isDragging || !dragBar) return;
    const ratio = calcRatio(clientX, dragBar);
    const item = dragBar.closest('.podcast-item');

    if (item === activeItem) {
      if (audio.duration) {
        audio.currentTime = ratio * audio.duration;
      }
    } else if (item) {
      activateItem(item, item.dataset.voiceUrl, ratio);
    }

    isDragging = false;
    dragBar = null;
  }

  // Mouse events
  document.addEventListener('mousedown', function (e) {
    const bar = e.target.closest('.podcast-bar');
    if (!bar) return;
    e.preventDefault();
    e.stopPropagation();
    startDrag(e.clientX, bar);
  });

  document.addEventListener('mousemove', function (e) {
    if (isDragging) moveDrag(e.clientX);
  });

  document.addEventListener('mouseup', function (e) {
    if (isDragging) endDrag(e.clientX);
  });

  // Touch events (موبایل)
  document.addEventListener('touchstart', function (e) {
    const bar = e.target.closest('.podcast-bar');
    if (!bar) return;
    e.stopPropagation();
    startDrag(e.touches[0].clientX, bar);
  }, { passive: true });

  document.addEventListener('touchmove', function (e) {
    if (isDragging) {
      moveDrag(e.touches[0].clientX);
    }
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (isDragging) {
      const touch = e.changedTouches[0];
      endDrag(touch.clientX);
    }
  });
})();