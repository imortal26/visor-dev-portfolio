'use strict';

// ============================================================================
// Конфигурация Telegram Bot API
// Вставьте реальный токен бота и ваш Chat ID, чтобы заявки отправлялись в Telegram.
// ============================================================================
const TG_BOT_TOKEN = 'YOUR_BOT_TOKEN';
const TG_CHAT_ID = 'YOUR_CHAT_ID';
const TG_DIRECT_USERNAME = 'your_telegram';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.addEventListener('DOMContentLoaded', () => {
  initDirectTelegramLink();
  initCobaltAsciiField();
  initProjectLedger();
  initFiftyCellMeter();
  initLeadForm();
});

function initDirectTelegramLink() {
  const link = document.getElementById('footer-tg-direct');
  const clean = (TG_DIRECT_USERNAME || '').replace(/^@/, '');
  if (link && clean) {
    link.href = `https://t.me/${clean}`;
  }
}

// ============================================================================
// 1. Cobalt 8x16 Generated ASCII Traffic Field (30 fps, pauses off-screen)
// ============================================================================
function initCobaltAsciiField() {
  const canvas = document.getElementById('cobalt-field');
  const hero = document.getElementById('top');
  if (!canvas || !hero) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const styles = getComputedStyle(document.documentElement);
  const palette = [
    styles.getPropertyValue('--color-glyph-1').trim() || '#d7e2f2',
    styles.getPropertyValue('--color-glyph-2').trim() || '#b5c8e8',
    styles.getPropertyValue('--color-glyph-3').trim() || '#7fa3dc',
    styles.getPropertyValue('--color-glyph-4').trim() || '#4d7bc9',
    styles.getPropertyValue('--color-accent-deep').trim() || '#1c52c5',
  ];

  const ramp = ' .,:;-~=+*#%@';
  const cellW = 8;
  const cellH = 16;

  let width = 0;
  let height = 0;
  let cols = 0;
  let rows = 0;
  let pointerX = -999;
  let pointerY = -999;
  let inView = true;
  let lastFrame = 0;
  let rafId = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
  };

  resize();
  window.addEventListener('resize', resize, { passive: true });

  hero.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    },
    { passive: true }
  );

  hero.addEventListener('pointerleave', () => {
    pointerX = -999;
    pointerY = -999;
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !prefersReducedMotion && !rafId) {
          rafId = requestAnimationFrame(draw);
        }
      },
      { threshold: 0.05 }
    ).observe(hero);
  }

  const draw = (now) => {
    if (!inView && !prefersReducedMotion) {
      rafId = null;
      return;
    }

    if (!prefersReducedMotion && now - lastFrame < 33) {
      rafId = requestAnimationFrame(draw);
      return;
    }
    lastFrame = now;

    const t = prefersReducedMotion ? 1.2 : now * 0.0012;
    ctx.clearRect(0, 0, width, height);

    for (let r = 0; r < rows; r++) {
      const py = r * cellH;
      for (let c = 0; c < cols; c++) {
        const px = c * cellW;
        // Signal density increases rightward (raw input -> resolved Telegram traffic)
        const flowBias = (c / Math.max(cols, 1)) * 0.55;
        const wave =
          Math.sin(c * 0.14 - t * 1.4 + Math.cos(r * 0.22 + t * 0.6)) * 0.35 +
          Math.cos((c + r) * 0.09 + t * 0.8) * 0.25;

        let energy = Math.max(0, Math.min(1, flowBias + wave * 0.5 + 0.12));

        // Subtle pointer lens boost
        const dist = Math.hypot(px - pointerX, py - pointerY);
        if (dist < 110) {
          energy = Math.min(1, energy + ((110 - dist) / 110) * 0.42);
        }

        const charIdx = Math.floor(energy * (ramp.length - 1));
        const ch = ramp[charIdx];
        if (ch === ' ') continue;

        const colorIdx = Math.min(palette.length - 1, Math.floor(energy * palette.length));
        ctx.fillStyle = palette[colorIdx];
        ctx.fillText(ch, px, py + 2);
      }
    }

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(draw);
    }
  };

  if (prefersReducedMotion) {
    draw(0);
  } else {
    rafId = requestAnimationFrame(draw);
  }
}

// ============================================================================
// 2. Feature Ledger + Live Input -> Telegram JSON Mapping
// ============================================================================
function initProjectLedger() {
  const ledgerRows = document.querySelectorAll('.ledger-row');
  const specimenViews = document.querySelectorAll('.specimen-view');
  const previewEl = document.getElementById('tg-payload-preview');
  const copyBtn = document.getElementById('copy-payload-btn');
  const orderBtn = document.getElementById('order-from-specimen-btn');

  if (!ledgerRows.length || !previewEl) return;

  let activeProject = 'sever';

  const state = {
    sever: {
      title: 'СеверСтрой',
      format: 'Сайт с квизом, калькулятором или корзиной',
      type: 'Дом 110 м²',
      base: 2150000,
      foundation: 'Свайно-винтовой',
      add: 0,
    },
    burger: {
      title: 'МЯСО и БУЛКА',
      format: 'Сайт с квизом, калькулятором или корзиной',
      bQty: 2,
      cQty: 1,
    },
    detailing: {
      title: 'PRIME DETAILING',
      format: 'Сайт с квизом, калькулятором или корзиной',
      car: 'Кроссовер',
      price: 39000,
      pct: 50,
    },
    parser: {
      title: 'LeadParser и TG Monitor',
      format: 'Парсинг и Telegram-боты на Python',
      niche: 'Автосервисы (Москва)',
      total: 142,
      hot: 28,
    },
  };

  const formatRub = (num) => `${num.toLocaleString('ru-RU')} ₽`;

  const renderPayload = () => {
    let textBody = '';
    if (activeProject === 'sever') {
      const s = state.sever;
      const sum = s.base + s.add;
      textBody = [
        'Новая заявка: СеверСтрой',
        `Постройка: ${s.type}`,
        `Фундамент: ${s.foundation}`,
        `Смета: ${formatRub(sum)}`,
        'Контакт: +7 (921) 440-18-90',
      ].join('\\n');
    } else if (activeProject === 'burger') {
      const b = state.burger;
      const raw = b.bQty * 490 + b.cQty * 890;
      const total = Math.round(raw * 0.8);
      textBody = [
        'Новый чек: МЯСО и БУЛКА',
        `Double Smash BBQ x${b.bQty}`,
        `Комбо-бокс x${b.cQty}`,
        `Скидка 20%: -${formatRub(raw - total)}`,
        `Итого к оплате: ${formatRub(total)}`,
      ].join('\\n');
    } else if (activeProject === 'detailing') {
      const d = state.detailing;
      textBody = [
        'Новая заявка: PRIME DETAILING',
        `Кузов: ${d.car} (полировка ${d.pct}%)`,
        `Услуга: Полировка + 2 слоя керамики`,
        `Стоимость: ${formatRub(d.price)}`,
        'Ответ: t.me/+79991234567',
      ].join('\\n');
    } else {
      const p = state.parser;
      textBody = [
        'Отчет LeadParser',
        `Ниша: ${p.niche}`,
        `Найдено организаций: ${p.total}`,
        `Без сайта (теплые лиды): ${p.hot}`,
        'Файл: leads_export.csv',
      ].join('\\n');
    }

    const payload = {
      chat_id: 'MANAGER_CHAT_ID',
      parse_mode: 'HTML',
      text: textBody,
    };

    previewEl.textContent = JSON.stringify(payload, null, 2);
  };

  // Switch active ledger row
  ledgerRows.forEach((row) => {
    row.addEventListener('click', () => {
      activeProject = row.dataset.project || 'sever';
      ledgerRows.forEach((r) => {
        const selected = r === row;
        r.classList.toggle('is-selected', selected);
        r.setAttribute('aria-selected', String(selected));
      });
      specimenViews.forEach((view) => {
        view.hidden = view.dataset.specimen !== activeProject;
      });
      renderPayload();
    });
  });

  // Specimen 1: СеверСтрой
  const severTotalEl = document.getElementById('sever-total');
  const updateSever = () => {
    const sum = state.sever.base + state.sever.add;
    if (severTotalEl) severTotalEl.textContent = formatRub(sum);
    if (activeProject === 'sever') renderPayload();
  };

  document.querySelectorAll('.js-sever-type').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.js-sever-type').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-pressed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      state.sever.type = btn.dataset.type || 'Дом 110 м²';
      state.sever.base = Number(btn.dataset.base || 2150000);
      updateSever();
    });
  });

  document.querySelectorAll('.js-sever-found').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.js-sever-found').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-pressed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      state.sever.foundation = btn.dataset.found || 'Свайно-винтовой';
      state.sever.add = Number(btn.dataset.add || 0);
      updateSever();
    });
  });

  // Specimen 2: МЯСО и БУЛКА
  const bQtyEl = document.getElementById('b-qty');
  const cQtyEl = document.getElementById('c-qty');
  const burgerTotalEl = document.getElementById('burger-total');
  const updateBurger = () => {
    const raw = state.burger.bQty * 490 + state.burger.cQty * 890;
    const total = Math.round(raw * 0.8);
    if (bQtyEl) bQtyEl.textContent = String(state.burger.bQty);
    if (cQtyEl) cQtyEl.textContent = String(state.burger.cQty);
    if (burgerTotalEl) burgerTotalEl.textContent = formatRub(total);
    if (activeProject === 'burger') renderPayload();
  };

  document.getElementById('b-minus')?.addEventListener('click', () => {
    state.burger.bQty = Math.max(0, state.burger.bQty - 1);
    updateBurger();
  });
  document.getElementById('b-plus')?.addEventListener('click', () => {
    state.burger.bQty = Math.min(15, state.burger.bQty + 1);
    updateBurger();
  });
  document.getElementById('c-minus')?.addEventListener('click', () => {
    state.burger.cQty = Math.max(0, state.burger.cQty - 1);
    updateBurger();
  });
  document.getElementById('c-plus')?.addEventListener('click', () => {
    state.burger.cQty = Math.min(10, state.burger.cQty + 1);
    updateBurger();
  });

  // Specimen 3: PRIME DETAILING
  const detSlider = document.getElementById('det-slider');
  const detPctEl = document.getElementById('det-pct');
  const detTotalEl = document.getElementById('det-total');

  document.querySelectorAll('.js-det-class').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.js-det-class').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-pressed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      state.detailing.car = btn.dataset.car || 'Кроссовер';
      state.detailing.price = Number(btn.dataset.price || 39000);
      if (detTotalEl) detTotalEl.textContent = formatRub(state.detailing.price);
      if (activeProject === 'detailing') renderPayload();
    });
  });

  if (detSlider) {
    detSlider.addEventListener('input', () => {
      state.detailing.pct = Number(detSlider.value);
      if (detPctEl) detPctEl.textContent = `${state.detailing.pct}%`;
      if (activeProject === 'detailing') renderPayload();
    });
  }

  // Specimen 4: LeadParser
  const parserHotEl = document.getElementById('parser-hot');
  const parserStatusEl = document.getElementById('parser-status');
  document.querySelectorAll('.js-parser-niche').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.js-parser-niche').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-pressed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      state.parser.niche = btn.dataset.niche || 'Автосервисы (Москва)';
      state.parser.total = Number(btn.dataset.count || 142);
      state.parser.hot = Number(btn.dataset.hot || 28);
      if (parserHotEl) parserHotEl.textContent = String(state.parser.hot);
      if (activeProject === 'parser') renderPayload();
    });
  });

  document.getElementById('parser-run-btn')?.addEventListener('click', () => {
    state.parser.hot += 1;
    state.parser.total += 3;
    if (parserHotEl) parserHotEl.textContent = String(state.parser.hot);
    if (parserStatusEl) parserStatusEl.textContent = `Выгружено: ${state.parser.total} записей`;
    if (activeProject === 'parser') renderPayload();
  });

  // Copy JSON
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const orig = copyBtn.textContent;
      try {
        await navigator.clipboard.writeText(previewEl.textContent);
        copyBtn.textContent = 'Скопировано';
      } catch (_) {
        copyBtn.textContent = 'Готово';
      }
      setTimeout(() => {
        copyBtn.textContent = orig;
      }, 1400);
    });
  }

  // Order similar
  if (orderBtn) {
    orderBtn.addEventListener('click', () => {
      const proj = state[activeProject];
      if (proj && typeof window._prefillContact === 'function') {
        window._prefillContact(proj.format, proj.title);
      }
    });
  }

  renderPayload();
}

// ============================================================================
// 3. Pricing Table & 50-Cell Working Control
// ============================================================================
function initFiftyCellMeter() {
  const meterEl = document.getElementById('fifty-meter');
  const priceEl = document.getElementById('meter-price');
  const applyBtn = document.getElementById('meter-apply-btn');
  const baseBtns = document.querySelectorAll('.js-meter-base');
  const addonInputs = document.querySelectorAll('.js-meter-addon');

  if (!meterEl || !priceEl) return;

  const CELL_COUNT = 50;
  const cells = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    const cell = document.createElement('span');
    cell.className = 'meter-cell';
    meterEl.appendChild(cell);
    cells.push(cell);
  }

  let basePrice = 22000;
  let baseFormat = 'Сайт с квизом, калькулятором или корзиной';
  let currentTotal = 28000;

  const updateMeter = () => {
    let total = basePrice;
    addonInputs.forEach((inp) => {
      if (inp.checked) total += Number(inp.dataset.add || 0);
    });
    currentTotal = total;
    priceEl.textContent = `${total.toLocaleString('ru-RU')} ₽`;

    // Scale against 35 000 ₽ max range across 50 mono cells
    const filledCount = Math.max(4, Math.min(CELL_COUNT, Math.round((total / 35000) * CELL_COUNT)));
    cells.forEach((cell, idx) => {
      cell.classList.toggle('is-filled', idx < filledCount);
    });
  };

  baseBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      baseBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-pressed', on);
        b.setAttribute('aria-pressed', String(on));
      });
      basePrice = Number(btn.dataset.price || 15000);
      baseFormat = btn.dataset.format || 'Лендинг под ключ';
      updateMeter();
    });
  });

  addonInputs.forEach((inp) => {
    inp.addEventListener('change', updateMeter);
  });

  document.querySelectorAll('.js-pick-tier').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (typeof window._prefillContact === 'function') {
        window._prefillContact(btn.dataset.format || 'Лендинг под ключ', '');
      }
    });
  });

  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      if (typeof window._prefillContact === 'function') {
        window._prefillContact(baseFormat, `Конфигурация на ${currentTotal.toLocaleString('ru-RU')} ₽`);
      }
    });
  }

  updateMeter();
}

// ============================================================================
// 4. Contact Form & Telegram Bot API Submission
// ============================================================================
function initLeadForm() {
  const form = document.getElementById('lead-form');
  const nameInput = document.getElementById('lead-name');
  const contactInput = document.getElementById('lead-contact');
  const formatSelect = document.getElementById('lead-format');
  const errName = document.getElementById('err-name');
  const errContact = document.getElementById('err-contact');
  const feedbackEl = document.getElementById('form-feedback');
  const submitBtn = document.getElementById('lead-submit-btn');
  const refNote = document.getElementById('ref-note');
  const refText = document.getElementById('ref-note-text');
  const refClear = document.getElementById('ref-clear-btn');

  if (!form) return;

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

  if (refClear && refNote && refText) {
    refClear.addEventListener('click', () => {
      refNote.hidden = true;
      refText.textContent = '';
    });
  }

  window._prefillContact = (formatValue, referenceLabel) => {
    if (formatSelect && formatValue) {
      const exists = Array.from(formatSelect.options).some((opt) => opt.value === formatValue);
      if (exists) formatSelect.value = formatValue;
    }
    if (refNote && refText) {
      if (referenceLabel) {
        refText.textContent = referenceLabel;
        refNote.hidden = false;
      } else {
        refNote.hidden = true;
        refText.textContent = '';
      }
    }
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => nameInput?.focus({ preventScroll: true }), 350);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (feedbackEl) {
      feedbackEl.hidden = true;
      feedbackEl.classList.remove('is-error');
    }

    const okName = validateName();
    const okContact = validateContact();
    if (!okName || !okContact) {
      if (!okName) nameInput?.focus();
      else contactInput?.focus();
      return;
    }

    const name = nameInput.value.trim();
    const contact = contactInput.value.trim();
    const format = formatSelect ? formatSelect.value : 'Другое';
    const ref = refNote && !refNote.hidden && refText ? refText.textContent.trim() : '';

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
      if (refNote && refText) {
        refNote.hidden = true;
        refText.textContent = '';
      }
      if (feedbackEl) {
        feedbackEl.textContent = 'Заявка отправлена. Отвечу в Telegram в течение 15 минут.';
        feedbackEl.hidden = false;
      }
    } catch (err) {
      console.error('Ошибка отправки в Telegram:', err);
      if (feedbackEl) {
        feedbackEl.textContent = 'Не удалось отправить через Bot API. Напишите напрямую в Telegram по ссылке внизу.';
        feedbackEl.classList.add('is-error');
        feedbackEl.hidden = false;
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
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
    console.info('[Telegram Demo Mode] Заявка:\n' + messageHtml.replace(/<[^>]+>/g, ''));
    await new Promise((resolve) => setTimeout(resolve, 350));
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
