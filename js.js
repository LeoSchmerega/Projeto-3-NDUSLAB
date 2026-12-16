/* =========================================================
   1. HEADER
   ========================================================= */
(() => {
  const header = document.getElementById('h3Header');
  if (!header) return;

  const desktop = matchMedia('(min-width: 992px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --h3-header-h: espaço reservado pelo .h3-header-space.
     --h3-topbar-h: quanto o header sobe ao rolar (esconde só a topbar).
     A altura do header não muda com o scroll, então a medição vale em qualquer posição. */
  const root = document.documentElement;
  const topbar = header.querySelector('.h3-topbar');
  const measure = () => {
    root.style.setProperty('--h3-header-h', header.offsetHeight + 'px');
    root.style.setProperty('--h3-topbar-h', (topbar ? topbar.offsetHeight : 0) + 'px');
  };
  measure();
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(header);
  else window.addEventListener('resize', measure, { passive: true });

  /* Esconde a topbar ao rolar, com histerese (entra > 80px, sai < 10px) */
  const ON = 80, OFF = 10;
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const scrolled = header.classList.contains('is-scrolled');
    if (!scrolled && y > ON) header.classList.add('is-scrolled');
    else if (scrolled && y < OFF) header.classList.remove('is-scrolled');
  };
  onScroll();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* Mensagens rotativas da topbar */
  const msgs = header.querySelectorAll('.h3-ticker p');
  if (msgs.length > 1 && !reduce) {
    let i = 0;
    setInterval(() => {
      const cur = msgs[i];
      cur.classList.remove('is-on');
      cur.classList.add('is-out');
      setTimeout(() => cur.classList.remove('is-out'), 400);
      i = (i + 1) % msgs.length;
      msgs[i].classList.add('is-on');
    }, 3500);
  }

  /* Sugestões da busca */
  const search = header.querySelector('.h3-search');
  const input = header.querySelector('.h3-search__input');
  const suggest = header.querySelector('.h3-suggest');
  if (search && input && suggest) {
    let quiet = false; // evita reabrir ao devolver o foco pelo Esc
    const syncSuggest = () => { suggest.hidden = input.value.trim() !== ''; };
    input.addEventListener('focus', () => { if (!quiet) syncSuggest(); quiet = false; });
    input.addEventListener('click', syncSuggest);
    input.addEventListener('input', syncSuggest);
    document.addEventListener('click', e => { if (!search.contains(e.target)) suggest.hidden = true; });
    search.addEventListener('focusout', e => { if (!search.contains(e.relatedTarget)) suggest.hidden = true; });
    search.addEventListener('keydown', e => {
      if (e.key !== 'Escape' || suggest.hidden) return;
      suggest.hidden = true;
      if (document.activeElement !== input) { quiet = true; input.focus(); }
    });
  }

  /* Mega menu com abas */
  const all = header.querySelector('.h3-all');
  const allBtn = header.querySelector('.h3-all__btn');
  const mega = document.getElementById('h3Mega');
  let megaTimer;
  let hoverOpened = false; // aberto pelo hover: o clique seguinte mantém aberto em vez de fechar
  const setMega = open => {
    clearTimeout(megaTimer);
    if (!open) hoverOpened = false;
    mega.hidden = !open;
    allBtn.setAttribute('aria-expanded', String(open));
  };

  allBtn.addEventListener('click', () => {
    if (hoverOpened) { hoverOpened = false; return; }
    setMega(mega.hidden);
  });
  all.addEventListener('mouseenter', () => {
    if (!desktop.matches) return;
    clearTimeout(megaTimer);
    if (mega.hidden) { setMega(true); hoverOpened = true; }
  });
  all.addEventListener('mouseleave', () => { if (desktop.matches) megaTimer = setTimeout(() => setMega(false), 200); });
  all.addEventListener('focusout', e => { if (desktop.matches && !all.contains(e.relatedTarget)) setMega(false); });
  document.addEventListener('click', e => { if (desktop.matches && !all.contains(e.target)) setMega(false); });

  const tabs = mega.querySelectorAll('.h3-mega__tab');
  const panels = mega.querySelectorAll('.h3-mega__panel');
  const showTab = tab => {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    panels.forEach(p => { p.hidden = p.id !== tab.getAttribute('aria-controls'); });
  };
  tabs.forEach(tab => {
    tab.addEventListener('click', () => showTab(tab));
    tab.addEventListener('mouseenter', () => { if (desktop.matches) showTab(tab); });
  });

  /* Gaveta mobile */
  const burger = header.querySelector('.h3-burger');
  const nav = document.getElementById('h3Nav');
  const overlay = header.querySelector('.h3-overlay');
  const closeBtn = header.querySelector('.h3-drawer__close');

  const setDrawer = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('h3-lock', open);
    if (open) {
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add('is-on'));
      closeBtn.focus();
    } else {
      overlay.classList.remove('is-on');
      setTimeout(() => { overlay.hidden = true; }, 250);
    }
  };
  const isOpen = () => nav.classList.contains('is-open');
  const closeDrawer = () => { setDrawer(false); if (!desktop.matches) burger.focus(); };
  burger.addEventListener('click', () => setDrawer(true));
  closeBtn.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  desktop.addEventListener('change', () => { if (isOpen()) setDrawer(false); setMega(false); });

  /* Mantém o Tab dentro da gaveta aberta */
  nav.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const items = [...nav.querySelectorAll('a[href], button, select, input')]
      .filter(el => el.offsetParent !== null && !el.closest('[hidden]'));
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!mega.hidden) {
      const inMega = mega.contains(document.activeElement);
      setMega(false);
      if (inMega) allBtn.focus();
      if (desktop.matches) return;
    }
    if (isOpen()) closeDrawer();
  });

  /* Contador da cotação (usado pelas vitrines) */
  window.h3UpdateQuote = n => {
    const badge = header.querySelector('[data-quote-count]');
    if (!badge) return;
    badge.textContent = n;
    badge.classList.remove('is-bump');
    void badge.offsetWidth;
    badge.classList.add('is-bump');
  };
})();

/* =========================================================
   2. BANNER PRINCIPAL (carrossel)
   ========================================================= */
(() => {
  const slider = document.querySelector('[data-slider]');
  if (!slider) return;

  const slides = [...slider.querySelectorAll('.h3-slide')];
  const dotsWrap = slider.querySelector('.h3-slider__dots');
  let index = 0;
  const state = { focus: false, hidden: false };

  const sync = () => slider.classList.toggle('is-paused', Object.values(state).some(Boolean));

  const go = i => {
    const focusInSlide = slides[index].contains(document.activeElement);
    index = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      const on = n === index;
      s.classList.toggle('is-on', on);
      s.setAttribute('aria-hidden', String(!on));
      s.inert = !on;
    });
    dots.forEach((d, n) => {
      d.setAttribute('aria-selected', String(n === index));
      d.classList.toggle('is-done', n < index);
    });
    // o slide antigo fica inert: leva o foco para o novo em vez de perdê-lo
    if (focusInSlide) (slides[index].querySelector('a, button') || dots[index]).focus();
  };

  /* Pontos com barra de progresso (o fim da animação troca o slide) */
  const dots = slides.map((_, i) => {
    const b = document.createElement('button');
    b.className = 'h3-dot';
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `Ir para o slide ${i + 1}`);
    b.innerHTML = '<i></i>';
    b.addEventListener('click', () => go(i));
    b.querySelector('i').addEventListener('animationend', () => go(index + 1));
    dotsWrap.appendChild(b);
    return b;
  });
  if (slides.length < 2) slider.querySelector('.h3-slider__ui').hidden = true;

  /* Setas */
  slider.querySelector('[data-prev]').addEventListener('click', () => go(index - 1));
  slider.querySelector('[data-next]').addEventListener('click', () => go(index + 1));

  /* Pausa automática (só com foco de teclado dentro do carrossel ou aba do navegador oculta) */
  // só foco de teclado: clicar numa seta/ponto não deve congelar o autoplay
  slider.addEventListener('focusin', e => { state.focus = e.target.matches(':focus-visible'); sync(); });
  slider.addEventListener('focusout', e => {
    if (!slider.contains(e.relatedTarget)) { state.focus = false; sync(); }
  });
  document.addEventListener('visibilitychange', () => { state.hidden = document.hidden; sync(); });

  /* Teclado */
  slider.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') go(index - 1);
    if (e.key === 'ArrowRight') go(index + 1);
  });

  /* Arrastar no celular */
  let x0 = null;
  slider.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
  slider.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  slider.addEventListener('pointercancel', () => { x0 = null; });

  go(0);
})();

/* =========================================================
   3. COMPRE POR ÁREA (brilho que segue o mouse)
   ========================================================= */
(() => {
  const cards = document.querySelectorAll('.h3-area');
  if (!cards.length || matchMedia('(hover: none)').matches) return;

  cards.forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  });
})();

/* =========================================================
   4. MAIS VENDIDOS (abas, carrossel, barra)
   ========================================================= */
(() => {
  const sec = document.querySelector('.h3-best');
  if (!sec) return;
  const track = sec.querySelector('[data-track]');
  const items = [...track.querySelectorAll('.h3-prod')];
  const thumb = sec.querySelector('.h3-best__thumb');
  const tabs = sec.querySelectorAll('.h3-tab');

  const updateBar = () => {
    const ratio = Math.min(track.clientWidth / track.scrollWidth, 1);
    const max = track.scrollWidth - track.clientWidth;
    thumb.style.width = `${ratio * 100}%`;
    thumb.style.left = max > 0 ? `${(track.scrollLeft / max) * (1 - ratio) * 100}%` : '0';
  };

  const renumber = () => {
    let n = 0;
    items.forEach(it => {
      if (it.hidden) return;
      n++;
      it.querySelector('.h3-prod__rank').textContent = n;
      ['is-r1','is-r2','is-r3'].forEach((c,i) => it.classList.toggle(c, n === i + 1));
    });
  };

  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === tab)));
    const f = tab.dataset.filter;
    items.forEach(it => { it.hidden = f !== 'all' && it.dataset.cat !== f; });
    renumber();
    track.scrollTo({ left: 0, behavior: 'instant' });
    updateBar();
  }));

  const step = () => (items.find(i => !i.hidden)?.offsetWidth || 260) + 20;
  sec.querySelector('[data-best-prev]').addEventListener('click', () => track.scrollBy({ left: -step() }));
  sec.querySelector('[data-best-next]').addEventListener('click', () => track.scrollBy({ left: step() }));
  track.addEventListener('scroll', () => requestAnimationFrame(updateBar), { passive: true });
  window.addEventListener('resize', updateBar);

  renumber();
  updateBar();
})();

/* =========================================================
   COTAÇÃO (global): [data-add] e [data-wa] de qualquer vitrine
   ========================================================= */
(() => {
  const WA = 'https://wa.me/558004440009?text=';
  const nameOf = el => el.closest('.h3-prod')?.querySelector('.h3-prod__name')?.textContent.trim() || 'produto';

  document.querySelectorAll('[data-wa]').forEach(a => {
    a.href = WA + encodeURIComponent(`Olá! Gostaria de cotar: ${nameOf(a)}`);
  });

  const badge = document.querySelector('[data-quote-count]');
  let count = parseInt(badge?.textContent, 10) || 0;

  const toast = document.createElement('div');
  toast.className = 'h3-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let timer;

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-add]');
    if (!btn || btn.classList.contains('is-added')) return;

    btn.classList.add('is-added');
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg><span>Na cotação</span>';

    count++;
    window.h3UpdateQuote?.(count);

    toast.textContent = `✓ ${nameOf(btn)} adicionado. `;
    const link = document.createElement('a');
    link.href = '/quotation/quote/';
    link.textContent = 'Ver cotação';
    toast.appendChild(link);
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('is-on'), 3000);
  });
})();

/* =========================================================
   5. COTAÇÃO EM 3 PASSOS (linha do centro do 1 ao centro do 3)
   ========================================================= */
(() => {
  const list = document.querySelector('[data-steps]');
  if (!list) return;
  const steps = [...list.querySelectorAll('.h3-step')];
  const nums = steps.map(s => s.querySelector('.h3-step__num'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const center = el => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };

  /* Posição e altura da linha (entre os centros dos círculos) */
  const layout = () => {
    const top = list.getBoundingClientRect().top;
    const first = center(nums[0]) - top;
    const last = center(nums[nums.length - 1]) - top;
    list.style.setProperty('--line-top', `${first}px`);
    list.style.setProperty('--line-h', `${last - first}px`);
  };

  let ticking = false;
  const update = () => {
    ticking = false;
    if (reduce) { list.style.setProperty('--p', 1); steps.forEach(s => s.classList.add('is-on')); return; }

    const mid = window.innerHeight * 0.6;
    const first = center(nums[0]);
    const last = center(nums[nums.length - 1]);
    let p = (mid - first) / (last - first);

    /* No fim da página, completa a linha */
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atEnd && last < window.innerHeight) p = 1;

    p = Math.min(Math.max(p, 0), 1);
    list.style.setProperty('--p', p.toFixed(4));

    /* Acende quando a ponta da linha encosta na borda de cima do círculo.
       offsetHeight ignora o scale(1.05), então a borda não "pula" e não pisca. */
    const tip = p >= 1 ? Infinity : mid;
    nums.forEach((n, i) => {
      const edge = center(n) - n.offsetHeight / 2;
      steps[i].classList.toggle('is-on', tip >= edge);
    });
  };

  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const onResize = () => { layout(); onScroll(); };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  if ('ResizeObserver' in window) {
    new ResizeObserver(onResize).observe(list.closest('.h3-how') || list);
  }
  document.querySelectorAll('.h3-how details').forEach(d => d.addEventListener('toggle', onResize));
  window.addEventListener('load', onResize);
  layout();
  update();
})();

/* =========================================================
   8. QUEM SOMOS (contador dos números)
   ========================================================= */
(() => {
  const wrap = document.querySelector('[data-stats]');
  if (!wrap) return;
  const nums = [...wrap.querySelectorAll('[data-count], [data-since]')];
  const year = new Date().getFullYear();
  const target = el => el.dataset.since ? year - Number(el.dataset.since) : Number(el.dataset.count);

  // anos de mercado sempre atualizados, mesmo sem animação
  nums.forEach(el => { el.textContent = target(el); });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  nums.forEach(el => { el.textContent = '0'; });

  const run = el => {
    const end = target(el), dur = 1400, t0 = performance.now();
    const tick = now => {
      const k = Math.min((now - t0) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); // easeOutCubic
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const io = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    nums.forEach(run);
    io.disconnect();
  }, { threshold: 0.4 });
  io.observe(wrap);
})();

/* =========================================================
   9. RODAPÉ (ano automático + voltar ao topo)
   ========================================================= */
(() => {
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  const top = document.querySelector('[data-totop]');
  if (!top) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  top.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    document.querySelector('.h3-logo')?.focus({ preventScroll: true });
  });
})();
/* =========================================================
   DEMO: links de exemplo
   ========================================================= */
(() => {
  let toast = document.querySelector('.h3-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'h3-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  let t;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#"], a[href^="/"]');
    if (!a) return;
    e.preventDefault();
    toast.textContent = 'Página de exemplo: no site, este link abre a página real.';
    toast.classList.add('is-on');
    clearTimeout(t);
    t = setTimeout(() => toast.classList.remove('is-on'), 2500);
  });
})();

/* =========================================================
   ANIMAÇÃO DE ENTRADA NAS SEÇÕES (3, 4, 6, 7 e 8)
   Header, hero, seção 5 e rodapé ficam de fora.
   ========================================================= */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const $ = s => document.querySelector(s);
  const single = [
    ...document.querySelectorAll('.h3-areas .h3-section__head, .h3-best .h3-section__head, .h3-brands .h3-section__head, .h3-spot .h3-section__head'),
    $('.h3-areas__help'), $('.h3-best__track'), $('.h3-brands__feat')
  ].filter(Boolean);
  const groups = ['.h3-areas__grid', '.h3-brands__list', '.h3-spot__grid', '.h3-about__in'].map($).filter(Boolean);

  /* Mostra e, ao fim da animação, devolve o elemento ao CSS original
     (assim o hover com transform dos cards continua funcionando). */
  const show = (el, delay = 0) => {
    el.classList.add('is-in');
    setTimeout(() => {
      el.classList.remove('h3-reveal', 'is-in');
      el.style.transitionDelay = '';
    }, delay + 750);
  };

  single.forEach(el => el.classList.add('h3-reveal'));
  groups.forEach(g => [...g.children].forEach((el, i) => {
    el.classList.add('h3-reveal');
    el.style.transitionDelay = (Math.min(i, 5) * 80) + 'ms';
  }));

  const run = el => groups.includes(el)
    ? [...el.children].forEach((c, i) => show(c, Math.min(i, 5) * 80))
    : show(el);

  if (!('IntersectionObserver' in window)) { [...single, ...groups].forEach(run); return; }

  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    run(e.target);
  }), { threshold: 0.15 });
  [...single, ...groups].forEach(el => io.observe(el));
})();
