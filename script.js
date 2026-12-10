'use strict';

// ============================================================================
// Конфигурация Telegram Bot API
// Вставьте реальный токен бота и ваш Chat ID, чтобы заявки отправлялись в Telegram.
// ============================================================================
const TG_BOT_TOKEN = 'YOUR_BOT_TOKEN';
const TG_CHAT_ID = 'YOUR_CHAT_ID';
const TG_DIRECT_USERNAME = 'your_telegram';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ============================================================================
// Apple Fluid Physics Primitives
// ============================================================================

function project(velocityPxPerSec, decelerationRate = 0.995) {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

function rubberband(overshoot, dimension, constant = 0.55) {
  const abs = Math.abs(overshoot);
  if (abs === 0 || dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * abs);
}

class Spring {
  constructor({ value = 0, damping = 1.0, response = 0.36, onUpdate, onRest } = {}) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.damping = damping;
    this.response = response;
    this.onUpdate = onUpdate || (() => {});
    this.onRest = onRest || null;
    this._raf = null;
    this._lastTime = 0;
  }

  setImmediate(val) {
    this.stop();
    this.value = val;
    this.target = val;
    this.velocity = 0;
    this.onUpdate(val);
  }

  animateTo(target, { velocity = null, damping = null, response = null, onRest = null } = {}) {
    this.target = target;
    if (velocity !== null) this.velocity = velocity;
    if (damping !== null) this.damping = damping;
    if (response !== null) this.response = response;
    if (onRest !== null) this.onRest = onRest;

    if (prefersReducedMotion) {
      this.setImmediate(target);
      if (this.onRest) {
        const cb = this.onRest;
        this.onRest = null;
        cb();
      }
      return;
    }

    if (!this._raf) {
      this._lastTime = performance.now();
      this._raf = requestAnimationFrame((t) => this._tick(t));
    }
  }

  stop() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  _tick(now) {
    const dt = Math.min((now - this._lastTime) / 1000, 0.04);
    this._lastTime = now;

    const omega = (2 * Math.PI) / Math.max(this.response, 0.08);
    const stiffness = omega * omega;
    const dampingCoeff = 2 * this.damping * omega;

    const subSteps = 2;
    const h = dt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      const displacement = this.value - this.target;
      const accel = -stiffness * displacement - dampingCoeff * this.velocity;
      this.velocity += accel * h;
      this.value += this.velocity * h;
    }

    const isSettled =
      Math.abs(this.value - this.target) < 0.05 && Math.abs(this.velocity) < 0.5;

    if (isSettled) {
      this.value = this.target;
      this.velocity = 0;
      this._raf = null;
      this.onUpdate(this.value);
      if (this.onRest) {
        const cb = this.onRest;
        this.onRest = null;
        cb();
      }
      return;
    }

    this.onUpdate(this.value);
    this._raf = requestAnimationFrame((t) => this._tick(t));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initDirectTelegramLinks();
  initSegmentedControls();
  initHeroDeviceTilt();
  initHeroTelegramSimulator();
  initInteractiveCardDemos();
  initFluidWorkDeck();
  initProjectEstimator();
  const sheets = initAllSheets();
  initCaseDetails(sheets);
  initContactForm(sheets);
});

// ============================================================================
// 1. Light / Midnight Pro Theme Switcher
// ============================================================================
function initThemeToggle() {
  const btn = document.getElementById('theme-toggle-btn');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  const applyTheme = (theme) => {
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (metaTheme) metaTheme.setAttribute('content', '#0D0E12');
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (metaTheme) metaTheme.setAttribute('content', '#F5F5F7');
    }
  };

  try {
    const saved = localStorage.getItem('imortal_theme');
    if (saved === 'dark') applyTheme('dark');
  } catch (_) {}

  if (btn) {
    btn.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('imortal_theme', next);
      } catch (_) {}
    });
  }
}

function initDirectTelegramLinks() {
  const cleanUser = (TG_DIRECT_USERNAME || '').replace(/^@/, '');
  if (!cleanUser) return;
  ['footer-tg-direct', 'sheet-tg-direct'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.href = `https://t.me/${cleanUser}`;
  });
}

// ============================================================================
// 2. Spring-Sliding Segmented Controls
// ============================================================================
function initSegmentedControls() {
  const controls = document.querySelectorAll('.segmented-control');
  controls.forEach((ctrl) => {
    const indicator = ctrl.querySelector('.segmented-indicator');
    const buttons = Array.from(ctrl.querySelectorAll('.segmented-btn'));
    if (!indicator || !buttons.length) return;

    const springX = new Spring({
      damping: 1.0,
      response: 0.3,
      onUpdate: (x) => {
        indicator.style.transform = `translate3d(${x}px, 0, 0)`;
      },
    });

    const springW = new Spring({
      damping: 1.0,
      response: 0.3,
      onUpdate: (w) => {
        indicator.style.width = `${w}px`;
      },
    });

    const moveToButton = (btn, immediate = false) => {
      const x = btn.offsetLeft - 3;
      const w = btn.offsetWidth;
      if (immediate) {
        springX.setImmediate(x);
        springW.setImmediate(w);
      } else {
        springX.animateTo(x);
        springW.animateTo(w);
      }
    };

    const initialActive = ctrl.querySelector('.segmented-btn.is-active') || buttons[0];
    requestAnimationFrame(() => moveToButton(initialActive, true));

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => {
        const active = ctrl.querySelector('.segmented-btn.is-active') || buttons[0];
        moveToButton(active, true);
      }).observe(ctrl);
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', String(active));
          if (b.hasAttribute('aria-checked')) b.setAttribute('aria-checked', String(active));
        });
        moveToButton(btn, false);
      });
    });
  });
}

// ============================================================================
// 3. 3D Spring-Tilting iPhone + Specular Glass Sheen
// ============================================================================
function initHeroDeviceTilt() {
  const stage = document.getElementById('device-tilt-stage');
  const device = document.getElementById('tilt-device');
  const sheen = document.getElementById('device-sheen');
  if (!stage || !device || prefersReducedMotion) return;
  if (window.matchMedia('(hover: none)').matches) return;

  let rotX = 0;
  let rotY = 0;

  const renderTilt = () => {
    device.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    if (sheen) {
      const gx = 50 + rotY * 4.5;
      const gy = 25 - rotX * 4.5;
      sheen.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,0.28), transparent 56%)`;
    }
  };

  const springRX = new Spring({
    damping: 1.0,
    response: 0.42,
    onUpdate: (v) => {
      rotX = v;
      renderTilt();
    },
  });

  const springRY = new Spring({
    damping: 1.0,
    response: 0.42,
    onUpdate: (v) => {
      rotY = v;
      renderTilt();
    },
  });

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const rect = stage.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    springRY.animateTo(nx * 13);
    springRX.animateTo(-ny * 11);
  });

  stage.addEventListener('pointerleave', () => {
    springRX.animateTo(0);
    springRY.animateTo(0);
  });
}

// ============================================================================
// 4. Hero Telegram Simulator + Live Telemetry Pills
// ============================================================================
function initHeroTelegramSimulator() {
  const clockEl = document.getElementById('ios-clock');
  const nicheBtns = document.querySelectorAll('[data-segmented="niche"] .segmented-btn');
  const sendBtn = document.getElementById('send-test-lead-btn');
  const feedEl = document.getElementById('tg-feed');
  const statusEl = document.getElementById('tg-app-status');
  const banner = document.getElementById('ios-banner');
  const bannerBody = document.getElementById('ios-banner-body');
  const leadCountEl = document.getElementById('live-lead-count');
  const pillWebhook = document.getElementById('pill-webhook');
  const pillCounter = document.getElementById('pill-counter');

  if (clockEl) {
    const updateClock = () => {
      const now = new Date();
      clockEl.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    };
    updateClock();
    setInterval(updateClock, 30000);
  }

  const scenarios = {
    construction: {
      niche: 'Строительство (Каркасный дом)',
      service: 'Квиз: свайный фундамент, 110 м² (3 120 000 ₽)',
      client: 'Дмитрий, +7 (921) 440-18-90',
      link: 't.me/+79214401890',
      bannerText: 'Новая заявка: Дом 110 м² (3 120 000 ₽)',
    },
    food: {
      niche: 'Доставка еды (МЯСО и БУЛКА)',
      service: '2× Double Smash + Комбо, скидка 20% (1 160 ₽)',
      client: 'Мария, +7 (916) 780-22-14',
      link: 't.me/+79167802214',
      bannerText: 'Новый заказ: 1 160 ₽ (скидка 20%)',
    },
    auto: {
      niche: 'Автодетейлинг (Кроссовер)',
      service: 'Полировка + 2 слоя керамики (39 000 ₽)',
      client: 'Александр, +7 (999) 123-45-67',
      link: 't.me/+79991234567',
      bannerText: 'Новая заявка: Полировка + керамика (39 000 ₽)',
    },
  };

  let activeNiche = 'auto';
  let leadCounter = 14;

  nicheBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeNiche = btn.dataset.niche || 'auto';
    });
  });

  // Swipeable Spring Notification Banner
  let bannerTimer = null;
  let bannerY = -130;
  let bannerVisible = false;

  const bannerSpring = new Spring({
    value: -130,
    damping: 0.85,
    response: 0.36,
    onUpdate: (y) => {
      bannerY = y;
      if (!banner) return;
      const progress = Math.max(0, Math.min(1, (y + 130) / 130));
      banner.style.transform = `translate3d(0, ${y}px, 0)`;
      banner.style.opacity = String(progress);
    },
  });

  const hideBanner = (velocity = 0) => {
    if (!banner) return;
    clearTimeout(bannerTimer);
    bannerVisible = false;
    banner.classList.remove('is-visible');
    bannerSpring.animateTo(-130, { velocity, damping: 1.0, response: 0.28 });
  };

  const showBanner = (text) => {
    if (!banner) return;
    if (bannerBody) bannerBody.textContent = text;
    clearTimeout(bannerTimer);
    bannerVisible = true;
    banner.classList.add('is-visible');
    bannerSpring.animateTo(0, { damping: 0.85, response: 0.36 });
    bannerTimer = setTimeout(() => hideBanner(0), 3200);
  };

  if (banner) {
    let dragging = false;
    let startPointerY = 0;
    let startBannerY = 0;
    let history = [];

    banner.addEventListener('pointerdown', (e) => {
      if (!bannerVisible) return;
      dragging = true;
      clearTimeout(bannerTimer);
      bannerSpring.stop();
      banner.setPointerCapture(e.pointerId);
      startPointerY = e.clientY;
      startBannerY = bannerY;
      history = [{ y: bannerY, t: performance.now() }];
    });

    banner.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.clientY - startPointerY;
      let nextY = startBannerY + dy;
      if (nextY > 0) nextY = rubberband(nextY, 80);
      bannerSpring.setImmediate(nextY);
      const now = performance.now();
      history.push({ y: nextY, t: now });
      history = history.filter((p) => now - p.t <= 90);
    });

    const releaseBanner = (e) => {
      if (!dragging) return;
      dragging = false;
      try {
        banner.releasePointerCapture(e.pointerId);
      } catch (_) {}

      let vel = 0;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const dt = (last.t - first.t) / 1000;
        if (dt > 0.005) vel = (last.y - first.y) / dt;
      }

      if (bannerY + project(vel, 0.99) < -36) {
        hideBanner(vel);
      } else {
        bannerSpring.animateTo(0, { velocity: vel, damping: 0.86, response: 0.34 });
        bannerTimer = setTimeout(() => hideBanner(0), 2600);
      }
    };

    banner.addEventListener('pointerup', releaseBanner);
    banner.addEventListener('pointercancel', releaseBanner);
  }

  if (sendBtn && feedEl) {
    sendBtn.addEventListener('click', () => {
      const data = scenarios[activeNiche] || scenarios.auto;
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      if (statusEl) statusEl.textContent = 'доставлено за 0.4 сек';

      const bubble = document.createElement('div');
      bubble.className = 'tg-bubble tg-bubble-lead is-fresh';
      bubble.innerHTML = `
        <div class="tg-lead-head">Новая заявка с сайта</div>
        <div><strong>Ниша:</strong> ${escapeHtml(data.niche)}</div>
        <div><strong>Услуга:</strong> ${escapeHtml(data.service)}</div>
        <div><strong>Клиент:</strong> ${escapeHtml(data.client)}</div>
        <div><strong>Ответ:</strong> <span class="tg-link-text">${escapeHtml(data.link)}</span></div>
        <span class="tg-time">${timeStr}</span>
      `;

      feedEl.appendChild(bubble);
      feedEl.scrollTo({ top: feedEl.scrollHeight, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      showBanner(data.bannerText);

      leadCounter += 1;
      if (leadCountEl) leadCountEl.textContent = String(leadCounter);
      [pillWebhook, pillCounter].forEach((pill) => {
        if (!pill) return;
        pill.classList.add('is-pulsing');
        setTimeout(() => pill.classList.remove('is-pulsing'), 340);
      });
    });
  }
}

// ============================================================================
// 5. Working Interactive Mini-Apps Inside Work Deck Cards
// ============================================================================
function initInteractiveCardDemos() {
  // Prevent horizontal deck drag from capturing interactions inside mini-apps
  document.querySelectorAll('[data-no-drag]').forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
  });

  // 1) СеверСтрой foundation quiz
  const severPriceEl = document.getElementById('sever-price-label');
  const severOpts = document.querySelectorAll('.js-sever-opt');
  severOpts.forEach((btn) => {
    btn.addEventListener('click', () => {
      severOpts.forEach((b) => b.classList.toggle('is-on', b === btn));
      if (severPriceEl && btn.dataset.price) {
        severPriceEl.textContent = btn.dataset.price;
      }
    });
  });

  // 2) МЯСО & БУЛКА cart stepper
  const minusBtn = document.getElementById('burger-minus');
  const plusBtn = document.getElementById('burger-plus');
  const qtyEl = document.getElementById('burger-qty');
  const subtotalEl = document.getElementById('burger-subtotal');
  const discountEl = document.getElementById('burger-discount');
  const totalEl = document.getElementById('burger-total');

  let burgerQty = 2;
  const unitPrice = 490;
  const renderBurgerCart = () => {
    const sub = burgerQty * unitPrice;
    const disc = Math.round(sub * 0.2);
    const total = sub - disc;
    if (qtyEl) qtyEl.textContent = String(burgerQty);
    if (subtotalEl) subtotalEl.textContent = `${sub.toLocaleString('ru-RU')} ₽`;
    if (discountEl) discountEl.textContent = `−${disc.toLocaleString('ru-RU')} ₽`;
    if (totalEl) totalEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;
  };

  if (minusBtn) {
    minusBtn.addEventListener('click', () => {
      burgerQty = Math.max(1, burgerQty - 1);
      renderBurgerCart();
    });
  }
  if (plusBtn) {
    plusBtn.addEventListener('click', () => {
      burgerQty = Math.min(12, burgerQty + 1);
      renderBurgerCart();
    });
  }

  // 3) PRIME DETAILING class switch + Before/After slider
  const detClasses = document.querySelectorAll('.js-det-class');
  const detPriceVal = document.getElementById('det-price-val');
  detClasses.forEach((btn) => {
    btn.addEventListener('click', () => {
      detClasses.forEach((b) => b.classList.toggle('is-on', b === btn));
      if (detPriceVal && btn.dataset.price) {
        detPriceVal.textContent = btn.dataset.price;
      }
    });
  });

  const detRange = document.getElementById('det-compare-range');
  const detTop = document.getElementById('det-compare-top');
  const detDivider = document.getElementById('det-compare-divider');
  if (detRange && detTop && detDivider) {
    detRange.addEventListener('input', () => {
      const val = Number(detRange.value);
      detTop.style.clipPath = `inset(0 0 0 ${val}%)`;
      detDivider.style.left = `${val}%`;
    });
  }

  // 4) LeadParser live scan simulation
  const scanBtn = document.getElementById('parser-scan-btn');
  const parserLog = document.getElementById('parser-log');
  const parserAlert = document.getElementById('parser-alert');
  const scanSamples = [
    { city: 'СПб • Стоматологии', total: 89, hot: 19, alert: 'TG Alert: «Нужен квиз-сайт для клиники»' },
    { city: 'Казань • Мебель на заказ', total: 116, hot: 31, alert: 'TG Alert: «Ищем разработку лендинга + ТГ-бот»' },
    { city: 'Москва • Детейлинг', total: 154, hot: 24, alert: 'TG Alert: «Нужен калькулятор услуг на сайт»' },
  ];
  let scanIdx = 0;

  if (scanBtn && parserLog) {
    scanBtn.addEventListener('click', () => {
      const sample = scanSamples[scanIdx % scanSamples.length];
      scanIdx += 1;

      const line1 = document.createElement('div');
      line1.className = 'mini-term-line';
      line1.innerHTML = `<span class="m-blue">OK</span> ${sample.total} компаний • ${escapeHtml(sample.city)}`;

      const line2 = document.createElement('div');
      line2.className = 'mini-term-line';
      line2.innerHTML = `<span class="m-blue">HIT</span> ${sample.hot} контактов без сайта → Telegram`;

      parserLog.appendChild(line1);
      parserLog.appendChild(line2);
      parserLog.scrollTop = parserLog.scrollHeight;
      if (parserAlert) parserAlert.textContent = sample.alert;
    });
  }
}

// ============================================================================
// 6. Interactive Fluid Work Deck (1:1 Pointer Drag + Momentum + Rubber-banding)
// ============================================================================
function initFluidWorkDeck() {
  const viewport = document.getElementById('deck-viewport');
  const track = document.getElementById('deck-track');
  const dotsWrap = document.getElementById('deck-dots');
  const prevBtn = document.getElementById('deck-prev-btn');
  const nextBtn = document.getElementById('deck-next-btn');
  const filterBtns = document.querySelectorAll('[data-segmented="category"] .segmented-btn');

  if (!viewport || !track) return;

  const allCards = Array.from(track.querySelectorAll('.work-card'));
  let visibleCards = allCards.slice();
  let snapPoints = [0];
  let currentIndex = 0;
  let currentX = 0;

  const spring = new Spring({
    value: 0,
    damping: 0.88,
    response: 0.4,
    onUpdate: (x) => {
      currentX = x;
      track.style.transform = `translate3d(${x}px, 0, 0)`;
    },
  });

  const computeSnaps = () => {
    const vpWidth = viewport.clientWidth;
    const maxScroll = Math.max(0, track.scrollWidth - vpWidth);
    const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 24;

    if (!visibleCards.length) {
      snapPoints = [0];
      return;
    }

    snapPoints = visibleCards.map((card) => {
      const target = -(card.offsetLeft - padLeft);
      return Math.max(-maxScroll, Math.min(0, target));
    });

    currentIndex = Math.min(currentIndex, snapPoints.length - 1);
  };

  const updateControls = () => {
    if (prevBtn) prevBtn.disabled = currentIndex <= 0;
    if (nextBtn) nextBtn.disabled = currentIndex >= snapPoints.length - 1;

    if (dotsWrap) {
      dotsWrap.querySelectorAll('.deck-dot').forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === currentIndex);
        dot.setAttribute('aria-current', idx === currentIndex ? 'true' : 'false');
      });
    }
  };

  const renderDots = () => {
    if (!dotsWrap) return;
    dotsWrap.innerHTML = '';
    visibleCards.forEach((card, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'deck-dot';
      const title = card.querySelector('.work-title')?.textContent || `Проект ${idx + 1}`;
      dot.setAttribute('aria-label', `Показать: ${title}`);
      dot.addEventListener('click', () => snapToIndex(idx, 0));
      dotsWrap.appendChild(dot);
    });
    updateControls();
  };

  const snapToIndex = (index, releaseVelocity = 0, immediate = false) => {
    const clamped = Math.max(0, Math.min(snapPoints.length - 1, index));
    currentIndex = clamped;
    const targetX = snapPoints[clamped] || 0;
    updateControls();
    if (immediate) {
      spring.setImmediate(targetX);
    } else {
      spring.animateTo(targetX, {
        velocity: releaseVelocity,
        damping: Math.abs(releaseVelocity) > 120 ? 0.84 : 1.0,
        response: 0.4,
      });
    }
  };

  const refreshLayout = (resetIndex = false) => {
    computeSnaps();
    if (resetIndex) currentIndex = 0;
    renderDots();
    snapToIndex(currentIndex, 0, true);
  };

  requestAnimationFrame(() => refreshLayout(true));

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      computeSnaps();
      snapToIndex(currentIndex, 0, true);
    }).observe(viewport);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter || 'all';
      allCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-filtered-out', !match);
      });
      visibleCards = allCards.filter((c) => !c.classList.contains('is-filtered-out'));
      requestAnimationFrame(() => refreshLayout(true));
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', () => snapToIndex(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => snapToIndex(currentIndex + 1));

  let pointerActive = false;
  let isDragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let startTrackX = 0;
  let history = [];
  let suppressNextClick = false;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerActive = true;
    isDragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startTrackX = currentX;
    history = [{ x: currentX, t: performance.now() }];
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!pointerActive || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    if (!isDragging) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        pointerActive = false;
        return;
      }
      isDragging = true;
      suppressNextClick = true;
      spring.stop();
      viewport.classList.add('is-dragging');
      try {
        viewport.setPointerCapture(pointerId);
      } catch (_) {}
    }

    const minX = snapPoints[snapPoints.length - 1] || 0;
    const maxX = 0;
    let rawX = startTrackX + dx;
    const vpDim = Math.max(viewport.clientWidth, 320);

    if (rawX > maxX) rawX = maxX + rubberband(rawX - maxX, vpDim);
    else if (rawX < minX) rawX = minX + rubberband(rawX - minX, vpDim);

    spring.setImmediate(rawX);
    const now = performance.now();
    history.push({ x: rawX, t: now });
    history = history.filter((p) => now - p.t <= 100);
  });

  const endDrag = (e) => {
    if (!pointerActive || e.pointerId !== pointerId) return;
    pointerActive = false;

    if (!isDragging) return;
    isDragging = false;
    viewport.classList.remove('is-dragging');
    try {
      viewport.releasePointerCapture(pointerId);
    } catch (_) {}

    let releaseVel = 0;
    if (history.length >= 2) {
      const first = history[0];
      const last = history[history.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0.005) releaseVel = (last.x - first.x) / dt;
    }

    const projectedX = currentX + project(releaseVel, 0.995);
    let bestIdx = 0;
    let bestDist = Infinity;
    snapPoints.forEach((pt, idx) => {
      const d = Math.abs(projectedX - pt);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });

    snapToIndex(bestIdx, releaseVel);
    setTimeout(() => {
      suppressNextClick = false;
    }, 60);
  };

  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  viewport.addEventListener(
    'click',
    (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );
}

// ============================================================================
// 7. Interactive Bento Project Estimator
// ============================================================================
function initProjectEstimator() {
  const baseBtns = document.querySelectorAll('[data-segmented="est-base"] .segmented-btn');
  const addonInputs = document.querySelectorAll('.est-addon');
  const priceEl = document.getElementById('est-price');
  const daysEl = document.getElementById('est-days');
  const pillsEl = document.getElementById('est-included-pills');
  const submitBtn = document.getElementById('est-submit-btn');

  if (!baseBtns.length || !priceEl) return;

  let basePrice = 22000;
  let baseDays = 6;
  let baseFormat = 'Сайт с квизом, калькулятором или корзиной';
  let currentSummaryText = '';

  const priceSpring = new Spring({
    value: 28000,
    damping: 1.0,
    response: 0.28,
    onUpdate: (v) => {
      priceEl.textContent = `${Math.round(v).toLocaleString('ru-RU')} ₽`;
    },
  });

  const recalc = (immediate = false) => {
    let total = basePrice;
    let days = baseDays;
    const included = [baseFormat];

    addonInputs.forEach((inp) => {
      if (inp.checked) {
        total += Number(inp.dataset.price || 0);
        days += Number(inp.dataset.days || 0);
        if (inp.dataset.label) included.push(inp.dataset.label);
      }
    });

    const minDays = Math.max(2, days - 1);
    const maxDays = Math.max(minDays + 1, days + 1);
    const daysLabel = minDays <= 2 ? 'до 48 часов' : `${minDays}–${maxDays} дней`;

    if (daysEl) daysEl.textContent = daysLabel;

    if (pillsEl) {
      pillsEl.innerHTML = '';
      included.forEach((label) => {
        const span = document.createElement('span');
        span.className = 'est-pill';
        span.textContent = label;
        pillsEl.appendChild(span);
      });
    }

    currentSummaryText = `${total.toLocaleString('ru-RU')} ₽ (${daysLabel})`;

    if (immediate) priceSpring.setImmediate(total);
    else priceSpring.animateTo(total);
  };

  baseBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      basePrice = Number(btn.dataset.basePrice || 15000);
      baseDays = Number(btn.dataset.baseDays || 4);
      baseFormat = btn.dataset.baseFormat || 'Лендинг под ключ';
      recalc(false);
    });
  });

  addonInputs.forEach((inp) => {
    inp.addEventListener('change', () => recalc(false));
  });

  recalc(true);

  if (submitBtn) {
    submitBtn.addEventListener('click', () => {
      if (typeof window._openContactWith === 'function') {
        window._openContactWith(baseFormat, `Расчет: ${currentSummaryText}`);
      }
    });
  }
}

// ============================================================================
// 8. Draggable Apple iOS Sheets
// ============================================================================
function initAllSheets() {
  const pageCanvas = document.getElementById('page-canvas');
  const controllers = {};

  ['contact-sheet', 'case-sheet'].forEach((id) => {
    const overlay = document.getElementById(id);
    if (!overlay) return;
    controllers[id] = createSheetController(overlay, pageCanvas, controllers);
  });

  document.querySelectorAll('[data-sheet-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.sheetClose;
      if (controllers[targetId]) controllers[targetId].close();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      Object.values(controllers).forEach((ctrl) => {
        if (ctrl.isOpen()) ctrl.close();
      });
    }
  });

  return controllers;
}

function createSheetController(overlay, pageCanvas, allControllers) {
  const backdrop = overlay.querySelector('.sheet-backdrop');
  const surface = overlay.querySelector('[data-sheet-surface]');
  const handle = overlay.querySelector('[data-sheet-handle]');
  let isOpenState = false;
  let currentY = window.innerHeight;

  const updateVisuals = (y) => {
    currentY = y;
    const height = Math.max(surface ? surface.offsetHeight : 480, 260);
    if (surface) surface.style.transform = `translate3d(0, ${y}px, 0)`;
    if (backdrop) {
      backdrop.style.opacity = String(Math.max(0, Math.min(1, 1 - y / height)));
    }
  };

  const spring = new Spring({
    value: window.innerHeight,
    damping: 1.0,
    response: 0.34,
    onUpdate: updateVisuals,
  });

  const syncCanvasPushBack = () => {
    if (!pageCanvas) return;
    const anyOpen = Object.values(allControllers).some((c) => c.isOpen());
    pageCanvas.classList.toggle('is-sheet-open', anyOpen);
  };

  const open = () => {
    if (isOpenState) return;
    isOpenState = true;
    overlay.hidden = false;
    const startOffset = Math.max(surface ? surface.offsetHeight + 40 : 560, 420);
    spring.setImmediate(startOffset);
    syncCanvasPushBack();
    requestAnimationFrame(() => {
      spring.animateTo(0, { damping: 1.0, response: 0.34, onRest: null });
    });
  };

  const close = (velocity = 0) => {
    if (!isOpenState) return;
    isOpenState = false;
    syncCanvasPushBack();
    const exitY = Math.max((surface ? surface.offsetHeight : 540) + 60, 440);
    spring.animateTo(exitY, {
      velocity,
      damping: 1.0,
      response: 0.28,
      onRest: () => {
        if (!isOpenState) overlay.hidden = true;
      },
    });
  };

  if (handle && surface) {
    let dragging = false;
    let startPointerY = 0;
    let startSheetY = 0;
    let history = [];

    handle.addEventListener('pointerdown', (e) => {
      if (!isOpenState) return;
      dragging = true;
      spring.stop();
      handle.setPointerCapture(e.pointerId);
      startPointerY = e.clientY;
      startSheetY = currentY;
      history = [{ y: currentY, t: performance.now() }];
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.clientY - startPointerY;
      let nextY = startSheetY + dy;
      if (nextY < 0) nextY = rubberband(nextY, 220);
      spring.setImmediate(nextY);
      const now = performance.now();
      history.push({ y: nextY, t: now });
      history = history.filter((p) => now - p.t <= 100);
    });

    const releaseHandle = (e) => {
      if (!dragging) return;
      dragging = false;
      try {
        handle.releasePointerCapture(e.pointerId);
      } catch (_) {}

      let vel = 0;
      if (history.length >= 2) {
        const first = history[0];
        const last = history[history.length - 1];
        const dt = (last.t - first.t) / 1000;
        if (dt > 0.005) vel = (last.y - first.y) / dt;
      }

      const threshold = Math.min(180, (surface.offsetHeight || 460) * 0.34);
      if (currentY + project(vel, 0.99) > threshold) {
        close(vel);
      } else {
        spring.animateTo(0, { velocity: vel, damping: 0.88, response: 0.34 });
      }
    };

    handle.addEventListener('pointerup', releaseHandle);
    handle.addEventListener('pointercancel', releaseHandle);
  }

  return { open, close, isOpen: () => isOpenState };
}

// ============================================================================
// 9. Case Breakdown Sheet Details
// ============================================================================
function initCaseDetails(sheets) {
  const caseData = {
    sever: {
      niche: 'Строительство каркасных домов',
      title: 'СеверСтрой',
      summary: 'Сайт с квиз-калькулятором, каталогом проектов и передачей сметы в рабочий Telegram-чат бригады.',
      features: [
        'Пошаговый квиз на 4 шага: площадь, этажность, тип фундамента и сроки.',
        'Каталог готовых комплектаций (бани от 890 000 ₽, дома от 2 150 000 ₽ до 4 650 000 ₽).',
        'Автоматическая отправка всех ответов квиза и контакта клиента в Telegram за 1 секунду.',
      ],
      tags: ['Лендинг + квиз', 'Telegram Bot API', 'Адаптив 360px+'],
      format: 'Сайт с квизом, калькулятором или корзиной',
    },
    burger: {
      niche: 'Стритфуд и доставка еды',
      title: 'МЯСО & БУЛКА',
      summary: 'Прямая онлайн-витрина доставки с корзиной, скидкой 20% на первый заказ и мгновенным чеком на кассу.',
      features: [
        'Интерактивное меню с категориями: бургеры, комбо-боксы на компанию, закуски.',
        'Корзина с автоматическим пересчетом скидки 20% без комиссий агрегаторов.',
        'Генерация структурированного чека заказа и отправка в Telegram-канал кассы.',
      ],
      tags: ['Мини-корзина', 'Расчет скидки', 'Telegram-чек'],
      format: 'Сайт с квизом, калькулятором или корзиной',
    },
    detailing: {
      niche: 'Студия автодетейлинга',
      title: 'PRIME DETAILING',
      summary: 'Интерактивный калькулятор стоимости по классу авто, сравнение «До / После» и быстрый ответ в Telegram.',
      features: [
        'Переключение класса кузова (Седан, Кроссовер, Внедорожник) с мгновенным пересчетом прайса.',
        'Сравнение полировки и нанесения двух слоев керамики.',
        'Передача заявки мастеру-приемщику с прямой ссылкой t.me/+7... для ответа в 1 клик.',
      ],
      tags: ['Калькулятор цен', 'Сравнение До/После', 'Ответ в 1 клик'],
      format: 'Сайт с квизом, калькулятором или корзиной',
    },
    parser: {
      niche: 'Автоматизация на Python',
      title: 'LeadParser и TG Monitor',
      summary: 'Парсер локального бизнеса с карт и бот-агрегатор целевых заказов в реальном времени.',
      features: [
        'Python-скрипт для сбора контактов, сайтов и рейтингов компаний по выбранным городам и нишам.',
        'Экспорт очищенной базы потенциальных клиентов в Excel / CSV.',
        'Telegram-бот с фильтрацией и моментальным перехватом целевых заявок.',
      ],
      tags: ['Python', 'Парсинг карт', 'Telegram Bot API'],
      format: 'Парсинг и Telegram-боты на Python',
    },
  };

  const nicheEl = document.getElementById('case-sheet-niche');
  const titleEl = document.getElementById('case-sheet-title');
  const summaryEl = document.getElementById('case-sheet-summary');
  const featuresEl = document.getElementById('case-sheet-features');
  const tagsEl = document.getElementById('case-sheet-tags');
  const orderBtn = document.getElementById('case-sheet-order-btn');

  let activeCase = null;

  document.querySelectorAll('.js-open-case').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = caseData[btn.dataset.case];
      if (!data) return;
      activeCase = data;

      if (nicheEl) nicheEl.textContent = data.niche;
      if (titleEl) titleEl.textContent = data.title;
      if (summaryEl) summaryEl.textContent = data.summary;

      if (featuresEl) {
        featuresEl.innerHTML = '';
        data.features.forEach((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          featuresEl.appendChild(li);
        });
      }

      if (tagsEl) {
        tagsEl.innerHTML = '';
        data.tags.forEach((tag) => {
          const span = document.createElement('span');
          span.className = 'case-sheet-tag';
          span.textContent = tag;
          tagsEl.appendChild(span);
        });
      }

      if (sheets['case-sheet']) sheets['case-sheet'].open();
    });
  });

  if (orderBtn) {
    orderBtn.addEventListener('click', () => {
      if (sheets['case-sheet']) sheets['case-sheet'].close();
      if (activeCase && typeof window._openContactWith === 'function') {
        setTimeout(() => {
          window._openContactWith(activeCase.format, activeCase.title);
        }, 160);
      }
    });
  }
}

// ============================================================================
// 10. Contact Sheet, Inline Validation & Telegram Bot API Submission
// ============================================================================
function initContactForm(sheets) {
  const contactSheet = sheets['contact-sheet'];
  const formView = document.getElementById('contact-form-view');
  const successView = document.getElementById('contact-success-view');
  const form = document.getElementById('lead-form');
  const nameInput = document.getElementById('lead-name');
  const contactInput = document.getElementById('lead-contact');
  const formatSelect = document.getElementById('lead-format');
  const errName = document.getElementById('err-name');
  const errContact = document.getElementById('err-contact');
  const submitError = document.getElementById('form-submit-error');
  const submitBtn = document.getElementById('lead-submit-btn');
  const refChip = document.getElementById('reference-chip');
  const refChipName = document.getElementById('reference-chip-name');
  const clearRefBtn = document.getElementById('clear-reference-btn');

  const setFieldError = (input, errEl, message) => {
    if (!input || !errEl) return;
    if (message) {
      input.classList.add('has-error');
      errEl.textContent = message;
      errEl.hidden = false;
    } else {
      input.classList.remove('has-error');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  };

  const validateName = () => {
    const val = nameInput ? nameInput.value.trim() : '';
    if (val.length < 2) {
      setFieldError(nameInput, errName, 'Укажите ваше имя (минимум 2 символа).');
      return false;
    }
    setFieldError(nameInput, errName, '');
    return true;
  };

  const validateContact = () => {
    const val = contactInput ? contactInput.value.trim() : '';
    if (val.length < 3) {
      setFieldError(contactInput, errContact, 'Укажите @username в Telegram или номер телефона.');
      return false;
    }
    setFieldError(contactInput, errContact, '');
    return true;
  };

  if (nameInput) {
    let touched = false;
    nameInput.addEventListener('blur', () => {
      touched = true;
      validateName();
    });
    nameInput.addEventListener('input', () => {
      if (touched) validateName();
    });
  }

  if (contactInput) {
    let touched = false;
    contactInput.addEventListener('blur', () => {
      touched = true;
      validateContact();
    });
    contactInput.addEventListener('input', () => {
      if (touched) validateContact();
    });
  }

  if (clearRefBtn && refChip && refChipName) {
    clearRefBtn.addEventListener('click', () => {
      refChip.hidden = true;
      refChipName.textContent = '';
    });
  }

  const openContact = (formatValue = '', caseName = '') => {
    if (formView) formView.hidden = false;
    if (successView) successView.hidden = true;
    if (submitError) submitError.hidden = true;

    if (formatSelect && formatValue) {
      const hasOption = Array.from(formatSelect.options).some((opt) => opt.value === formatValue);
      if (hasOption) formatSelect.value = formatValue;
    }

    if (refChip && refChipName) {
      if (caseName) {
        refChipName.textContent = caseName;
        refChip.hidden = false;
      } else {
        refChip.hidden = true;
        refChipName.textContent = '';
      }
    }

    if (contactSheet) contactSheet.open();
    setTimeout(() => {
      if (nameInput) nameInput.focus({ preventScroll: true });
    }, 180);
  };

  window._openContactWith = openContact;

  document.querySelectorAll('.js-open-contact').forEach((btn) => {
    btn.addEventListener('click', () => openContact('', ''));
  });

  document.querySelectorAll('.js-order-similar').forEach((btn) => {
    btn.addEventListener('click', () => {
      openContact(btn.dataset.format || '', btn.dataset.caseName || '');
    });
  });

  document.querySelectorAll('.js-choose-format').forEach((btn) => {
    btn.addEventListener('click', () => {
      openContact(btn.dataset.format || '', '');
    });
  });

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submitError) submitError.hidden = true;

      const okName = validateName();
      const okContact = validateContact();
      if (!okName || !okContact) {
        if (!okName && nameInput) nameInput.focus();
        else if (!okContact && contactInput) contactInput.focus();
        return;
      }

      const name = nameInput.value.trim();
      const contact = contactInput.value.trim();
      const format = formatSelect ? formatSelect.value : 'Другое';
      const ref = refChip && !refChip.hidden && refChipName ? refChipName.textContent.trim() : '';

      const lines = [
        '<b>Новая заявка с портфолио imortal.dev</b>',
        `<b>Имя:</b> ${escapeHtml(name)}`,
        `<b>Контакт:</b> ${escapeHtml(contact)}`,
        `<b>Формат:</b> ${escapeHtml(format)}`,
      ];
      if (ref) lines.push(`<b>Выбрано:</b> ${escapeHtml(ref)}`);

      const origText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
      }

      try {
        await sendLeadToTelegram(lines.join('\n'));
        form.reset();
        setFieldError(nameInput, errName, '');
        setFieldError(contactInput, errContact, '');
        if (refChip && refChipName) {
          refChip.hidden = true;
          refChipName.textContent = '';
        }
        if (formView) formView.hidden = true;
        if (successView) successView.hidden = false;
      } catch (err) {
        console.error('Ошибка отправки заявки в Telegram:', err);
        if (submitError) {
          submitError.textContent = 'Не удалось отправить заявку. Напишите напрямую в Telegram по ссылке ниже.';
          submitError.hidden = false;
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });
  }
}

async function sendLeadToTelegram(messageHtml) {
  const isDefaultConfig =
    !TG_BOT_TOKEN ||
    TG_BOT_TOKEN === 'YOUR_BOT_TOKEN' ||
    !TG_CHAT_ID ||
    TG_CHAT_ID === 'YOUR_CHAT_ID';

  if (isDefaultConfig) {
    console.info('[Telegram Demo Mode] Заявка:\n' + messageHtml.replace(/<[^>]+>/g, ''));
    await new Promise((resolve) => setTimeout(resolve, 360));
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
