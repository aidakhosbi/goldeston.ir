document.addEventListener('DOMContentLoaded', function () {

  const audio = document.getElementById('article-audio');

  if (!audio) return;

  const playBtn = document.getElementById('audio-play-btn');
  const playIcon = document.getElementById('audio-play-icon');

  const bar = document.getElementById('audio-bar');
  const fill = document.getElementById('audio-fill');

  const currentTimeEl = document.getElementById('audio-current-time');
  const durationEl = document.getElementById('audio-duration');

  if (!bar || !fill) return;

  let isDragging = false;

  // --------------------------------
  // Format Time
  // --------------------------------
  function formatTime(seconds) {
    if (!seconds || isNaN(seconds) || !isFinite(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const secondsPart = Math.floor(seconds % 60);
    return minutes + ':' + String(secondsPart).padStart(2, '0');
  }

  // --------------------------------
  // مدت زمان واقعی و قابل‌اعتماد صدا
  // بعضی فایل‌های mp3 (خصوصاً VBR بدون هدر duration درست) همیشه
  // audio.duration رو Infinity گزارش می‌دن، حتی بعد از تلاش برای اصلاحش.
  // چون Infinity هم truthy هست، چک ساده‌ی `if (audio.duration)` گولش رو
  // می‌خوره و باعث می‌شه currentTime روی Infinity ست بشه → ریست صدا به صفر.
  // این تابع اگه duration نامعتبر بود، از انتهای بازه‌ی واقعاً بافر شده
  // (audio.buffered) به‌عنوان جایگزینِ قابل‌اعتماد استفاده می‌کنه.
  // --------------------------------
  function getEffectiveDuration() {
    if (isFinite(audio.duration) && audio.duration > 0) {
      return audio.duration;
    }
    if (audio.buffered && audio.buffered.length > 0) {
      const end = audio.buffered.end(audio.buffered.length - 1);
      if (isFinite(end) && end > 0) return end;
    }
    return 0;
  }

  // --------------------------------
  // تلاش برای اصلاح duration نامعتبر (بهترین‌تلاش؛ دیگه بهش برای seek
  // تکیه نمی‌کنیم، فقط برای نمایش زیباتر عدد duration مفیده)
  // --------------------------------
  let fixingDuration = false;
  let fixQueue = [];

  function ensureFiniteDuration(callback) {
    if (isFinite(audio.duration) && audio.duration > 0) {
      callback();
      return;
    }
    fixQueue.push(callback);
    if (fixingDuration) return;
    fixingDuration = true;
    const onTimeUpdate = function () {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.currentTime = 0;
      fixingDuration = false;
      const queued = fixQueue;
      fixQueue = [];
      queued.forEach(function (cb) { cb(); });
    };
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.currentTime = 1e10;
  }

  // --------------------------------
  // Update Progress (visual only)
  // --------------------------------
  function updateProgress(percentage) {
    percentage = Math.max(0, Math.min(100, percentage));
    fill.style.width = percentage + '%';
  }

  // --------------------------------
  // محاسبه‌ی نسبت کلیک/درگ روی نوار
  // نوار همیشه فیزیکی از چپ پر می‌شه (fill با left-0 ساخته شده)
  // پس بدون توجه به جهت صفحه (RTL/LTR) همیشه چپ-به-راست حساب می‌شه
  // --------------------------------
  function getPercentage(clientX) {
    const rect = bar.getBoundingClientRect();
    const percentage = ((clientX - rect.left) / rect.width) * 100;
    return Math.max(0, Math.min(100, percentage));
  }

  // --------------------------------
  // Set Audio Position (فقط پیش‌نمایش بصری حین درگ)
  // --------------------------------
  function previewPosition(clientX) {
    const percentage = getPercentage(clientX);
    updateProgress(percentage);
    const dur = getEffectiveDuration();
    if (dur > 0) {
      currentTimeEl.textContent = formatTime((percentage / 100) * dur);
    }
    return percentage;
  }

  // --------------------------------
  // اعمال واقعی seek روی صدا — همیشه از getEffectiveDuration استفاده
  // می‌کنه، پس هیچ‌وقت currentTime روی Infinity ست نمی‌شه
  // --------------------------------
  function commitPosition(clientX) {
    const percentage = getPercentage(clientX);
    updateProgress(percentage);

    ensureFiniteDuration(function () {
      const dur = getEffectiveDuration();
      if (dur > 0) {
        const target = (percentage / 100) * dur;
        if (isFinite(target)) {
          audio.currentTime = target;
          currentTimeEl.textContent = formatTime(target);
        }
      }
    });
  }

  // --------------------------------
  // Play / Pause
  // --------------------------------
  playBtn.addEventListener('click', function () {
    if (audio.paused) {
      audio.play()
        .then(function () {
          playIcon.textContent = 'pause_circle';
        })
        .catch(function (error) {
          console.warn('Audio play error:', error);
        });
    } else {
      audio.pause();
    }
  });

  // --------------------------------
  // Duration
  // --------------------------------
  audio.addEventListener('loadedmetadata', function () {
    ensureFiniteDuration(function () {
      durationEl.textContent = formatTime(getEffectiveDuration());
    });
  });

  audio.addEventListener('durationchange', function () {
    if (!isDragging) {
      durationEl.textContent = formatTime(getEffectiveDuration());
    }
  });

  // --------------------------------
  // Time Update
  // --------------------------------
  audio.addEventListener('timeupdate', function () {
    if (isDragging) return;
    const dur = getEffectiveDuration();
    if (!dur) return;
    const percentage = (audio.currentTime / dur) * 100;
    updateProgress(percentage);
    currentTimeEl.textContent = formatTime(audio.currentTime);
  });

  // --------------------------------
  // Mouse Down → شروع درگ (یه کلیک ساده هم فقط یه mousedown+mouseup سریعه،
  // پس نیازی به listener جدا برای click نیست)
  // --------------------------------
  bar.addEventListener('mousedown', function (event) {
    event.preventDefault();
    isDragging = true;
    previewPosition(event.clientX);
  });

  document.addEventListener('mousemove', function (event) {
    if (!isDragging) return;
    previewPosition(event.clientX);
  });

  document.addEventListener('mouseup', function (event) {
    if (!isDragging) return;
    isDragging = false;
    commitPosition(event.clientX);
  });

  // --------------------------------
  // Touch Support - Mobile
  // --------------------------------
  bar.addEventListener('touchstart', function (event) {
    isDragging = true;
    previewPosition(event.touches[0].clientX);
  }, { passive: true });

  document.addEventListener('touchmove', function (event) {
    if (!isDragging) return;
    previewPosition(event.touches[0].clientX);
  }, { passive: true });

  document.addEventListener('touchend', function (event) {
    if (!isDragging) return;
    isDragging = false;
    const touch = event.changedTouches[0];
    commitPosition(touch.clientX);
  });

  // --------------------------------
  // Playing
  // --------------------------------
  audio.addEventListener('play', function () {
    playIcon.textContent = 'pause_circle';
  });

  // --------------------------------
  // Paused
  // --------------------------------
  audio.addEventListener('pause', function () {
    if (!audio.ended) {
      playIcon.textContent = 'play_circle';
    }
  });

  // --------------------------------
  // Ended
  // --------------------------------
  audio.addEventListener('ended', function () {
    playIcon.textContent = 'replay';
    updateProgress(100);
    currentTimeEl.textContent = formatTime(getEffectiveDuration());
  });

});