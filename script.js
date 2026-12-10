'use strict';

// ============================================================================
// Конфигурация Telegram Bot API
// Вставьте реальный токен бота и ваш Chat ID, чтобы заявки отправлялись в Telegram.
// ============================================================================
const TG_BOT_TOKEN = 'YOUR_BOT_TOKEN';
const TG_CHAT_ID = 'YOUR_CHAT_ID';
const TG_DIRECT_USERNAME = 'your_telegram';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouchOnlyDevice = () =>
  window.matchMedia('(hover: none)').matches || window.innerWidth < 768;

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initHeroGaze();
  initHeroParticles();
  initCaseParticles();
  initCaseFilters();
  initTelegramDemo();
  initModals();
  initScrollReveal();
  initLeadForm();
});

// ============================================================================
// 1. Sticky Header, Active Section Tracking & Mobile Drawer
// ============================================================================
function initHeader() {
  const header = document.getElementById('site-header');
  const burgerBtn = document.getElementById('burger-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const navLinks = document.querySelectorAll('.nav-link');
  const footerDirectLink = document.getElementById('footer-tg-direct');

  if (footerDirectLink && TG_DIRECT_USERNAME) {
    footerDirectLink.href = `https://t.me/${TG_DIRECT_USERNAME.replace(/^@/, '')}`;
  }

  const updateScrollHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', updateScrollHeader, { passive: true });
  updateScrollHeader();

  if (burgerBtn && mobileDrawer) {
    const closeDrawer = () => {
      burgerBtn.setAttribute('aria-expanded', 'false');
      mobileDrawer.hidden = true;
    };

    burgerBtn.addEventListener('click', () => {
      const expanded = burgerBtn.getAttribute('aria-expanded') === 'true';
      burgerBtn.setAttribute('aria-expanded', String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
  }

  const sectionIds = ['cases', 'telegram', 'services', 'about'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }
}

// ============================================================================
// 2. Hero Gaze State Machine & Fallback Handling
// ============================================================================
function initHeroGaze() {
  const hero = document.getElementById('hero');
  const stage = document.getElementById('hero-stage');
  const imgLeft = document.getElementById('hero-img-left');
  const imgCenter = document.getElementById('hero-img-center');
  const imgRight = document.getElementById('hero-img-right');
  const vidLeftToCenter = document.getElementById('hero-vid-left-center');
  const vidCenterToRight = document.getElementById('hero-vid-center-right');
  const fallbackVisor = document.getElementById('hero-fallback-visor');

  if (!hero || !stage || !imgLeft || !imgCenter || !imgRight) return;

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
  let activeVideo = null;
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
    activeVideo = null;
  };

  const playTransitionVideo = (videoEl, targetZone, onDone) => {
    if (!videoEl || prefersReducedMotion) {
      setActiveStill(targetZone);
      if (onDone) onDone();
      return;
    }

    stopAllVideos();
    isPlayingVideo = true;
    activeVideo = videoEl;

    // Держим целевой кадр под видео, чтобы при скрытии видео не было мигания черным
    setActiveStill(targetZone);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      videoEl.removeEventListener('ended', finish);
      videoEl.removeEventListener('error', finish);
      videoEl.classList.remove('is-active');
      isPlayingVideo = false;
      activeVideo = null;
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
    if (isTouchOnlyDevice()) {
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
      // Обратные и кросс-переходы через плавный CSS crossfade
      setActiveStill(targetZone);
    }
  };

  // Intro: проигрываем anim-left-to-center.mp4 при загрузке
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

    // Страховочный таймер на случай зависания видео в фоновой вкладке
    setTimeout(() => {
      if (!introDone) {
        stopAllVideos();
        setActiveStill('center');
        introDone = true;
      }
    }, 4500);
  }

  // Интерактивное слежение за курсором (3 зоны: 0-35%, 35-65%, 65-100%)
  hero.addEventListener('mousemove', (e) => {
    if (isTouchOnlyDevice()) return;
    const rect = hero.getBoundingClientRect();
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

  hero.addEventListener('mouseleave', () => {
    if (!isTouchOnlyDevice() && introDone) {
      goToZone('center');
    }
  });

  // Легкий параллакс на мобильных устройствах при скролле
  let parallaxTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!isTouchOnlyDevice() || prefersReducedMotion) return;
      if (parallaxTicking) return;
      parallaxTicking = true;
      requestAnimationFrame(() => {
        const offset = Math.min(window.scrollY * 0.12, 48);
        stage.style.transform = `translate3d(-50%, ${offset}px, 0)`;
        parallaxTicking = false;
      });
    },
    { passive: true }
  );
}

// ============================================================================
// 3. Hero Canvas Dust Motes (25-30 полупрозрачных голубых пылинок)
// ============================================================================
function initHeroParticles() {
  const canvas = document.getElementById('hero-particles-canvas');
  const hero = document.getElementById('hero');
  if (!canvas || !hero || prefersReducedMotion) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let isVisible = true;
  let rafId = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  const count = 28;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1 + Math.random() * 1.8,
    vy: -(0.18 + Math.random() * 0.35),
    vx: (Math.random() - 0.5) * 0.22,
    alpha: 0.22 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2,
  }));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !rafId) loop();
      },
      { threshold: 0.05 }
    );
    io.observe(hero);
  }

  const loop = () => {
    if (!isVisible) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.phase += 0.018;
      p.x += p.vx + Math.sin(p.phase) * 0.14;
      p.y += p.vy;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 229, 255, ${p.alpha})`;
      ctx.shadowColor = 'rgba(0, 229, 255, 0.65)';
      ctx.shadowBlur = 8;
      ctx.fill();
    }

    rafId = requestAnimationFrame(loop);
  };

  loop();
}

// ============================================================================
// 4. Cases Materialization From Particle Swarm (.case-slot)
// ============================================================================
function initCaseParticles() {
  const slots = document.querySelectorAll('.case-slot');
  if (!slots.length) return;

  const mobileRevealObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!isTouchOnlyDevice()) return;
              const ctrl = entry.target._particleController;
              if (!ctrl) return;
              if (entry.isIntersecting && !ctrl.isRevealed()) {
                ctrl.reveal(null, null);
              }
            });
          },
          { threshold: 0.55 }
        )
      : null;

  slots.forEach((slot) => {
    const canvas = slot.querySelector('.case-particles-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = slot.clientWidth || 520;
    let height = slot.clientHeight || 520;
    let mode = 'idle'; // 'idle' | 'bursting' | 'revealed' | 'gathering'
    let burstElapsed = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let inViewport = false;
    let rafId = null;

    const PARTICLE_COUNT = 82;
    const colors = ['#00E5FF', '#38BDF8'];

    const createParticle = () => {
      const marginX = width * 0.14;
      const marginY = height * 0.14;
      const homeX = marginX + Math.random() * Math.max(width - marginX * 2, 40);
      const homeY = marginY + Math.random() * Math.max(height - marginY * 2, 40);
      return {
        x: homeX,
        y: homeY,
        prevX: homeX,
        prevY: homeY,
        homeX,
        homeY,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        size: 1.5 + Math.random() * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
      };
    };

    const particles = Array.from({ length: PARTICLE_COUNT }, createParticle);

    const reassignHomes = () => {
      const marginX = width * 0.14;
      const marginY = height * 0.14;
      particles.forEach((p) => {
        p.homeX = marginX + Math.random() * Math.max(width - marginX * 2, 40);
        p.homeY = marginY + Math.random() * Math.max(height - marginY * 2, 40);
        if (mode === 'idle') {
          p.x = p.homeX;
          p.y = p.homeY;
        }
      });
    };

    const resizeCanvas = () => {
      const rect = slot.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      reassignHomes();
    };

    resizeCanvas();
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(slot);
    }

    const reveal = (originX, originY) => {
      if (mode === 'revealed' || mode === 'bursting') return;
      slot.classList.remove('is-leaving');
      slot.classList.add('is-revealed');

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
        const impulse = 5.5 + Math.random() * 8.5;
        p.vx = (dx / dist) * impulse + (Math.random() - 0.5) * 2.5;
        p.vy = (dy / dist) * impulse + (Math.random() - 0.5) * 2.5;
        p.prevX = p.x;
        p.prevY = p.y;
      });

      mode = 'bursting';
      burstElapsed = 0;
      startLoop();
    };

    const conceal = () => {
      if (mode === 'idle' || mode === 'gathering') return;
      slot.classList.add('is-leaving');
      slot.classList.remove('is-revealed');

      if (prefersReducedMotion) {
        mode = 'idle';
        slot.classList.remove('is-leaving');
        return;
      }

      particles.forEach((p) => {
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
          p.x = Math.random() * width;
          p.y = -8;
        } else if (edge === 1) {
          p.x = width + 8;
          p.y = Math.random() * height;
        } else if (edge === 2) {
          p.x = Math.random() * width;
          p.y = height + 8;
        } else {
          p.x = -8;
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

    slot._particleController = {
      reveal,
      conceal,
      resize: resizeCanvas,
      isRevealed: () => mode === 'revealed' || mode === 'bursting',
    };

    slot.addEventListener('mouseenter', (e) => {
      if (isTouchOnlyDevice()) return;
      const rect = slot.getBoundingClientRect();
      reveal(e.clientX - rect.left, e.clientY - rect.top);
    });

    slot.addEventListener('mousemove', (e) => {
      if (isTouchOnlyDevice()) return;
      const rect = slot.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    });

    slot.addEventListener('mouseleave', () => {
      pointerX = -9999;
      pointerY = -9999;
      if (isTouchOnlyDevice()) return;
      conceal();
    });

    slot.addEventListener('focusin', () => {
      if (!isTouchOnlyDevice()) reveal(null, null);
    });

    slot.addEventListener('focusout', (e) => {
      if (!isTouchOnlyDevice() && !slot.contains(e.relatedTarget)) {
        conceal();
      }
    });

    if (mobileRevealObserver) {
      mobileRevealObserver.observe(slot);
    }

    if ('IntersectionObserver' in window) {
      const visObserver = new IntersectionObserver(
        ([entry]) => {
          inViewport = entry.isIntersecting;
          if (inViewport) {
            startLoop();
          }
        },
        { threshold: 0.05 }
      );
      visObserver.observe(slot);
    } else {
      inViewport = true;
    }

    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!inViewport && mode === 'idle') {
        rafId = null;
        return;
      }

      if (mode === 'revealed') {
        ctx.clearRect(0, 0, width, height);
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      if (mode === 'bursting') {
        burstElapsed += dt;
        const fade = Math.max(0, 1 - burstElapsed / 0.45);

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.prevX = p.x;
          p.prevY = p.y;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.96;
          p.vy *= 0.96;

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

        if (burstElapsed >= 0.45) {
          mode = 'revealed';
          ctx.clearRect(0, 0, width, height);
          rafId = null;
          return;
        }
      } else if (mode === 'gathering') {
        let settledCount = 0;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += (p.homeX - p.x) * 0.14;
          p.y += (p.homeY - p.y) * 0.14;
          if (Math.hypot(p.homeX - p.x, p.homeY - p.y) < 3) {
            settledCount += 1;
          }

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

        if (settledCount >= particles.length * 0.85) {
          mode = 'idle';
          slot.classList.remove('is-leaving');
        }
      } else {
        // Idle magnetic silhouette state
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.phase += p.speed;
          const targetX = p.homeX + Math.cos(p.phase) * 9;
          const targetY = p.homeY + Math.sin(p.phase * 1.15) * 9;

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

    // Начальный кадр (и постоянный цикл в зоне видимости)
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
// 5. Фильтр категорий в секции кейсов
// ============================================================================
function initCaseFilters() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const slots = document.querySelectorAll('.case-slot');
  if (!filterBtns.length || !slots.length) return;

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const category = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      slots.forEach((slot) => {
        const match = category === 'all' || slot.dataset.category === category;
        slot.classList.toggle('is-hidden-filter', !match);
        if (match && slot._particleController) {
          requestAnimationFrame(() => slot._particleController.resize());
        }
      });
    });
  });
}

// ============================================================================
// 6. Интерактивный блок «Как работает интеграция с Telegram»
// ============================================================================
function initTelegramDemo() {
  const nicheBtns = document.querySelectorAll('.niche-btn');
  const nicheLabel = document.getElementById('sim-niche-label');
  const serviceLabel = document.getElementById('sim-service-label');
  const clientLabel = document.getElementById('sim-client-label');
  const sendBtn = document.getElementById('send-test-lead-btn');
  const latencyEl = document.getElementById('sim-latency');
  const tgWindow = document.getElementById('tg-window');
  const chatBox = document.getElementById('tg-chat-messages');
  const statusEl = document.getElementById('tg-bot-status');

  if (!nicheBtns.length || !sendBtn || !chatBox) return;

  const scenarios = {
    construction: {
      niche: 'Строительство (Каркасный дом 110 м²)',
      service: 'Квиз: Свайный фундамент, сдача осень (3 120 000 ₽)',
      client: 'Дмитрий | +7 (921) 440-18-90',
      tgLink: 't.me/+79214401890',
    },
    food: {
      niche: 'Доставка стритфуда (МЯСО & БУЛКА)',
      service: '2× Double Smash + Комбо, скидка -20% (1 160 ₽)',
      client: 'Мария | +7 (916) 780-22-14',
      tgLink: 't.me/+79167802214',
    },
    auto: {
      niche: 'Автодетейлинг (Кроссовер)',
      service: 'Полировка + 2 слоя керамики (39 000 ₽)',
      client: 'Александр | +7 (999) 123-45-67',
      tgLink: 't.me/+79991234567',
    },
  };

  let activeNiche = 'auto';

  const updatePreview = (key) => {
    const data = scenarios[key];
    if (!data) return;
    activeNiche = key;
    if (nicheLabel) nicheLabel.textContent = data.niche;
    if (serviceLabel) serviceLabel.textContent = data.service;
    if (clientLabel) clientLabel.textContent = data.client;
  };

  nicheBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      nicheBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updatePreview(btn.dataset.niche);
    });
  });

  sendBtn.addEventListener('click', () => {
    const data = scenarios[activeNiche];
    if (!data) return;

    sendBtn.disabled = true;
    if (statusEl) statusEl.textContent = 'receiving payload...';
    if (tgWindow) tgWindow.classList.add('is-receiving');

    setTimeout(() => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const msgEl = document.createElement('div');
      msgEl.className = 'tg-message tg-msg-lead is-fresh';
      msgEl.innerHTML = `
        <div class="tg-msg-text">
          <div class="tg-msg-lead-title">🔥 <strong>Новая заявка с сайта!</strong></div>
          <div><strong>Ниша:</strong> ${escapeHtml(data.niche)}</div>
          <div><strong>Услуга:</strong> ${escapeHtml(data.service)}</div>
          <div><strong>Клиент:</strong> ${escapeHtml(data.client)}</div>
          <div><strong>Быстрый ответ:</strong> <a href="https://${escapeHtml(data.tgLink)}" target="_blank" rel="noopener noreferrer" class="tg-inline-link">${escapeHtml(data.tgLink)}</a></div>
        </div>
        <div class="tg-msg-footer">
          <span class="tg-msg-time">${timeStr}</span>
          <span class="tg-checks" aria-hidden="true">✓✓</span>
        </div>
      `;

      chatBox.appendChild(msgEl);
      chatBox.scrollTo({ top: chatBox.scrollHeight, behavior: 'smooth' });

      if (latencyEl) {
        const ms = 320 + Math.floor(Math.random() * 140);
        latencyEl.textContent = `Доставлено в Telegram за ${ms} мс`;
      }
      if (statusEl) statusEl.textContent = 'online • webhook active';
      sendBtn.disabled = false;

      setTimeout(() => {
        if (tgWindow) tgWindow.classList.remove('is-receiving');
      }, 650);
    }, 260);
  });
}

// ============================================================================
// 7. Модальные окна и быстрый переход к форме заявки
// ============================================================================
function initModals() {
  const demoModal = document.getElementById('demo-modal');
  const demoTitle = document.getElementById('demo-modal-title');
  const demoSimilarBtn = document.getElementById('demo-modal-similar-btn');
  const successModal = document.getElementById('success-modal');

  let demoContextTask = 'Лендинг под ключ';
  let demoContextCase = '';

  const openModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
  };

  const closeModal = (modalEl) => {
    if (!modalEl) return;
    modalEl.hidden = true;
    document.body.style.overflow = '';
  };

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.closeModal);
      closeModal(target);
    });
  });

  [demoModal, successModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(demoModal);
      closeModal(successModal);
    }
  });

  document.querySelectorAll('.js-open-demo').forEach((btn) => {
    btn.addEventListener('click', () => {
      demoContextTask = btn.dataset.task || 'Лендинг под ключ';
      demoContextCase = btn.dataset.case || '';
      if (demoTitle) {
        demoTitle.textContent = btn.dataset.demoTitle || 'Демо-версия проекта';
      }
      openModal(demoModal);
    });
  });

  if (demoSimilarBtn) {
    demoSimilarBtn.addEventListener('click', () => {
      closeModal(demoModal);
      prefillContactForm(demoContextTask, demoContextCase);
    });
  }

  document.querySelectorAll('.js-want-similar').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefillContactForm(btn.dataset.task, btn.dataset.case);
    });
  });

  document.querySelectorAll('.js-select-service').forEach((btn) => {
    btn.addEventListener('click', () => {
      prefillContactForm(btn.dataset.selectTask, '');
    });
  });

  window._openSuccessModal = () => openModal(successModal);
}

function prefillContactForm(taskValue, caseName) {
  const select = document.getElementById('lead-task');
  const pill = document.getElementById('selected-case-pill');
  const pillName = document.getElementById('selected-case-name');
  const contactSection = document.getElementById('contact');
  const nameInput = document.getElementById('lead-name');

  if (select && taskValue) {
    const hasOption = Array.from(select.options).some((opt) => opt.value === taskValue);
    if (hasOption) select.value = taskValue;
  }

  if (pill && pillName) {
    if (caseName) {
      pillName.textContent = caseName;
      pill.hidden = false;
    } else {
      pill.hidden = true;
      pillName.textContent = '';
    }
  }

  if (contactSection) {
    contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => {
      if (nameInput) nameInput.focus({ preventScroll: true });
    }, 550);
  }
}

// ============================================================================
// 8. Плавное появление секций при скролле
// ============================================================================
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal-on-scroll');
  if (!targets.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

// ============================================================================
// 9. Форма заявки и отправка через Telegram Bot API
// ============================================================================
function initLeadForm() {
  const form = document.getElementById('lead-form');
  const nameInput = document.getElementById('lead-name');
  const contactInput = document.getElementById('lead-contact');
  const taskSelect = document.getElementById('lead-task');
  const errorBox = document.getElementById('form-error');
  const submitBtn = document.getElementById('lead-submit-btn');
  const pill = document.getElementById('selected-case-pill');
  const pillName = document.getElementById('selected-case-name');
  const clearPillBtn = document.getElementById('clear-case-pill');

  if (!form) return;

  if (clearPillBtn && pill && pillName) {
    clearPillBtn.addEventListener('click', () => {
      pill.hidden = true;
      pillName.textContent = '';
    });
  }

  const showError = (msg) => {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.hidden = false;
  };

  const clearError = () => {
    if (!errorBox) return;
    errorBox.hidden = true;
    errorBox.textContent = '';
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearError();

    const name = nameInput ? nameInput.value.trim() : '';
    const contact = contactInput ? contactInput.value.trim() : '';
    const task = taskSelect ? taskSelect.value : 'Другое';
    const refCase = pill && !pill.hidden && pillName ? pillName.textContent.trim() : '';

    if (name.length < 2) {
      showError('Укажите, пожалуйста, ваше имя.');
      if (nameInput) nameInput.focus();
      return;
    }

    if (contact.length < 3) {
      showError('Укажите Telegram (@username) или номер телефона для связи.');
      if (contactInput) contactInput.focus();
      return;
    }

    const messageLines = [
      '🚀 <b>Новая заявка с портфолио VISOR.DEV</b>',
      `👤 <b>Имя:</b> ${escapeHtml(name)}`,
      `📱 <b>Контакт:</b> ${escapeHtml(contact)}`,
      `🛠 <b>Задача:</b> ${escapeHtml(task)}`,
    ];
    if (refCase) {
      messageLines.push(`🎯 <b>Ориентир по кейсу:</b> ${escapeHtml(refCase)}`);
    }
    const textPayload = messageLines.join('\n');

    const origBtnText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправка в Telegram...';
    }

    try {
      await sendLeadToTelegram(textPayload);
      form.reset();
      if (pill && pillName) {
        pill.hidden = true;
        pillName.textContent = '';
      }
      if (typeof window._openSuccessModal === 'function') {
        window._openSuccessModal();
      }
    } catch (err) {
      console.error('Ошибка отправки в Telegram:', err);
      showError('Не удалось отправить заявку через Telegram Bot API. Попробуйте написать напрямую по ссылке ниже.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnText;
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
    // Демо-режим без настроенного токена: имитация успешной отправки и лог в консоль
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
