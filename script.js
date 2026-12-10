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
  initSpatialWorkbench();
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

      const signalBar = document.getElementById('signal-pipeline');
      if (signalBar) {
        signalBar.classList.remove('is-firing');
        void signalBar.offsetWidth;
        signalBar.classList.add('is-firing');
      }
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
// 6. Spatial OS Studio Workbench (Draggable Windows + 3 Layouts + Glass Dock)
// ============================================================================
function initSpatialWorkbench() {
  const desktop = document.getElementById('workbench-desktop');
  const activeAppLabel = document.getElementById('wb-active-app');
  const layoutBtns = document.querySelectorAll('[data-segmented="wb-layout"] .segmented-btn');
  const resetBtn = document.getElementById('wb-reset-btn');
  const dock = document.getElementById('workbench-dock');

  if (!desktop) return;

  const windowEls = Array.from(desktop.querySelectorAll('.os-window'));
  if (!windowEls.length) return;

  let currentLayout = 'desktop';
  let topZ = 10;
  let activeId = windowEls[0].dataset.winId;
  let focusedId = null;

  const isMobileMode = () => window.innerWidth < 860;

  // Per-window state & 5 independent springs
  const winMap = new Map();

  windowEls.forEach((el) => {
    const id = el.dataset.winId;
    const state = {
      id,
      el,
      appName: el.dataset.appName || id,
      x: 0,
      y: 0,
      scale: 1,
      rotY: 0,
      opacity: 1,
      minimized: false,
      shaded: false,
      customPos: null,
      render() {
        if (isMobileMode()) return;
        el.style.transform = `translate3d(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px, 0) scale(${this.scale.toFixed(3)}) rotateY(${this.rotY.toFixed(2)}deg)`;
        el.style.opacity = this.opacity.toFixed(3);
      },
    };

    state.sx = new Spring({ damping: 0.88, response: 0.38, onUpdate: (v) => { state.x = v; state.render(); } });
    state.sy = new Spring({ damping: 0.88, response: 0.38, onUpdate: (v) => { state.y = v; state.render(); } });
    state.ss = new Spring({ value: 1, damping: 1.0, response: 0.34, onUpdate: (v) => { state.scale = v; state.render(); } });
    state.sr = new Spring({ damping: 1.0, response: 0.38, onUpdate: (v) => { state.rotY = v; state.render(); } });
    state.so = new Spring({ value: 1, damping: 1.0, response: 0.25, onUpdate: (v) => { state.opacity = v; state.render(); } });

    winMap.set(id, state);
  });

  const syncDockIndicators = () => {
    if (!dock) return;
    dock.querySelectorAll('[data-dock-win]').forEach((btn) => {
      const id = btn.dataset.dockWin;
      const st = winMap.get(id);
      if (!st) return;
      btn.classList.toggle('is-open', !st.minimized);
      btn.classList.toggle('is-active-app', id === activeId && !st.minimized);
    });
  };

  const syncMobileActive = () => {
    const mobile = isMobileMode();
    windowEls.forEach((el) => {
      const id = el.dataset.winId;
      el.classList.toggle('is-mobile-active', mobile && id === activeId);
    });
  };

  const bringToFront = (id) => {
    const st = winMap.get(id);
    if (!st) return;
    activeId = id;
    topZ += 1;
    st.el.style.zIndex = String(topZ);
    windowEls.forEach((w) => w.classList.toggle('is-active-window', w === st.el));
    if (activeAppLabel) activeAppLabel.textContent = st.appName;
    syncDockIndicators();
    syncMobileActive();
  };

  const getDesktopBounds = () => {
    const dw = desktop.clientWidth || 1000;
    const dh = desktop.clientHeight || 556;
    const winW = windowEls[0].offsetWidth || 410;
    const winH = 340;
    return { dw, dh, winW, winH };
  };

  const getTargetFor = (st, idx, orderList) => {
    const { dw, dh, winW, winH } = getDesktopBounds();

    if (st.minimized) {
      const dockBtn = dock?.querySelector(`[data-dock-win="${st.id}"]`);
      const targetX = dockBtn ? dockBtn.offsetLeft + (dw - (dock?.offsetWidth || 320)) / 2 - winW / 2 : dw / 2 - winW / 2;
      return { x: targetX, y: dh - 20, scale: 0.22, rotY: 0, opacity: 0 };
    }

    if (focusedId === st.id) {
      const scale = dw < 600 ? 0.92 : 1.08;
      return {
        x: (dw - winW) / 2,
        y: Math.max(22, (dh - winH) / 2 - 14),
        scale,
        rotY: 0,
        opacity: 1,
      };
    }

    if (currentLayout === 'grid') {
      const cols = 2;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const scale = Math.min(0.76, (dw - 64) / (winW * 2.15), (dh - 44) / (winH * 2.12));
      const cellW = winW * scale;
      const cellH = winH * scale;
      const gapX = Math.max(18, (dw - cellW * 2) / 3);
      const gapY = Math.max(16, (dh - cellH * 2) / 3);
      // Offset compensation because transform-origin is center
      const ox = (winW * (1 - scale)) / 2;
      const oy = (winH * (1 - scale)) / 2;
      return {
        x: gapX + col * (cellW + gapX) - ox,
        y: gapY + row * (cellH + gapY) - oy,
        scale,
        rotY: 0,
        opacity: 1,
      };
    }

    if (currentLayout === 'fan') {
      const activeIdx = Math.max(0, orderList.indexOf(activeId));
      const rel = idx - activeIdx;
      const centerX = (dw - winW) / 2;
      const centerY = Math.max(24, (dh - winH) / 2 - 12);
      const spread = Math.min(250, dw * 0.24);
      const scale = Math.max(0.74, 1 - Math.abs(rel) * 0.12);
      const rotY = Math.max(-24, Math.min(24, -rel * 13));
      return {
        x: centerX + rel * spread,
        y: centerY + Math.abs(rel) * 16,
        scale,
        rotY,
        opacity: Math.abs(rel) > 2 ? 0.45 : 1,
      };
    }

    // Default 'desktop' (Стол): art-directed overlapping spatial arrangement
    if (st.customPos) {
      return { x: st.customPos.x, y: st.customPos.y, scale: 1, rotY: 0, opacity: 1 };
    }

    const scale = dw < 980 ? 0.86 : 0.94;
    const presets = [
      { rx: 0.04, ry: 0.06 },
      { rx: 0.54, ry: 0.07 },
      { rx: 0.14, ry: 0.34 },
      { rx: 0.46, ry: 0.33 },
    ];
    const p = presets[idx % presets.length];
    const maxX = Math.max(16, dw - winW - 16);
    const maxY = Math.max(16, dh - winH - 24);
    return {
      x: Math.min(maxX, Math.max(16, p.rx * dw)),
      y: Math.min(maxY, Math.max(16, p.ry * dh)),
      scale,
      rotY: 0,
      opacity: 1,
    };
  };

  const applyLayout = (immediate = false) => {
    if (isMobileMode()) {
      syncMobileActive();
      syncDockIndicators();
      return;
    }

    const orderList = windowEls.map((el) => el.dataset.winId);
    windowEls.forEach((el, idx) => {
      const st = winMap.get(el.dataset.winId);
      const t = getTargetFor(st, idx, orderList);

      if (currentLayout === 'fan' && !st.minimized) {
        const activeIdx = Math.max(0, orderList.indexOf(activeId));
        const dist = Math.abs(idx - activeIdx);
        st.el.style.zIndex = String(20 - dist);
      }

      if (immediate) {
        st.sx.setImmediate(t.x);
        st.sy.setImmediate(t.y);
        st.ss.setImmediate(t.scale);
        st.sr.setImmediate(t.rotY);
        st.so.setImmediate(t.opacity);
      } else {
        st.sx.animateTo(t.x, { damping: 0.88, response: 0.38 });
        st.sy.animateTo(t.y, { damping: 0.88, response: 0.38 });
        st.ss.animateTo(t.scale, { damping: 1.0, response: 0.34 });
        st.sr.animateTo(t.rotY, { damping: 1.0, response: 0.38 });
        st.so.animateTo(t.opacity, { damping: 1.0, response: 0.24 });
      }
    });
    syncDockIndicators();
  };

  requestAnimationFrame(() => {
    bringToFront(activeId);
    applyLayout(true);
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(() => applyLayout(true)).observe(desktop);
  }

  // Layout switcher buttons (Стол / Веер / Сетка)
  layoutBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentLayout = btn.dataset.layout || 'desktop';
      focusedId = null;
      if (currentLayout !== 'desktop') {
        winMap.forEach((st) => {
          st.minimized = false;
          st.el.classList.remove('is-minimized');
        });
      }
      applyLayout(false);
    });
  });

  // Reset button
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      focusedId = null;
      winMap.forEach((st) => {
        st.minimized = false;
        st.shaded = false;
        st.customPos = null;
        st.el.classList.remove('is-minimized', 'is-shaded');
      });
      bringToFront('sever');
      applyLayout(false);
    });
  }

  // Per-window dragging, click-to-focus & traffic light controls
  windowEls.forEach((el) => {
    const id = el.dataset.winId;
    const st = winMap.get(id);
    const handle = el.querySelector('[data-win-handle]');
    const minBtn = el.querySelector('.js-win-minimize');
    const shadeBtn = el.querySelector('.js-win-shade');
    const focusBtn = el.querySelector('.js-win-focus');

    el.addEventListener('pointerdown', () => {
      if (isMobileMode()) return;
      const prevActive = activeId;
      bringToFront(id);
      if (currentLayout === 'fan' && prevActive !== id) {
        applyLayout(false);
      }
    });

    if (minBtn) {
      minBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isMobileMode()) return;
        st.minimized = true;
        if (focusedId === id) focusedId = null;
        st.el.classList.add('is-minimized');
        applyLayout(false);
      });
    }

    if (shadeBtn) {
      shadeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        st.shaded = !st.shaded;
        st.el.classList.toggle('is-shaded', st.shaded);
      });
    }

    if (focusBtn) {
      focusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isMobileMode()) return;
        st.shaded = false;
        st.el.classList.remove('is-shaded');
        focusedId = focusedId === id ? null : id;
        bringToFront(id);
        applyLayout(false);
      });
    }

    if (handle) {
      let dragging = false;
      let pointerId = null;
      let startPX = 0;
      let startPY = 0;
      let startWX = 0;
      let startWY = 0;
      let history = [];

      handle.addEventListener('pointerdown', (e) => {
        if (isMobileMode()) return;
        if (e.target.closest('[data-no-drag]')) return;
        if (currentLayout !== 'desktop' && focusedId !== id) {
          // Switch smoothly back to free desktop mode if user grabs a window
          currentLayout = 'desktop';
          const desktopBtn = document.querySelector('[data-segmented="wb-layout"] [data-layout="desktop"]');
          if (desktopBtn) desktopBtn.click();
        }
        focusedId = null;
        dragging = true;
        pointerId = e.pointerId;
        st.sx.stop();
        st.sy.stop();
        handle.setPointerCapture(pointerId);
        startPX = e.clientX;
        startPY = e.clientY;
        startWX = st.x;
        startWY = st.y;
        history = [{ x: st.x, y: st.y, t: performance.now() }];
      });

      handle.addEventListener('pointermove', (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const { dw, dh, winW } = getDesktopBounds();
        let nx = startWX + (e.clientX - startPX);
        let ny = startWY + (e.clientY - startPY);

        const minX = -winW * 0.25;
        const maxX = dw - winW * 0.75;
        const minY = 6;
        const maxY = dh - 74;

        if (nx < minX) nx = minX + rubberband(nx - minX, 140);
        else if (nx > maxX) nx = maxX + rubberband(nx - maxX, 140);
        if (ny < minY) ny = minY + rubberband(ny - minY, 120);
        else if (ny > maxY) ny = maxY + rubberband(ny - maxY, 120);

        st.sx.setImmediate(nx);
        st.sy.setImmediate(ny);

        const now = performance.now();
        history.push({ x: nx, y: ny, t: now });
        history = history.filter((p) => now - p.t <= 95);
      });

      const releaseWin = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        dragging = false;
        try {
          handle.releasePointerCapture(pointerId);
        } catch (_) {}

        let vx = 0;
        let vy = 0;
        if (history.length >= 2) {
          const first = history[0];
          const last = history[history.length - 1];
          const dt = (last.t - first.t) / 1000;
          if (dt > 0.005) {
            vx = (last.x - first.x) / dt;
            vy = (last.y - first.y) / dt;
          }
        }

        const { dw, dh, winW } = getDesktopBounds();
        const projX = st.x + project(vx, 0.992);
        const projY = st.y + project(vy, 0.992);
        const finalX = Math.max(-24, Math.min(dw - winW + 24, projX));
        const finalY = Math.max(8, Math.min(dh - 90, projY));

        st.customPos = { x: finalX, y: finalY };
        st.sx.animateTo(finalX, { velocity: vx, damping: 0.86, response: 0.36 });
        st.sy.animateTo(finalY, { velocity: vy, damping: 0.86, response: 0.36 });
      };

      handle.addEventListener('pointerup', releaseWin);
      handle.addEventListener('pointercancel', releaseWin);
    }
  });

  // Gaussian-Magnifying macOS Glass Dock
  if (dock) {
    const dockItems = Array.from(dock.querySelectorAll('.dock-item'));
    const canHover = window.matchMedia('(hover: hover)').matches;

    if (canHover && !prefersReducedMotion) {
      dock.addEventListener('pointermove', (e) => {
        if (isMobileMode()) return;
        dockItems.forEach((item) => {
          const rect = item.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const dist = Math.abs(e.clientX - cx);
          const mag = 1 + 0.4 * Math.exp(-(dist * dist) / (2 * 54 * 54));
          const lift = (mag - 1) * -18;
          item.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${mag.toFixed(3)})`;
        });
      });

      dock.addEventListener('pointerleave', () => {
        dockItems.forEach((item) => {
          item.style.transform = '';
        });
      });
    }

    dock.querySelectorAll('[data-dock-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.dockWin;
        const st = winMap.get(id);
        if (!st) return;

        if (st.minimized) {
          st.minimized = false;
          st.el.classList.remove('is-minimized');
        }
        if (st.shaded) {
          st.shaded = false;
          st.el.classList.remove('is-shaded');
        }

        bringToFront(id);
        applyLayout(false);
      });
    });
  }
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
