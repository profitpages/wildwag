/* Wildwag — theme.js (ES module, loaded deferred on every page).
   Shared helpers live on window.Wildwag.utils so section modules (cart.js, product.js, facets.js) can reuse them. */
const W = (window.Wildwag = window.Wildwag || { routes: {}, strings: {} });

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const define = (name, cls) => { if (!customElements.get(name)) customElements.define(name, cls); };

const toast = (msg) => {
  const el = $('[data-toast]');
  if (!el || !msg) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('is-visible'), 2800);
};

/* Native <dialog> helpers: scroll lock + focus return */
const openDialog = (d, opener) => {
  if (!d || d.open) return;
  d.returnFocus = opener || document.activeElement;
  d.showModal();
  document.documentElement.classList.add('is-locked');
};
const closeDialog = (d) => { if (d && d.open) d.close(); };
document.addEventListener('close', (e) => {
  if (e.target.tagName !== 'DIALOG') return;
  if (!$('dialog[open]')) document.documentElement.classList.remove('is-locked');
  e.target.returnFocus?.focus?.({ preventScroll: true });
}, true);
document.addEventListener('click', (e) => {
  const d = e.target;
  if (d.tagName === 'DIALOG' && d.open) {
    const r = d.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) closeDialog(d);
  }
});

const formatMoney = (cents) => {
  const fmt = W.moneyFormat || '${{amount}}';
  const v = Number(cents) / 100;
  const fx = (n, d, t = ',', dec = '.') => { const [i, f] = n.toFixed(d).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, t) + (f ? dec + f : ''); };
  return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, (_, k) => ({
    amount_no_decimals: fx(v, 0),
    amount_with_comma_separator: fx(v, 2, '.', ','),
    amount_no_decimals_with_comma_separator: fx(v, 0, '.'),
    amount_with_apostrophe_separator: fx(v, 2, "'")
  }[k] || fx(v, 2)));
};

W.utils = { $, $$, debounce, parse, toast, openDialog, closeDialog, formatMoney, reduceMotion, define };

/* ---------- Header ---------- */
class SiteHeader extends HTMLElement {
  connectedCallback() {
    // --header-h is only read by OTHER elements (sticky offsets, anchors). Never use it to size the header itself,
    // or the header measures itself, grows, re-measures and keeps growing.
    let lastH = 0;
    const setH = () => {
      const h = Math.round(this.getBoundingClientRect().height);
      if (h && h !== lastH) { lastH = h; document.documentElement.style.setProperty('--header-h', `${h}px`); }
    };
    setH();
    new ResizeObserver(setH).observe(this);
    const onScroll = () => this.classList.toggle('is-scrolled', window.scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Dropdowns: hover on mouse devices, click/keyboard for everyone, one open at a time
    const dds = $$('[data-dropdown]', this);
    const hover = matchMedia('(hover: hover) and (pointer: fine)');
    dds.forEach((d) => {
      let t;
      d.addEventListener('mouseenter', () => { if (hover.matches) { clearTimeout(t); d.open = true; } });
      d.addEventListener('mouseleave', () => { if (hover.matches) t = setTimeout(() => { d.open = false; }, 140); });
      d.addEventListener('toggle', () => { if (d.open) dds.forEach((o) => { if (o !== d) o.open = false; }); });
    });
    document.addEventListener('click', (e) => { if (!this.contains(e.target)) dds.forEach((d) => { d.open = false; }); });
    this.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const open = dds.find((d) => d.open);
      if (open) { open.open = false; $('summary', open).focus(); }
    });

    // Mobile menu drawer
    const drawer = $('[data-menu-drawer]', this);
    const opener = $('[data-menu-open]', this);
    opener?.addEventListener('click', () => { openDialog(drawer, opener); opener.setAttribute('aria-expanded', 'true'); });
    $('[data-menu-close]', this)?.addEventListener('click', () => closeDialog(drawer));
    drawer?.addEventListener('close', () => opener?.setAttribute('aria-expanded', 'false'));
  }
}
define('site-header', SiteHeader);

/* ---------- Announcement bar ---------- */
class AnnouncementBar extends HTMLElement {
  connectedCallback() {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => this.classList.toggle('is-offscreen', !en.isIntersecting)).observe(this);
    }
    if (this.dataset.mode !== 'rotate') return;
    this.items = $$('.announcement__item', this);
    this.i = 0;
    this.show(0);
    if (this.items.length < 2) return;
    $$('[data-announce]', this).forEach((b) => b.addEventListener('click', () => this.show(this.i + (b.dataset.announce === 'next' ? 1 : -1))));
    ['mouseenter', 'focusin'].forEach((ev) => this.addEventListener(ev, () => { this.paused = true; }));
    ['mouseleave', 'focusout'].forEach((ev) => this.addEventListener(ev, () => { this.paused = false; }));
    if (!reduceMotion()) setInterval(() => { if (!this.paused) this.show(this.i + 1); }, Number(this.dataset.interval) || 5000);
  }
  show(n) {
    this.i = (n + this.items.length) % this.items.length;
    this.items.forEach((it, k) => { it.classList.toggle('is-active', k === this.i); it.setAttribute('aria-hidden', String(k !== this.i)); });
  }
}
define('announcement-bar', AnnouncementBar);

/* ---------- Search modal + predictive search ---------- */
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-search-open]');
  const modal = $('[data-search-modal]');
  if (open && modal) {
    e.preventDefault();
    closeDialog($('[data-menu-drawer]'));
    openDialog(modal, open);
    setTimeout(() => $('[data-search-input]', modal)?.focus(), 30);
  }
  if (e.target.closest('[data-search-close]')) closeDialog(e.target.closest('dialog'));
});

class PredictiveSearch extends HTMLElement {
  connectedCallback() {
    this.input = $('[data-search-input]', this);
    this.results = $('[data-search-results]', this);
    if (!this.input || !this.results) return;
    this.input.addEventListener('input', debounce(() => this.search(), 260));
    this.input.addEventListener('keydown', (e) => this.keys(e));
  }
  async search() {
    const q = this.input.value.trim();
    this.controller?.abort();
    if (q.length < 2) { this.results.innerHTML = ''; this.input.setAttribute('aria-expanded', 'false'); return; }
    this.controller = new AbortController();
    try {
      const url = `${this.dataset.url}?q=${encodeURIComponent(q)}&resources[type]=product,collection,page,article,query&resources[limit]=6&resources[options][unavailable_products]=last&section_id=predictive-search`;
      const res = await fetch(url, { signal: this.controller.signal });
      if (!res.ok) throw new Error(res.status);
      const inner = $('.predictive__inner', parse(await res.text()));
      this.results.innerHTML = inner ? inner.outerHTML : '';
      this.input.setAttribute('aria-expanded', String(!!inner));
      this.active = -1;
    } catch (err) {
      if (err.name !== 'AbortError') this.results.innerHTML = '';
    }
  }
  keys(e) {
    const opts = $$('[role="option"]', this.results);
    if (!opts.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    if (e.key === 'Enter') { if (this.active > -1) { e.preventDefault(); $('a', opts[this.active])?.click(); } return; }
    e.preventDefault();
    this.active = Math.max(-1, Math.min(opts.length - 1, (this.active ?? -1) + (e.key === 'ArrowDown' ? 1 : -1)));
    opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === this.active)));
    opts[this.active]?.scrollIntoView({ block: 'nearest' });
  }
}
define('predictive-search', PredictiveSearch);

/* ---------- Quantity stepper ---------- */
class QuantityStepper extends HTMLElement {
  connectedCallback() {
    this.input = $('input', this);
    this.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || !this.input) return;
      const min = Number(this.input.min || 0);
      const max = this.input.max ? Number(this.input.max) : Infinity;
      const v = Number(this.input.value || 0) + (b.name === 'plus' ? 1 : -1);
      const next = Math.max(min, Math.min(max, v));
      if (next === Number(this.input.value)) return;
      this.input.value = next;
      this.input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
}
define('quantity-stepper', QuantityStepper);

/* ---------- Footer link lists: accordions on mobile, open on tablet/desktop ---------- */
const footerMQ = matchMedia('(min-width: 750px)');
const syncFooter = () => $$('[data-footer-accordion]').forEach((d) => { d.open = footerMQ.matches; });
syncFooter();
footerMQ.addEventListener('change', syncFooter);

/* ---------- Misc ---------- */
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-autosubmit]')) e.target.form?.submit();
});
document.addEventListener('shopify:section:load', () => syncFooter());
