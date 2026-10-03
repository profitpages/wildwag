/* Wildwag — <collection-facets>: AJAX filtering, sorting, chips and Load more via the Section Rendering API.
   Every state is a real URL (works without JS, shareable, back/forward aware). */
const W = window.Wildwag || {};
const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

class CollectionFacets extends HTMLElement {
  connectedCallback() {
    this.section = this.dataset.section;
    this.cache = new Map();
    this.drawer = this.querySelector('[data-facets-drawer]');

    this.addEventListener('click', (e) => {
      if (e.target.closest('[data-facets-open]')) { this.openDrawer(e.target.closest('[data-facets-open]')); return; }
      if (e.target.closest('[data-facets-close]')) { this.drawer?.close(); return; }
      const link = e.target.closest('a[data-facet-link]');
      if (link) { e.preventDefault(); this.render(link.href); return; }
      const more = e.target.closest('[data-load-more]');
      if (more) { e.preventDefault(); this.loadMore(more); }
    });

    const onChange = debounce(() => this.render(this.urlFromForm()), 350);
    this.addEventListener('change', (e) => { if (e.target.closest('[data-facets-form]') || e.target.matches('[data-facets-sort]')) onChange(); });
    // Price inputs fire `input` while typing; only re-query once the shopper pauses
    this.addEventListener('input', (e) => { if (e.target.matches('[data-facets-form] input[type="number"]')) onChange(); });
    this.addEventListener('submit', (e) => { if (e.target.matches('[data-facets-form]')) { e.preventDefault(); this.render(this.urlFromForm()); } });

    this.onPop = () => this.render(window.location.href, false);
    window.addEventListener('popstate', this.onPop);
  }
  disconnectedCallback() { window.removeEventListener('popstate', this.onPop); }

  openDrawer(opener) {
    if (!this.drawer) return;
    if (W.utils) W.utils.openDialog(this.drawer, opener); else this.drawer.showModal();
  }

  urlFromForm() {
    const form = this.querySelector('[data-facets-form]');
    const params = new URLSearchParams();
    if (form) new FormData(form).forEach((v, k) => { if (String(v).trim() !== '') params.append(k, v); });
    const sort = this.querySelector('[data-facets-sort]');
    if (sort && !params.has('sort_by')) params.set('sort_by', sort.value);
    return `${this.dataset.url}?${params.toString()}`;
  }

  sectionUrl(url) {
    const u = new URL(url, window.location.origin);
    u.searchParams.set('section_id', this.section);
    return u.toString();
  }

  async fetchSection(url) {
    const key = this.sectionUrl(url);
    if (!this.cache.has(key)) {
      const res = await fetch(key);
      if (!res.ok) throw new Error(String(res.status));
      this.cache.set(key, await res.text());
    }
    return parse(this.cache.get(key));
  }

  async render(url, push = true) {
    this.classList.add('is-loading');
    this.setAttribute('aria-busy', 'true');
    const focusedId = document.activeElement?.id;
    const openGroups = new Set(Array.from(this.querySelectorAll('details.facet[open]')).map((d) => d.id));
    try {
      const doc = await this.fetchSection(url);
      this.querySelectorAll('[data-facets-swap]').forEach((el) => {
        const next = doc.querySelector(`[data-facets-swap="${el.dataset.facetsSwap}"]`);
        if (next) el.replaceWith(next); else if (el.dataset.facetsSwap === 'active-count') el.classList.add('is-empty');
      });
      // Keep whichever filter groups the shopper had open
      this.querySelectorAll('details.facet').forEach((d) => { if (openGroups.has(d.id)) d.open = true; });
      if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
      if (push) {
        const clean = new URL(url, window.location.origin);
        clean.searchParams.delete('section_id');
        clean.searchParams.delete('page');
        history.pushState({ facets: true }, '', clean);
      }
      if (!this.drawer?.open) this.scrollToTop();
      document.dispatchEvent(new CustomEvent('facets:updated'));
    } catch {
      window.location.href = url;
    } finally {
      this.classList.remove('is-loading');
      this.removeAttribute('aria-busy');
    }
  }

  scrollToTop() {
    const top = this.getBoundingClientRect().top;
    if (top < 0) this.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  async loadMore(button) {
    const grid = this.querySelector('[id^="ProductGrid-"]');
    if (!grid) return;
    button.classList.add('is-loading');
    try {
      const doc = await this.fetchSection(button.href);
      const items = Array.from(doc.querySelectorAll('[id^="ProductGrid-"] > [data-grid-item]'));
      const start = grid.querySelectorAll('[data-grid-item]').length;
      items.forEach((li, i) => {
        li.querySelectorAll('[data-reveal]').forEach((el) => el.style.setProperty('--i', String(Math.min(i, 8))));
        grid.appendChild(li);
      });
      const nextWrap = doc.querySelector('[data-load-more-wrap]');
      const wrap = this.querySelector('[data-load-more-wrap]');
      if (nextWrap && wrap) wrap.replaceWith(nextWrap); else wrap?.remove();
      // Numbered pagination below no longer applies to the growing list
      this.querySelector('.pagination')?.remove();
      // Move focus to the first new product so keyboard users continue from there
      grid.querySelectorAll('[data-grid-item]')[start]?.querySelector('a')?.focus({ preventScroll: false });
      document.dispatchEvent(new CustomEvent('facets:updated'));
    } catch {
      window.location.href = button.href;
    } finally {
      button.classList.remove('is-loading');
    }
  }
}
if (!customElements.get('collection-facets')) customElements.define('collection-facets', CollectionFacets);
