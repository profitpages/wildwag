/* Wildwag — cart.js: AJAX add / change / note, Section Rendering API refresh, drawer open, upsell. */
const W = (window.Wildwag = window.Wildwag || { routes: {}, strings: {} });
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
const toast = (m) => W.utils?.toast(m);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const route = (k, fallback) => `${W.routes?.[k] || fallback}`.replace(/\/?$/, '');

const drawer = () => $('[data-cart-drawer]');
const openDrawer = (opener) => {
  const d = drawer();
  if (!d) return false;
  if (W.utils) W.utils.openDialog(d, opener); else d.showModal();
  return true;
};

/* Sections re-rendered after every cart mutation: drawer, header badge, and any cart-page section marked data-cart-section. */
const sectionIds = () => {
  const ids = ['cart-icon-bubble'];
  if (drawer()) ids.push('cart-drawer');
  $$('[data-cart-section]').forEach((el) => ids.push(el.dataset.cartSection));
  return [...new Set(ids)];
};

const renderSections = (sections = {}) => {
  const active = document.activeElement;
  const focusId = active?.id || active?.closest('[data-line]')?.querySelector('.qty__input')?.id;

  const oldPct = {};
  document.querySelectorAll('.ship-bar__fill').forEach((f, i) => { oldPct[i] = f.style.getPropertyValue('--pct'); });

  Object.entries(sections).forEach(([id, html]) => {
    if (!html) return;
    const doc = parse(html);
    if (id === 'cart-drawer') {
      const next = $('[data-cart-drawer-content]', doc);
      const cur = $('[data-cart-drawer-content]');
      if (next && cur) cur.replaceWith(next);
    } else if (id === 'cart-icon-bubble') {
      const next = $('[data-cart-count]', doc);
      $$('[data-cart-count]').forEach((cur) => next && cur.replaceWith(next.cloneNode(true)));
    } else {
      const host = $(`[data-cart-section="${id}"]`);
      const next = $(`[data-cart-section="${id}"]`, doc);
      if (host && next) host.replaceWith(next);
    }
  });

  // Free-shipping bars glide from their previous value (transform only)
  if (W.animations !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.ship-bar__fill').forEach((f, i) => {
      const next = f.style.getPropertyValue('--pct');
      if (oldPct[i] === undefined || oldPct[i] === next) return;
      f.style.setProperty('--pct', oldPct[i]);
      requestAnimationFrame(() => requestAnimationFrame(() => f.style.setProperty('--pct', next)));
    });
  }

  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) el.focus({ preventScroll: true });
    else if (drawer()?.open) $('[data-cart-close]', drawer())?.focus({ preventScroll: true });
  }
  document.dispatchEvent(new CustomEvent('cart:updated'));
};

const popBadge = () => {
  $$('[data-cart-count]').forEach((b) => {
    b.classList.remove('is-popping');
    void b.offsetWidth;
    b.classList.add('is-popping');
  });
};

const post = async (url, body) => {
  const isForm = body instanceof FormData;
  const res = await fetch(url, {
    method: 'POST',
    headers: isForm ? { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } : { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: isForm ? body : JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status) throw Object.assign(new Error(data.description || data.message || W.strings.error), { data });
  return data;
};

const setBusy = (on) => {
  drawer()?.classList.toggle('is-busy', on);
  $$('[data-cart-section]').forEach((el) => el.classList.toggle('is-busy', on));
};

/* ---------- Add to cart (product form, quick add, upsell) ---------- */
document.addEventListener('submit', async (e) => {
  const form = e.target.closest('[data-product-form]');
  if (!form) return;
  if (W.cartType === 'page' && !form.hasAttribute('data-ajax-always')) return; // native submit → cart page

  e.preventDefault();
  const btn = form.querySelector('[type="submit"][name="add"]') || form.querySelector('[type="submit"]');
  if (btn?.getAttribute('aria-disabled') === 'true' || btn?.classList.contains('is-loading')) return;

  const label = btn?.querySelector('[data-add-label]');
  const originalLabel = label?.textContent;
  btn?.classList.add('is-loading');
  btn?.setAttribute('aria-busy', 'true');

  const fd = new FormData(form);
  fd.append('sections', sectionIds().join(','));
  fd.append('sections_url', window.location.pathname);

  try {
    const data = await post(`${route('cartAdd', '/cart/add')}.js`, fd);
    renderSections(data.sections);
    popBadge();
    btn?.classList.remove('is-loading');
    btn?.classList.add('is-added');
    if (label) label.textContent = W.strings.added;
    form.dispatchEvent(new CustomEvent('cart:added', { bubbles: true, detail: data }));
    setTimeout(() => {
      btn?.classList.remove('is-added');
      if (label && originalLabel) label.textContent = originalLabel;
    }, 1600);

    const inDrawer = form.closest('[data-cart-drawer]');
    if (!inDrawer) {
      // Let the "Added!" pop register before the drawer slides in (instant when animations are off)
      const delay = W.animations === false || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380;
      setTimeout(() => {
        const d = drawer();
        if (!d) { toast(W.strings.added); return; }
        // Confirmation line at the top of the drawer; the next cart render removes it
        const body = d.querySelector('.cart-drawer__body');
        if (body && !body.querySelector('.cart-drawer__added')) {
          const note = document.createElement('p');
          note.className = 'cart-drawer__added';
          note.setAttribute('role', 'status');
          note.textContent = `✓ ${W.strings.added}`;
          body.prepend(note);
        }
        openDrawer(btn);
      }, delay);
    }
  } catch (err) {
    btn?.classList.remove('is-loading');
    toast(err.message || W.strings.error);
  } finally {
    btn?.removeAttribute('aria-busy');
  }
});

/* ---------- Change line quantity / remove ---------- */
const changeLine = async (line, quantity) => {
  const row = $$(`[data-line="${line}"]`).find((el) => el.matches('li, tr, .cart-line'));
  row?.classList.add('is-updating');
  setBusy(true);
  try {
    const data = await post(`${route('cartChange', '/cart/change')}.js`, {
      line: Number(line), quantity, sections: sectionIds(), sections_url: window.location.pathname
    });
    renderSections(data.sections);
    popBadge();
  } catch (err) {
    toast(err.message || W.strings.error);
    // Resync from the server so the UI never shows a quantity the cart rejected
    const res = await fetch(`${window.location.pathname}?sections=${sectionIds().join(',')}`).catch(() => null);
    if (res?.ok) renderSections(await res.json());
  } finally {
    setBusy(false);
  }
};

const queueLine = new Map();
document.addEventListener('change', (e) => {
  const input = e.target.closest('input[data-line]');
  if (!input || !input.closest('[data-cart-drawer], [data-cart-section]')) return;
  const line = input.dataset.line;
  clearTimeout(queueLine.get(line));
  queueLine.set(line, setTimeout(() => changeLine(line, Math.max(0, parseInt(input.value, 10) || 0)), 280));
});

document.addEventListener('click', (e) => {
  const remove = e.target.closest('[data-cart-remove]');
  if (remove) { e.preventDefault(); changeLine(remove.dataset.cartRemove, 0); return; }

  const open = e.target.closest('[data-cart-open]');
  if (open && W.cartType === 'drawer' && !document.body.classList.contains('template-cart')) {
    if (openDrawer(open)) e.preventDefault();
    return;
  }
  if (e.target.closest('[data-cart-close]')) drawer()?.close();
});

/* ---------- Order note ---------- */
const saveNote = debounce((note) => {
  post(`${route('cartUpdate', '/cart/update')}.js`, { note }).catch(() => toast(W.strings.error));
}, 500);
document.addEventListener('input', (e) => {
  if (e.target.matches('[data-cart-note]')) saveNote(e.target.value);
});

/* ---------- Upsell (product recommendations, fetched when the drawer renders it) ---------- */
class CartUpsell extends HTMLElement {
  connectedCallback() {
    if (this.loaded || !this.dataset.url) return;
    this.loaded = true;
    fetch(this.dataset.url)
      .then((r) => r.text())
      .then((html) => {
        const inner = $('.cart-upsell', parse(html));
        if (inner) this.replaceChildren(inner);
      })
      .catch(() => {});
  }
}
if (!customElements.get('cart-upsell')) customElements.define('cart-upsell', CartUpsell);

W.cart = { open: openDrawer, render: renderSections, change: changeLine, sectionIds };

/* ---------- Profit Pages add-ons (assets/pp-addons.js) ---------- */
// The add-ons' script changes the cart itself; Wildwag re-renders its drawer and badge, then opens it.
document.addEventListener('pp:cart-updated', async () => {
  const res = await fetch(`${window.location.pathname}?sections=${sectionIds().join(',')}`).catch(() => null);
  if (res?.ok) renderSections(await res.json());
});
document.addEventListener('pp:added', () => { popBadge(); openDrawer(); });
document.addEventListener('pp:error', (e) => toast(e.detail?.message || W.strings.error));
// Picking a quantity tier sets the quantity stepper, so the two never disagree.
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-pp-qb-tier]');
  if (!t) return;
  const form = document.getElementById(t.closest('[data-pp-qb]')?.dataset.form || '');
  const q = form?.querySelector('[name="quantity"]');
  if (q) q.value = t.value;
});
// Tier and bundle prices follow the chosen variant: re-render them from the section.
document.addEventListener('variant:change', async (e) => {
  const scope = e.target.closest('[data-product-scope]');
  const id = e.detail?.variant?.id;
  if (!scope || !id || !scope.querySelector('[data-pp-qb], [data-pp-bundle]')) return;
  const tier = scope.querySelector('[data-pp-qb-tier]:checked')?.value;
  const res = await fetch(`${window.location.pathname}?variant=${id}&section_id=${scope.dataset.section}`).catch(() => null);
  if (!res?.ok) return;
  const doc = parse(await res.text());
  ['[data-pp-qb]', '[data-pp-bundle]'].forEach((sel) => {
    const a = doc.querySelector(sel); const b = scope.querySelector(sel);
    if (a && b) b.innerHTML = a.innerHTML;
  });
  if (tier) { const t = scope.querySelector(`[data-pp-qb-tier][value="${tier}"]`); if (t) t.checked = true; }
});
