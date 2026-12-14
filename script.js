document.addEventListener('DOMContentLoaded', () => {
  const loginScreen = document.getElementById('login-screen');
  const bootScreen = document.getElementById('boot-screen');
  const shutdownScreen = document.getElementById('shutdown-screen');
  const mainScreen = document.getElementById('main-screen');
  const loginBtn = document.getElementById('loginBtn');
  const clockBtn = document.getElementById('clockBtn');

  const BOOT_DURATION = 2200;
  const SHUTDOWN_DURATION = 1800;

  // ---------- Reloj ----------
  function updateClock() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);

    let hours = now.getHours();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    const hh = String(hours).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');

    clockBtn.textContent = `${dd}/${mm}/${yy}  ${hh}:${min} ${ampm}`;
  }

  updateClock();
  setInterval(updateClock, 1000 * 30);

  // ---------- Transición entre pantallas ----------
  function switchScreen(from, to) {
    from.classList.add('fade-out');

    setTimeout(() => {
      from.hidden = true;
      from.classList.remove('fade-out');

      to.hidden = false;
      to.classList.add('fade-in');

      setTimeout(() => to.classList.remove('fade-in'), 600);
    }, 600);
  }

  // ---------- Sonido de arranque (sintetizado) ----------
  let muted = false;
  const muteBtn = document.getElementById('muteBtn');
  const muteIcon = document.getElementById('muteIcon');

  function playChime() {
    if (muted) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.15);
        gain.gain.linearRampToValueAtTime(0.18, now + i * 0.15 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.15 + 0.6);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.6);
      });
    } catch (e) { /* audio no disponible */ }
  }

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      muted = !muted;
      muteIcon.style.opacity = muted ? '0.45' : '1';
      muteBtn.title = muted ? 'Activar sonido' : 'Silenciar sonido';
    });
  }

  // ---------- Login / Boot / Shutdown ----------
  loginBtn.addEventListener('click', () => {
    playChime();
    switchScreen(loginScreen, bootScreen);

    setTimeout(() => {
      switchScreen(bootScreen, mainScreen);
    }, 600 + BOOT_DURATION);
  });

  const powerBtn = document.getElementById('powerBtn');
  if (powerBtn) {
    powerBtn.addEventListener('click', () => {
      closeNotifPanel();
      closeCalendar();
      closeApp();
      closeTikTok();
      switchScreen(mainScreen, shutdownScreen);

      setTimeout(() => {
        switchScreen(shutdownScreen, loginScreen);
      }, 600 + SHUTDOWN_DURATION);
    });
  }

  // ---------- Parallax del fondo ----------
  const bgLayer = document.getElementById('bgLayer');
  let targetX = 0, targetY = 0, curX = 0, curY = 0;

  window.addEventListener('mousemove', (e) => {
    const relX = e.clientX / window.innerWidth - 0.5;
    const relY = e.clientY / window.innerHeight - 0.5;
    targetX = relX * 26;
    targetY = relY * 18;
  });

  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null) return;
    targetX = Math.max(-20, Math.min(20, e.gamma));
    targetY = Math.max(-16, Math.min(16, (e.beta - 45) * 0.6));
  });

  function animateBg() {
    curX += (targetX - curX) * 0.06;
    curY += (targetY - curY) * 0.06;
    bgLayer.style.transform = `translate(${curX}px, ${curY}px)`;
    requestAnimationFrame(animateBg);
  }
  animateBg();

  // ---------- Panel de notificaciones ----------
  const notifBtn = document.getElementById('notifBtn');
  const notifPanel = document.getElementById('notifPanel');

  const latestFrame = document.getElementById('latestFrame');

  function closeNotifPanel() {
    if (!notifPanel || notifPanel.hidden) return;
    notifPanel.hidden = true;
    latestFrame.src = 'about:blank'; // detiene el video al cerrar
  }

  if (notifPanel) notifPanel.addEventListener('click', (e) => e.stopPropagation());

  if (notifBtn) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeCalendar();
      if (notifPanel.hidden) {
        notifPanel.hidden = false;
        latestFrame.src = latestFrame.dataset.src; // carga y reproduce el último video
      } else {
        closeNotifPanel();
      }
    });
  }

  // ---------- Mini calendario ----------
  const calendarPopup = document.getElementById('calendarPopup');

  function closeCalendar() {
    if (calendarPopup) calendarPopup.hidden = true;
  }

  function buildCalendar() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const monthNames = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let html = `<div class="cal-header">${monthNames[month]} ${year}</div><div class="cal-grid">`;
    ['D', 'L', 'M', 'M', 'J', 'V', 'S'].forEach((d) => {
      html += `<span class="cal-dow">${d}</span>`;
    });
    for (let i = 0; i < firstDay; i++) html += '<span></span>';
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = d === now.getDate();
      html += `<span class="${isToday ? 'cal-today' : ''}">${d}</span>`;
    }
    html += '</div>';
    calendarPopup.innerHTML = html;
  }

  if (clockBtn) {
    clockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeNotifPanel();
      if (calendarPopup.hidden) buildCalendar();
      calendarPopup.hidden = !calendarPopup.hidden;
    });
  }

  document.addEventListener('click', () => {
    closeNotifPanel();
    closeCalendar();
  });

  // ---------- Íconos de escritorio ----------
  const infoOverlay = document.getElementById('infoOverlay');
  const infoTitle = document.getElementById('infoTitle');
  const infoBody = document.getElementById('infoBody');
  const infoClose = document.getElementById('infoClose');

  document.querySelectorAll('.desktop-icon').forEach((icon) => {
    icon.addEventListener('click', () => {
      infoTitle.textContent = icon.dataset.title;
      infoBody.innerHTML = icon.dataset.content;
      infoOverlay.hidden = false;
    });
  });

  function closeInfo() {
    infoOverlay.hidden = true;
  }

  if (infoClose) infoClose.addEventListener('click', closeInfo);
  if (infoOverlay) {
    infoOverlay.addEventListener('click', (e) => {
      if (e.target === infoOverlay) closeInfo();
    });
  }
  // ---------- Ventana de app (redes sociales) ----------
  const appWindow = document.getElementById('appWindow');
  const appTitle = document.getElementById('appTitle');
  const appFrame = document.getElementById('appFrame');
  const appExternal = document.getElementById('appExternal');
  const appClose = document.getElementById('appClose');

  function closeApp() {
    appWindow.hidden = true;
    appFrame.src = 'about:blank';
  }

  document.querySelectorAll('.social-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (btn.hasAttribute('data-external')) return; // X y TikTok no permiten incrustarse: abren en pestaña nueva
      if (btn.hasAttribute('data-tiktok')) {
        e.preventDefault();
        e.stopPropagation();
        closeNotifPanel();
        closeCalendar();
        closeApp();
        openTikTok();
        return;
      }
      closeTikTok();
      e.preventDefault();
      e.stopPropagation();
      closeNotifPanel();
      closeCalendar();
      appTitle.textContent = btn.getAttribute('aria-label') || 'App';
      appExternal.href = btn.href;
      appFrame.src = btn.dataset.embed || btn.href;
      appWindow.hidden = false;
    });
  });

  if (appClose) appClose.addEventListener('click', closeApp);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !appWindow.hidden) closeApp();
  });
  // ---------- Ventana de TikTok (feed vertical) ----------
  // Pega aquí los enlaces de tus videos (completos, no los cortos vm.tiktok.com), en el orden que quieras
  const TIKTOK_VIDEOS = [
    'https://www.tiktok.com/@maxjhon22/video/7678455042071956757',
    'https://www.tiktok.com/@maxjhon22/video/7678159883350461717',
    'https://www.tiktok.com/@maxjhon22/video/7651045954971340053'
  ];

  const ttWindow = document.getElementById('ttWindow');
  const ttViewport = document.getElementById('ttViewport');
  const ttTrack = document.getElementById('ttTrack');
  const ttCounter = document.getElementById('ttCounter');
  const ttExternal = document.getElementById('ttExternal');
  const ttUp = document.getElementById('ttUp');
  const ttDown = document.getElementById('ttDown');
  const ttClose = document.getElementById('ttClose');
  const ttIds = TIKTOK_VIDEOS.map((u) => (u.match(/video\/(\d+)/) || [])[1]).filter(Boolean);
  let ttIndex = 0;
  let ttBuilt = false;
  let ttLocked = false;

  function buildTikTok() {
    if (ttBuilt) return;
    ttIds.forEach(() => {
      const slide = document.createElement('div');
      slide.className = 'tt-slide';
      const frame = document.createElement('iframe');
      frame.title = 'Video de TikTok';
      frame.allow = 'fullscreen';
      slide.appendChild(frame);
      ttTrack.appendChild(slide);
    });
    ttBuilt = true;
  }

  function ttShow(i) {
    if (!ttIds.length) return;
    ttIndex = Math.max(0, Math.min(ttIds.length - 1, i));
    ttTrack.style.transform = `translateY(-${ttIndex * 100}%)`;
    // Solo se cargan el video actual y el siguiente; el resto se descarga (así se detiene su audio)
    ttTrack.querySelectorAll('iframe').forEach((frame, n) => {
      const src = (n === ttIndex || n === ttIndex + 1)
        ? `https://www.tiktok.com/embed/v2/${ttIds[n]}`
        : 'about:blank';
      if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
    });
    ttCounter.textContent = `${ttIndex + 1} / ${ttIds.length}`;
    ttExternal.href = `https://www.tiktok.com/@maxjhon22/video/${ttIds[ttIndex]}`;
    ttUp.disabled = ttIndex === 0;
    ttDown.disabled = ttIndex === ttIds.length - 1;
  }

  function ttStep(dir) {
    if (ttLocked) return;
    const target = ttIndex + dir;
    if (target < 0 || target > ttIds.length - 1) return;
    ttLocked = true;
    ttShow(target);
    setTimeout(() => { ttLocked = false; }, 450);
  }

  function openTikTok() {
    buildTikTok();
    ttWindow.hidden = false;
    ttShow(ttIndex);
  }

  function closeTikTok() {
    if (!ttWindow || ttWindow.hidden) return;
    ttWindow.hidden = true;
    ttTrack.querySelectorAll('iframe').forEach((f) => f.setAttribute('src', 'about:blank'));
  }

  if (ttClose) ttClose.addEventListener('click', closeTikTok);
  if (ttUp) ttUp.addEventListener('click', () => ttStep(-1));
  if (ttDown) ttDown.addEventListener('click', () => ttStep(1));

  // Deslizar: rueda del mouse y gesto táctil (en las franjas laterales; el video captura sus propios gestos)
  ttViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    ttStep(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  let ttTouchY = null;
  ttViewport.addEventListener('touchstart', (e) => { ttTouchY = e.touches[0].clientY; }, { passive: true });
  ttViewport.addEventListener('touchend', (e) => {
    if (ttTouchY === null) return;
    const dy = ttTouchY - e.changedTouches[0].clientY;
    ttTouchY = null;
    if (Math.abs(dy) > 40) ttStep(dy > 0 ? 1 : -1);
  });

  document.addEventListener('keydown', (e) => {
    if (ttWindow.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); ttStep(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); ttStep(-1); }
    else if (e.key === 'Escape') closeTikTok();
  });
});
