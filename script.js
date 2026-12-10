'use strict';

// ============================================================================
// Конфигурация Telegram Bot API
// Вставьте реальный токен бота и ваш Chat ID, чтобы заявки отправлялись в Telegram.
// ============================================================================
const TG_BOT_TOKEN = 'YOUR_BOT_TOKEN';
const TG_CHAT_ID = 'YOUR_CHAT_ID';
const TG_DIRECT_USERNAME = 'your_telegram';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchDevice = () =>
  window.matchMedia('(hover: none)').matches || window.innerWidth < 960;

document.addEventListener('DOMContentLoaded', () => {
  initHeroGaze();
  initAmbientParticles();
  initParticlePortals();
  initTelegramModal();
});

// ============================================================================
// 1. Персонаж в маске: интро + поворот головы за курсором
// ============================================================================
function initHeroGaze() {
  const scene = document.getElementById('scene');
  const stage = document.getElementById('hero-stage');
  const imgLeft = document.getElementById('hero-img-left');
  const imgCenter = document.getElementById('hero-img-center');
  const imgRight = document.getElementById('hero-img-right');
  const vidLeftToCenter = document.getElementById('hero-vid-left-center');
  const vidCenterToRight = document.getElementById('hero-vid-center-right');
  const fallbackVisor = document.getElementById('hero-fallback-visor');

  if (!scene || !stage || !imgLeft || !imgCenter || !imgRight) return;

  const stills = { left: imgLeft, center: imgCenter, right: imgRight };
  let failedImages = 0;
  Object.values(stills).forEach((img) => {
    img.addEventListener('error', () => {
      failedImages += 1;
      img.style.display = 'none';
      if (failedImages >= 3 && fallbackVisor) {
        fallbackVisor.hidden = false;
      }
    });
  });

  let currentZone = 'center';
  let introDone = false;
  let isPlayingVideo = false;
  let pendingZone = null;

  const setActiveStill = (zone) => {
    Object.entries(stills).forEach(([key, el]) => {
      el.classList.toggle('is-active', key === zone);
    });
    currentZone = zone;
  };

  const stopAllVideos = () => {
    [vidLeftToCenter, vidCenterToRight].forEach((vid) => {
      if (!vid) return;
      vid.classList.remove('is-active');
      try {
        vid.pause();
      } catch (_) {}
    });
    isPlayingVideo = false;
  };

  const playTransitionVideo = (videoEl, targetZone, onDone) => {
    if (!videoEl || prefersReducedMotion) {
      setActiveStill(targetZone);
      if (onDone) onDone();
      return;
    }

    stopAllVideos();
    isPlayingVideo = true;
    setActiveStill(targetZone);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      videoEl.removeEventListener('ended', finish);
      videoEl.removeEventListener('error', finish);
      videoEl.classList.remove('is-active');
      isPlayingVideo = false;
      setActiveStill(targetZone);
      if (onDone) onDone();
    };

    videoEl.addEventListener('ended', finish);
    videoEl.addEventListener('error', finish);

    try {
      videoEl.currentTime = 0;
      videoEl.classList.add('is-active');
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => finish());
      }
    } catch (_) {
      finish();
    }
  };

  const goToZone = (targetZone) => {
    if (!introDone) return;
    if (isTouchDevice()) {
      setActiveStill('center');
      return;
    }
    if (targetZone === currentZone && !isPlayingVideo) return;

    if (isPlayingVideo) {
      pendingZone = targetZone;
      return;
    }

    const fromZone = currentZone;
    const consumePending = () => {
      if (pendingZone && pendingZone !== currentZone) {
        const next = pendingZone;
        pendingZone = null;
        goToZone(next);
      } else {
        pendingZone = null;
      }
    };

    if (fromZone === 'center' && targetZone === 'right') {
      playTransitionVideo(vidCenterToRight, 'right', consumePending);
    } else if (fromZone === 'left' && targetZone === 'center') {
      playTransitionVideo(vidLeftToCenter, 'center', consumePending);
    } else {
      setActiveStill(targetZone);
    }
  };

  if (prefersReducedMotion || !vidLeftToCenter) {
    setActiveStill('center');
    introDone = true;
  } else {
    setActiveStill('left');
    playTransitionVideo(vidLeftToCenter, 'center', () => {
      introDone = true;
      if (pendingZone) {
        const next = pendingZone;
        pendingZone = null;
        goToZone(next);
      }
    });

    setTimeout(() => {
      if (!introDone) {
        stopAllVideos();
        setActiveStill('center');
        introDone = true;
      }
    }, 4500);
  }

  scene.addEventListener('mousemove', (e) => {
    if (isTouchDevice()) return;
    const rect = scene.getBoundingClientRect();
    const ratioX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    let zone = 'center';
    if (ratioX < 0.35) zone = 'left';
    else if (ratioX > 0.65) zone = 'right';

    if (!introDone) {
      pendingZone = zone;
      return;
    }
    goToZone(zone);
  });

  scene.addEventListener('mouseleave', () => {
    if (!isTouchDevice() && introDone) {
      goToZone('center');
    }
  });
}

// ============================================================================
// 2. Фоновые летающие частицы по всему экрану
// ============================================================================
function initAmbientParticles() {
  const canvas = document.getElementById('ambient-particles-canvas');
  const scene = document.getElementById('scene');
  if (!canvas || !scene || prefersReducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = scene.clientWidth;
    height = scene.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  const particles = Array.from({ length: 34 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1 + Math.random() * 1.9,
    vy: -(0.16 + Math.random() * 0.34),
    vx: (Math.random() - 0.5) * 0.24,
    alpha: 0.2 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
  }));

  const loop = () => {
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += 0.018;
      p.x += p.vx + Math.sin(p.phase) * 0.14;
      p.y += p.vy;

      if (p.y < -12) {
        p.y = height + 12;
        p.x = Math.random() * width;
      }
      if (p.x < -12) p.x = width + 12;
      if (p.x > width + 12) p.x = -12;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 229, 255, ${p.alpha})`;
      ctx.shadowColor = 'rgba(0, 229, 255, 0.65)';
      ctx.shadowBlur = 8;
      ctx.fill();
    }

    requestAnimationFrame(loop);
  };

  loop();
}

// ============================================================================
// 3. Интерактивные облака частиц -> проявление скринов сайтов при наведении
// ============================================================================
function initParticlePortals() {
  const portals = document.querySelectorAll('.particle-portal');
  if (!portals.length) return;

  portals.forEach((portal) => {
    const canvas = portal.querySelector('.portal-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || 360;
    let height = canvas.clientHeight || 280;
    let mode = 'idle'; // 'idle' | 'bursting' | 'revealed' | 'gathering'
    let burstElapsed = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = null;

    const COUNT = 76;
    const colors = ['#00E5FF', '#38BDF8'];

    const makeHome = () => {
      const padX = Math.max(24, width * 0.14);
      const padY = Math.max(24, height * 0.14);
      return {
        x: padX + Math.random() * Math.max(width - padX * 2, 40),
        y: padY + Math.random() * Math.max(height - padY * 2, 40),
      };
    };

    const particles = Array.from({ length: COUNT }, () => {
      const home = makeHome();
      return {
        x: home.x,
        y: home.y,
        prevX: home.x,
        prevY: home.y,
        homeX: home.x,
        homeY: home.y,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: 1.5 + Math.random() * 2.1,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
      };
    });

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles.forEach((p) => {
        const home = makeHome();
        p.homeX = home.x;
        p.homeY = home.y;
        if (mode === 'idle') {
          p.x = p.homeX;
          p.y = p.homeY;
        }
      });
    };

    resizeCanvas();
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resizeCanvas()).observe(portal);
    }

    const reveal = (originX, originY) => {
      if (mode === 'revealed' || mode === 'bursting') return;
      portal.classList.remove('is-leaving');
      portal.classList.add('is-revealed');

      if (prefersReducedMotion) {
        mode = 'revealed';
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const cx = typeof originX === 'number' ? originX : width * 0.5;
      const cy = typeof originY === 'number' ? originY : height * 0.5;

      particles.forEach((p) => {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const impulse = 5 + Math.random() * 8;
        p.vx = (dx / dist) * impulse + (Math.random() - 0.5) * 2.4;
        p.vy = (dy / dist) * impulse + (Math.random() - 0.5) * 2.4;
        p.prevX = p.x;
        p.prevY = p.y;
      });

      mode = 'bursting';
      burstElapsed = 0;
      startLoop();
    };

    const conceal = () => {
      if (mode === 'idle' || mode === 'gathering') return;
      portal.classList.add('is-leaving');
      portal.classList.remove('is-revealed');

      if (prefersReducedMotion) {
        mode = 'idle';
        portal.classList.remove('is-leaving');
        return;
      }

      particles.forEach((p) => {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
          p.x = Math.random() * width;
          p.y = -6;
        } else if (edge === 1) {
          p.x = width + 6;
          p.y = Math.random() * height;
        } else if (edge === 2) {
          p.x = Math.random() * width;
          p.y = height + 6;
        } else {
          p.x = -6;
          p.y = Math.random() * height;
        }
        p.prevX = p.x;
        p.prevY = p.y;
        p.vx = 0;
        p.vy = 0;
      });

      mode = 'gathering';
      startLoop();
    };

    portal.addEventListener('mouseenter', (e) => {
      if (isTouchDevice()) return;
      const rect = canvas.getBoundingClientRect();
      reveal(e.clientX - rect.left, e.clientY - rect.top);
    });

    portal.addEventListener('mousemove', (e) => {
      if (isTouchDevice()) return;
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    });

    portal.addEventListener('mouseleave', () => {
      pointerX = -9999;
      pointerY = -9999;
      if (!isTouchDevice()) conceal();
    });

    // На телефонах и планшетах — раскрытие/скрытие по тапу
    portal.addEventListener('click', (e) => {
      if (!isTouchDevice()) return;
      const rect = canvas.getBoundingClientRect();
      if (portal.classList.contains('is-revealed')) {
        conceal();
      } else {
        reveal(e.clientX - rect.left, e.clientY - rect.top);
      }
    });

    portal.addEventListener('focusin', () => {
      if (!isTouchDevice()) reveal(null, null);
    });

    portal.addEventListener('focusout', (e) => {
      if (!isTouchDevice() && !portal.contains(e.relatedTarget)) {
        conceal();
      }
    });

    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (mode === 'revealed') {
        ctx.clearRect(0, 0, width, height);
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      if (mode === 'bursting') {
        burstElapsed += dt;
        const fade = Math.max(0, 1 - burstElapsed / 0.42);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.prevX = p.x;
          p.prevY = p.y;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.95;
          p.vy *= 0.95;

          ctx.save();
          ctx.globalAlpha = p.alpha * fade;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.8;
          ctx.shadowColor = '#00E5FF';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (burstElapsed >= 0.42) {
          mode = 'revealed';
          ctx.clearRect(0, 0, width, height);
          rafId = null;
          return;
        }
      } else if (mode === 'gathering') {
        let settled = 0;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += (p.homeX - p.x) * 0.14;
          p.y += (p.homeY - p.y) * 0.14;
          if (Math.hypot(p.homeX - p.x, p.homeY - p.y) < 3) settled += 1;

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#00E5FF';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (settled >= particles.length * 0.85) {
          mode = 'idle';
          portal.classList.remove('is-leaving');
        }
      } else {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.phase += p.speed;
          const targetX = p.homeX + Math.cos(p.phase) * 10;
          const targetY = p.homeY + Math.sin(p.phase * 1.15) * 10;

          p.vx += (targetX - p.x) * 0.025;
          p.vy += (targetY - p.y) * 0.025;

          const mdx = pointerX - p.x;
          const mdy = pointerY - p.y;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < 120 && mDist > 1) {
            const pull = ((120 - mDist) / 120) * 0.65;
            p.vx += (mdx / mDist) * pull;
            p.vy += (mdy / mDist) * pull;
          }

          p.vx *= 0.88;
          p.vy *= 0.88;
          p.x += p.vx;
          p.y += p.vy;

          const twinkle = 0.68 + Math.sin(p.phase * 2) * 0.32;
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.shadowColor = '#00E5FF';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };

    if (prefersReducedMotion) {
      step(performance.now());
      cancelAnimationFrame(rafId);
      rafId = null;
    } else {
      startLoop();
    }
  });
}

// ============================================================================
// 4. Модальное окно и отправка заявки в Telegram
// ============================================================================
function initTelegramModal() {
  const modal = document.getElementById('tg-modal');
  const openBtn = document.getElementById('open-tg-modal-btn');
  const closeBtn = document.getElementById('close-tg-modal-btn');
  const doneBtn = document.getElementById('done-tg-modal-btn');
  const formView = document.getElementById('tg-modal-form-view');
  const successView = document.getElementById('tg-modal-success-view');
  const form = document.getElementById('lead-form');
  const nameInput = document.getElementById('lead-name');
  const contactInput = document.getElementById('lead-contact');
  const taskInput = document.getElementById('lead-task');
  const errorBox = document.getElementById('form-error');
  const submitBtn = document.getElementById('lead-submit-btn');
  const directLink = document.getElementById('direct-tg-link');

  if (directLink && TG_DIRECT_USERNAME) {
    directLink.href = `https://t.me/${TG_DIRECT_USERNAME.replace(/^@/, '')}`;
  }

  if (!modal || !openBtn || !form) return;

  const openModal = () => {
    if (formView) formView.hidden = false;
    if (successView) successView.hidden = true;
    if (errorBox) errorBox.hidden = true;
    modal.hidden = false;
    setTimeout(() => {
      if (nameInput) nameInput.focus();
    }, 60);
  };

  const closeModal = () => {
    modal.hidden = true;
  };

  openBtn.addEventListener('click', openModal);
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (doneBtn) doneBtn.addEventListener('click', closeModal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  const showError = (msg) => {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorBox) errorBox.hidden = true;

    const name = nameInput ? nameInput.value.trim() : '';
    const contact = contactInput ? contactInput.value.trim() : '';
    const task = taskInput ? taskInput.value.trim() : '';

    if (name.length < 2) {
      showError('Укажите, пожалуйста, ваше имя.');
      if (nameInput) nameInput.focus();
      return;
    }

    if (contact.length < 3) {
      showError('Укажите Telegram (@username) или телефон для связи.');
      if (contactInput) contactInput.focus();
      return;
    }

    const lines = [
      '🚀 <b>Новая заявка с сайта VISOR.DEV</b>',
      `👤 <b>Имя:</b> ${escapeHtml(name)}`,
      `📱 <b>Контакт:</b> ${escapeHtml(contact)}`,
    ];
    if (task) {
      lines.push(`📝 <b>Задача:</b> ${escapeHtml(task)}`);
    }

    const origHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправка...';
    }

    try {
      await sendLeadToTelegram(lines.join('\n'));
      form.reset();
      if (formView) formView.hidden = true;
      if (successView) successView.hidden = false;
    } catch (err) {
      console.error('Ошибка отправки в Telegram:', err);
      showError('Не удалось отправить заявку. Попробуйте написать напрямую по ссылке ниже.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    }
  });
}

async function sendLeadToTelegram(messageHtml) {
  const isDefaultConfig =
    !TG_BOT_TOKEN ||
    TG_BOT_TOKEN === 'YOUR_BOT_TOKEN' ||
    !TG_CHAT_ID ||
    TG_CHAT_ID === 'YOUR_CHAT_ID';

  if (isDefaultConfig) {
    console.info('[Telegram Demo Mode] Сообщение готово к отправке:\n' + messageHtml.replace(/<[^>]+>/g, ''));
    await new Promise((resolve) => setTimeout(resolve, 420));
    return { ok: true, simulated: true };
  }

  const endpoint = `https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: TG_CHAT_ID,
      text: messageHtml,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Telegram API HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.description || 'Telegram API returned ok=false');
  }
  return result;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
