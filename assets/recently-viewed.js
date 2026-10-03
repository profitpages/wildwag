/* Wildwag — recently viewed. History lives only in this browser (localStorage, newest first, max 12 handles). */
const KEY = 'wildwag:recent';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12))); } catch { /* storage blocked */ } };

export const recordView = (handle) => {
  if (!handle) return;
  write([handle, ...read().filter((h) => h !== handle)]);
};
window.Wildwag = Object.assign(window.Wildwag || {}, { recordView });

class RecentlyViewed extends HTMLElement {
  connectedCallback() {
    const current = this.dataset.current;
    const handles = read().filter((h) => h !== current).slice(0, Number(this.dataset.limit) || 4);
    if (current) recordView(current);
    this.querySelector('[data-recent-clear]')?.addEventListener('click', () => { write(current ? [current] : []); this.hidden = true; });
    if (!handles.length) return;
    // The section is hidden (display: none) until it has cards, so it can't be observed; load once the page is idle
    const go = () => this.load(handles);
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 800);
  }

  async load(handles) {
    const root = (window.Wildwag?.routes?.root || '/').replace(/\/?$/, '/');
    const results = await Promise.all(handles.map((h) =>
      fetch(`${root}products/${encodeURIComponent(h)}?section_id=card-product`)
        .then((r) => (r.ok ? r.text() : ''))
        .catch(() => '')));
    const list = this.querySelector('[data-recent-list]');
    const live = [];
    results.forEach((html, i) => {
      const li = html && new DOMParser().parseFromString(html, 'text/html').querySelector('[data-grid-item]');
      if (li) { list.appendChild(li); live.push(handles[i]); }
    });
    // Forget products that no longer exist
    if (live.length !== handles.length) write(read().filter((h) => live.includes(h) || !handles.includes(h)));
    if (live.length) {
      this.hidden = false;
      document.dispatchEvent(new CustomEvent('reveal:refresh'));
    }
  }
}
if (!customElements.get('recently-viewed')) customElements.define('recently-viewed', RecentlyViewed);
