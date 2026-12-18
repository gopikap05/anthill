// form endpoint
const FORM_ENDPOINT = '';

(() => {
  'use strict';
  const yr = document.getElementById('year'); if (yr) yr.textContent = new Date().getFullYear();

  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // nav
  const nav = $('#nav'), bar = $('.progress'), panel = $('#navPanel');
  let lastY = 0, ticking = false;
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('scrolled', y > 10);
    nav.classList.toggle('hide', y > lastY && y > 500 && !panel.classList.contains('open'));
    lastY = y;
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // menu
  const toggle = $('#navToggle'), backdrop = $('#navBackdrop');
  $$('.nav-links a', panel).forEach((a, i) => a.style.setProperty('--n', i));
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    panel.classList.toggle('open', open);
    backdrop.classList.toggle('show', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  toggle.addEventListener('click', () => setMenu(!panel.classList.contains('open')));
  backdrop.addEventListener('click', () => setMenu(false));
  $$('a', panel).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));
  addEventListener('resize', () => innerWidth > 980 && setMenu(false));

  // active link
  const links = $$('.nav-links a');
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['overview', 'about', 'story'].forEach(id => { const el = document.getElementById(id); el && spy.observe(el); });

  // reveal
  function countUp(el) {
    const target = parseFloat(el.dataset.count), dec = Number(el.dataset.decimals) || 0;
    if (reduce) { el.textContent = target.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1700;
    (function tick(now) {
      const p = Math.min((now - t0) / dur, 1);
      el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    $$('[data-count]', en.target).forEach(countUp);
    io.unobserve(en.target);
  }), { threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  // accordions
  function accordion(root, itemSel, headSel, openCls = 'open') {
    $$(headSel, root).forEach(head => head.addEventListener('click', () => {
      const item = head.closest(itemSel), willOpen = !item.classList.contains(openCls);
      $$('.' + openCls, root).forEach(o => { o.classList.remove(openCls); $(headSel, o).setAttribute('aria-expanded', 'false'); });
      item.classList.toggle(openCls, willOpen);
      head.setAttribute('aria-expanded', willOpen);
    }));
  }
  $$('[data-accordion]').forEach(r => accordion(r, '.loc-item', '.loc-head'));
  $$('[data-faq]').forEach(r => accordion(r, '.faq-item', '.faq-q'));

  // clubhouse slider
  $$('[data-slider]').forEach(s => {
    const track = $('.club-track', s), behavior = reduce ? 'auto' : 'smooth';
    const step = () => $('.club-card', track).offsetWidth + 24;
    $('.arrow-prev', s).addEventListener('click', () => {
      track.scrollLeft <= 4 ? track.scrollTo({ left: track.scrollWidth, behavior }) : track.scrollBy({ left: -step(), behavior });
    });
    $('.arrow-next', s).addEventListener('click', () => {
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      end ? track.scrollTo({ left: 0, behavior }) : track.scrollBy({ left: step(), behavior });
    });
  });

  // features
  $$('[data-features]').forEach(card => {
    const slides = $$('.feature-slide', card);
    let i = 0;
    const go = n => {
      slides[i].classList.remove('is-active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-active');
    };
    $('.arrow-prev', card).addEventListener('click', () => go(i - 1));
    $('.arrow-next', card).addEventListener('click', () => go(i + 1));
  });

  // toast
  const toast = $('#toast');
  let toastTimer;
  function showToast(msg, type) {
    toast.textContent = msg;
    toast.className = 'toast show is-' + type;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 5000);
  }
  if (toast.classList.contains('show')) toastTimer = setTimeout(() => toast.classList.remove('show'), 6000);

  // forms
  const rules = {
    name:    v => v.trim().length >= 2 || 'Enter your name (min 2 letters).',
    phone:   v => { const d = v.replace(/\D/g, ''); return (d.length >= 10 && d.length <= 13) || 'Enter a valid phone number.'; },
    email:   v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email address.',
    message: v => v.length <= 1000 || 'Message is too long.'
  };
  const wrapOf = input => input.closest('.bar-field, .cf-field');
  function showError(input, msg) {
    const w = wrapOf(input);
    w.classList.toggle('has-error', !!msg);
    $('.err', w).textContent = msg || '';
  }
  function check(input) {
    const r = rules[input.name];
    if (!r) return true;
    const res = r(input.value);
    showError(input, res === true ? '' : res);
    return res === true;
  }

  $$('form[data-form]').forEach(form => {
    const btn = $('button[type=submit]', form);
    const inputs = $$('input[name]:not([name=website]):not([name=source]), textarea', form);

    inputs.forEach(inp => {
      inp.addEventListener('blur', () => inp.value && check(inp));
      inp.addEventListener('input', () => wrapOf(inp).classList.contains('has-error') && check(inp));
    });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ok = inputs.map(check).every(Boolean);
      if (!ok) { showToast('Please correct the highlighted fields.', 'error'); return; }

      btn.classList.add('loading');
      try {
        let data;
        if (FORM_ENDPOINT) {

          const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          data = res.ok ? { ok: true, message: 'Thank you! Our team will contact you shortly.' }
                        : { ok: false, message: 'Something went wrong. Please try again.' };
        } else {

          await new Promise(r => setTimeout(r, 700));
          data = { ok: true, message: 'Thank you! Our team will contact you shortly.' };
        }
        if (data.ok) {
          form.reset();
          inputs.forEach(i => showError(i, ''));
          showToast(data.message, 'success');
        } else {
          Object.entries(data.errors || {}).forEach(([k, m]) => { const f = $(`[name="${k}"]`, form); f && showError(f, m); });
          showToast(data.message || 'Something went wrong.', 'error');
        }
      } catch (err) {
        showToast('Network error. Please try again.', 'error');
      } finally {
        btn.classList.remove('loading');
      }
    });
  });
  // extras
  if (!reduce) {
    const heroBg = $('.hero-bg');
    if (heroBg) addEventListener('scroll', () => {
      if (scrollY < innerHeight) heroBg.style.setProperty('--py', (scrollY * 0.18) + 'px');
    }, { passive: true });

    $$('.club-card').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      card.addEventListener('mouseleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
    });
  }
})();

// mobile
(() => {
  const WHATSAPP = '';
  const q = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)];
  const mq = matchMedia('(max-width:767px)');

  const moves = [];
  const move = (el, place) => { const mark = document.createComment(''); el.before(mark); moves.push({ el, place, mark }); };
  move(q('.bar-form'), el => q('#overview').after(el));
  move(q('.footer-bar-right'), el => q('.footer-info').after(el));
  const faqs = all('.faq-item');
  move(faqs[2], el => faqs[1].before(el));

  const btn = q('.bar-form .btn-text');
  if (WHATSAPP) q('#wa').href = q('#wa').href.replace('wa.me/', 'wa.me/' + WHATSAPP);

  const stats = q('.stats'), dots = q('.dots');
  all('button', dots).forEach((d, i) => d.onclick = () => {
    stats.dataset.page = i;
    all('button', dots).forEach(b => b.classList.toggle('on', b === d));
  });

  const items = all('.am-item'), pager = q('.pager');
  let page = 0;
  const show = () => items.forEach((it, i) => { it.classList.toggle('off', Math.floor(i / 9) !== page); it.classList.toggle('col-end', i % 3 === 2); });
  all('button', pager).forEach(b => b.onclick = () => { page = 1 - page; show(); });
  show();

  const card = q('[data-features]'), slides = all('.feature-slide', card);
  let n = 0;
  const feature = () => slides.forEach((s, i) => { s.classList.toggle('is-active', i === n >> 1); s.dataset.part = n & 1; });
  card.addEventListener('click', e => {
    const a = e.target.closest('.arrow');
    if (!a || !mq.matches) return;
    e.stopPropagation();
    n = (n + (a.classList.contains('arrow-next') ? 1 : -1) + slides.length * 2) % (slides.length * 2);
    feature();
  }, true);

  function apply() {
    moves.forEach(m => mq.matches ? m.place(m.el) : m.mark.after(m.el));
    btn.textContent = mq.matches ? 'Register' : 'Get Cost Sheet';
    if (mq.matches) feature(); else slides.forEach(s => delete s.dataset.part);
  }
  mq.addEventListener('change', apply);
  apply();
})();

// animations
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('words-in'); seen.unobserve(e.target); }
  }), { threshold: 0.4 });
  document.querySelectorAll('h2.display').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', words.join(' '));
    h.innerHTML = words.map((t, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></span>`).join(' ');
    seen.observe(h);
  });

  document.querySelectorAll('.btn').forEach(b => b.addEventListener('pointerdown', e => {
    const box = b.getBoundingClientRect(), dot = document.createElement('i');
    dot.className = 'ripple';
    dot.style.left = e.clientX - box.left + 'px';
    dot.style.top = e.clientY - box.top + 'px';
    b.append(dot);
    setTimeout(() => dot.remove(), 700);
  }));

  [['[data-slider]', 4000], ['[data-features]', 5000]].forEach(([sel, ms]) => {
    const el = document.querySelector(sel);
    if (!el) return;
    let visible = false, busy = false;
    new IntersectionObserver(es => visible = es[0].isIntersecting, { threshold: 0.5 }).observe(el);
    ['pointerenter', 'touchstart', 'focusin'].forEach(t => el.addEventListener(t, () => busy = true, { passive: true }));
    ['pointerleave', 'touchend', 'focusout'].forEach(t => el.addEventListener(t, () => busy = false));
    setInterval(() => { if (visible && !busy && !document.hidden) el.querySelector('.arrow-next').click(); }, ms);
  });
})();

// highlights
(() => {
  const box = document.querySelector('.banner');
  if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const update = () => {
    const r = box.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, 1 - (r.top + r.height / 2 - vh * 0.5) / (vh * 0.5)));
    box.style.setProperty('--s', (0.78 + 0.22 * p).toFixed(3));
  };
  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  addEventListener('resize', update);
  update();
})();