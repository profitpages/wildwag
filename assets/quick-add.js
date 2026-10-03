/* Wildwag — quick add for multi-variant products: one shared dialog whose content comes from
   /products/<handle>?section_id=quick-add (sections/quick-add.liquid). Loaded by sections that render product cards. */
const W = window.Wildwag || {};
let dialog;

const ensureDialog = () => {
  if (dialog) return dialog;
  dialog = document.createElement('dialog');
  dialog.className = 'quick-add tone-cream';
  dialog.setAttribute('aria-label', W.strings?.quickAdd || 'Quick add');
  dialog.innerHTML = `<button class="icon-button quick-add__close" type="button" aria-label="${W.strings?.close || 'Close'}">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    <div class="quick-add__body" data-quick-add-body></div>`;
  dialog.querySelector('.quick-add__close').addEventListener('click', () => dialog.close());
  // Close after a successful add; cart.js then slides the drawer in
  dialog.addEventListener('cart:added', () => setTimeout(() => dialog.close(), 250));
  document.body.appendChild(dialog);
  return dialog;
};

document.addEventListener('click', async (e) => {
  const trigger = e.target.closest('[data-quick-add]');
  if (!trigger) return;
  e.preventDefault();
  const d = ensureDialog();
  const body = d.querySelector('[data-quick-add-body]');
  body.replaceChildren();
  body.classList.add('is-loading');
  if (W.utils) W.utils.openDialog(d, trigger); else d.showModal();
  try {
    const url = new URL(trigger.dataset.quickAdd, window.location.origin);
    url.searchParams.set('section_id', 'quick-add');
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const content = doc.querySelector('[data-product-scope]');
    if (!content) throw new Error('empty');
    body.replaceChildren(content);
    content.querySelector('input:checked, [name="add"]')?.focus({ preventScroll: true });
  } catch {
    window.location.href = trigger.dataset.quickAdd;
  } finally {
    body.classList.remove('is-loading');
  }
});
