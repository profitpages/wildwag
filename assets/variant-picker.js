/* Wildwag — <variant-picker>: maps option choices to a variant, updates the form's hidden id, price,
   button state and option availability, then emits `variant:change` (the product page listens for media/URL). */
const W = window.Wildwag || {};
const money = (c) => (W.utils ? W.utils.formatMoney(c) : (c / 100).toFixed(2));
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export const priceHTML = (v, opts = {}) => {
  const s = W.strings || {};
  const price = opts.price ?? v.price;
  const compare = opts.compare ?? v.compare_at_price;
  const sale = compare && compare > price;
  let html = sale ? `<span class="visually-hidden">${esc(s.salePrice || '')}</span>` : '';
  html += `<span class="price__current">${money(price)}</span>`;
  if (sale) {
    html += `<span class="visually-hidden">${esc(s.regularPrice || '')}</span><s class="price__compare">${money(compare)}</s>`;
    const pct = Math.round(((compare - price) * 100) / compare);
    if (opts.showSave !== false) html += `<span class="chip-save">${esc((s.savePercent || '-[percent]%').split('[percent]').join(pct))}</span>`;
  }
  return html;
};

W.priceHTML = priceHTML;

class VariantPicker extends HTMLElement {
  connectedCallback() {
    try { this.variants = JSON.parse(this.querySelector('[data-variants]').textContent); } catch { this.variants = []; }
    this.form = document.getElementById(this.dataset.form);
    this.addEventListener('change', () => this.update());
  }
  selected() {
    return Array.from(this.querySelectorAll('fieldset')).map((fs) => fs.querySelector('input:checked')?.value);
  }
  update() {
    const sel = this.selected();
    const variant = this.variants.find((v) => v.options.every((o, i) => o === sel[i]));
    this.querySelectorAll('fieldset').forEach((fs, i) => {
      const label = fs.querySelector('[data-selected-value]');
      if (label) label.textContent = sel[i] || '';
      fs.querySelectorAll('input').forEach((input) => {
        const ok = this.variants.some((v) => v.available && v.options[i] === input.value && v.options.every((o, j) => j === i || o === sel[j]));
        input.classList.toggle('is-unavailable', !ok);
      });
    });
    this.apply(variant);
  }
  apply(variant) {
    const scope = this.closest('[data-product-scope]') || document;
    const idInput = this.form?.querySelector('[name="id"]');
    if (idInput && variant) idInput.value = variant.id;

    const s = W.strings || {};
    const btn = this.form?.querySelector('[name="add"]');
    const label = btn?.querySelector('[data-add-label]');
    if (btn) {
      btn.disabled = !(variant && variant.available);
      if (label) label.textContent = !variant ? s.unavailable : variant.available ? (label.dataset.default || s.addToCart) : s.soldOut;
    }
    if (variant) scope.querySelectorAll('[data-price]').forEach((wrap) => {
      const el = wrap.querySelector('.price') || wrap;
      el.innerHTML = priceHTML(variant, { showSave: wrap.dataset.showSave !== 'false' });
      el.classList.toggle('price--sale', variant.compare_at_price > variant.price);
    });
    if (variant && this.hasAttribute('data-update-url')) {
      const url = new URL(window.location.href);
      url.searchParams.set('variant', variant.id);
      history.replaceState({}, '', url);
    }
    this.dispatchEvent(new CustomEvent('variant:change', { bubbles: true, detail: { variant } }));
  }
}
if (!customElements.get('variant-picker')) customElements.define('variant-picker', VariantPicker);
