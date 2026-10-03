/* Wildwag — product page: gallery (swipe track, thumbs, dots, zoom, 3D), selling plans, delivery dates,
   sticky mobile Add to Cart, low-stock notice, "Added!" message, recently-viewed history. */
const W = window.Wildwag || {};
const money = (c) => (W.utils ? W.utils.formatMoney(c) : (c / 100).toFixed(2));
const priceHTML = (...a) => (window.Wildwag.priceHTML ? window.Wildwag.priceHTML(...a) : '');
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Gallery ---------- */
class ProductGallery extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('[data-track]');
    if (!this.track) return;
    this.slides = Array.from(this.track.children);
    this.thumbs = Array.from(this.querySelectorAll('[data-thumb]'));
    this.dots = Array.from(this.querySelectorAll('.gallery__dot'));
    this.caption = this.querySelector('[data-caption]');
    this.index = Math.max(0, this.slides.findIndex((s) => s.classList.contains('is-active')));
    if (this.index) requestAnimationFrame(() => this.go(this.index, false));

    this.thumbs.forEach((t) => t.addEventListener('click', () => this.go(Number(t.dataset.thumb))));
    this.querySelectorAll('[data-gallery]').forEach((b) => b.addEventListener('click', () => this.go(this.index + (b.dataset.gallery === 'next' ? 1 : -1))));
    this.track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); this.go(this.index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); this.go(this.index - 1); }
    });

    // Swipe / scroll keeps thumbs, dots and caption in sync
    let t;
    this.track.addEventListener('scroll', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const i = Math.round(this.track.scrollLeft / this.track.clientWidth);
        if (i !== this.index) this.mark(i);
      }, 60);
    }, { passive: true });

    // Variant with its own image → show it
    document.addEventListener('variant:change', (e) => {
      const id = e.detail?.variant?.featured_media?.id;
      if (!id || !this.closest('[data-product-scope]')?.contains(e.target)) return;
      const i = this.slides.findIndex((s) => s.dataset.mediaId === String(id));
      if (i > -1) this.go(i);
    });

    // Zoom
    this.dialog = this.querySelector('[data-zoom-dialog]');
    this.addEventListener('click', (e) => {
      const z = e.target.closest('[data-zoom-open]');
      if (z && this.dialog) this.openZoom(Number(z.dataset.zoomOpen), z);
      if (e.target.closest('[data-zoom-close]')) this.dialog?.close();
    });
    // Tapping the image itself also zooms (desktop: zoom-in cursor)
    this.track.addEventListener('click', (e) => {
      const img = e.target.closest('.gallery__slide--image img');
      if (img && this.dialog) this.openZoom(Number(img.closest('[data-index]').dataset.index), img);
    });

    // 3D: load Shopify's model-viewer UI only when a model slide exists
    if (this.querySelector('[data-model]')) this.loadModels();
  }

  go(i, smooth = true) {
    const n = (i + this.slides.length) % this.slides.length;
    this.track.scrollTo({ left: n * this.track.clientWidth, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' });
    this.mark(n);
  }

  mark(i) {
    this.slides[this.index]?.querySelector('video')?.pause();
    this.index = i;
    this.slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
    this.thumbs.forEach((t, k) => {
      t.classList.toggle('is-active', k === i);
      if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    this.dots.forEach((d, k) => d.classList.toggle('is-active', k === i));
    if (this.caption) {
      const meta = JSON.parse(this.closest('[data-product-scope]')?.querySelector('[data-product-meta]')?.textContent || '{}');
      this.caption.textContent = meta.alts?.[i] || '';
    }
  }

  openZoom(i, opener) {
    if (W.utils) W.utils.openDialog(this.dialog, opener); else this.dialog.showModal();
    const target = this.dialog.querySelector(`[data-zoom-index="${i}"]`);
    requestAnimationFrame(() => target?.scrollIntoView({ block: 'start' }));
  }

  loadModels() {
    const init = () => window.Shopify?.loadFeatures?.([{
      name: 'model-viewer-ui', version: '1.0',
      onLoad: (err) => {
        if (err) return;
        this.querySelectorAll('[data-model] model-viewer').forEach((mv) => new window.Shopify.ModelViewerUI(mv));
      }
    }]);
    if (window.Shopify?.loadFeatures) init(); else addEventListener('load', init, { once: true });
  }
}
if (!customElements.get('product-gallery')) customElements.define('product-gallery', ProductGallery);

/* ---------- Selling plans (Subscribe & save) ---------- */
class SellingPlanPicker extends HTMLElement {
  connectedCallback() {
    this.form = document.getElementById(this.dataset.form);
    this.input = this.form?.querySelector('[data-selling-plan-input]');
    this.select = this.querySelector('[data-plan-select]');
    this.freq = this.querySelector('[data-frequency]');
    this.addEventListener('change', () => this.update());
    document.addEventListener('variant:change', (e) => { if (this.scope()?.contains(e.target)) this.update(); });
    this.update();
  }
  scope() { return this.closest('[data-product-scope]'); }
  update() {
    const sub = this.querySelector('[data-subscribe]')?.checked;
    const planId = sub ? (this.select?.value || this.querySelector('[data-subscribe]').value) : '';
    if (this.input) this.input.value = planId;
    if (this.freq) this.freq.hidden = !sub;
    // Price follows the plan's allocation for the current variant
    const picker = this.scope()?.querySelector('variant-picker');
    const idInput = this.form?.querySelector('[name="id"]');
    const variant = picker?.variants?.find((v) => String(v.id) === idInput?.value);
    if (!variant) return;
    const alloc = planId ? variant.selling_plan_allocations?.find((a) => String(a.selling_plan_id) === String(planId)) : null;
    const price = alloc ? alloc.price : variant.price;
    const compare = alloc ? (alloc.compare_at_price || variant.price) : variant.compare_at_price;
    this.scope().querySelectorAll('[data-price]').forEach((wrap) => {
      const el = wrap.querySelector('.price') || wrap;
      el.innerHTML = priceHTML(variant, { price, compare });
    });
    this.scope().dispatchEvent(new CustomEvent('price:change', { bubbles: true, detail: { price } }));
  }
}
if (!customElements.get('selling-plan-picker')) customElements.define('selling-plan-picker', SellingPlanPicker);

/* ---------- Per-section wiring ---------- */
const initProduct = (scope) => {
  if (!scope || scope.dataset.ready) return;
  scope.dataset.ready = 'true';
  const formId = scope.querySelector('[data-product-form]')?.id;
  const buttonPrice = scope.querySelector('[data-button-price]');
  const stickyPrice = scope.querySelector('[data-sticky-price]');
  const stickyBtn = scope.querySelector('[data-sticky-add]');
  const low = scope.querySelector('[data-low-stock]');
  const added = scope.querySelector('[data-added-message]');
  let lowMap = {};
  try { lowMap = JSON.parse(scope.querySelector('[data-product-meta]').textContent).low || {}; } catch { /* none */ }

  const setPrice = (cents) => {
    if (buttonPrice) buttonPrice.textContent = ` · ${money(cents)}`;
    if (stickyPrice) stickyPrice.textContent = money(cents);
  };

  scope.addEventListener('variant:change', (e) => {
    const v = e.detail?.variant;
    if (v) setPrice(v.price);
    if (stickyBtn) {
      stickyBtn.disabled = !(v && v.available);
      stickyBtn.textContent = !v ? W.strings.unavailable : v.available ? W.strings.addToCart : W.strings.soldOut;
    }
    if (low && v) {
      // Inventory isn't in the public variant JSON; the section embeds counts only for low-stock variants
      const qty = lowMap[v.id];
      low.classList.toggle('is-hidden', !qty);
      low.textContent = qty ? (W.strings.lowStock || '').split('[count]').join(qty) : '';
    }
  });
  scope.addEventListener('price:change', (e) => setPrice(e.detail.price));

  // "Added!" line under the button
  scope.addEventListener('cart:added', () => {
    if (!added) return;
    added.hidden = false;
    clearTimeout(added.t);
    added.t = setTimeout(() => { added.hidden = true; }, 4000);
  });

  // Delivery dates
  scope.querySelectorAll('[data-delivery]').forEach((el) => {
    const min = Number(el.dataset.min); const max = Number(el.dataset.max);
    if (!min || !max) return;
    const skip = el.dataset.skipWeekends === 'true';
    const add = (days) => {
      const d = new Date();
      let left = days;
      while (left > 0) {
        d.setDate(d.getDate() + 1);
        if (!skip || (d.getDay() !== 0 && d.getDay() !== 6)) left -= 1;
      }
      return d;
    };
    const fmt = new Intl.DateTimeFormat(document.documentElement.lang || undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    el.textContent = el.dataset.template.split('[start]').join(fmt.format(add(min))).split('[end]').join(fmt.format(add(Math.max(min, max))));
  });

  // Sticky mobile bar: show once the main Add to Cart has scrolled out of view (and not at the footer)
  const sticky = scope.querySelector('sticky-atc');
  const main = scope.querySelector('[data-main-add]');
  if (sticky && main && 'IntersectionObserver' in window) {
    let mainVisible = true; let footerVisible = false;
    const sync = () => {
      const show = !mainVisible && !footerVisible && main.getBoundingClientRect().top < 0;
      sticky.hidden = !show;
      document.body.classList.toggle('has-sticky-atc', show);
    };
    new IntersectionObserver(([en]) => { mainVisible = en.isIntersecting; sync(); }).observe(main);
    const footer = document.querySelector('.site-footer');
    if (footer) new IntersectionObserver(([en]) => { footerVisible = en.isIntersecting; sync(); }).observe(footer);
  }

  // Recently viewed history (kept in this browser only)
  try {
    const meta = JSON.parse(scope.querySelector('[data-product-meta]')?.textContent || '{}');
    if (meta.handle) {
      const KEY = 'wildwag:recent';
      const list = JSON.parse(localStorage.getItem(KEY) || '[]').filter((h) => h !== meta.handle);
      localStorage.setItem(KEY, JSON.stringify([meta.handle, ...list].slice(0, 12)));
    }
  } catch { /* storage blocked */ }

  if (formId) scope.dataset.form = formId;
};

document.querySelectorAll('.product-page[data-product-scope]').forEach(initProduct);
document.addEventListener('shopify:section:load', (e) => initProduct(e.target.querySelector('.product-page[data-product-scope]')));
