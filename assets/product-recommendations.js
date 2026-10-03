/* Wildwag — <product-recommendations>: fetches its own section with recommendations once it nears the viewport. */
class ProductRecommendations extends HTMLElement {
  connectedCallback() {
    if (this.querySelector('[data-recommendations]') || !this.dataset.url) return;
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      this.load();
    }, { rootMargin: '0px 0px 600px 0px' });
    io.observe(this);
  }
  async load() {
    try {
      const res = await fetch(this.dataset.url);
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      const inner = doc.querySelector('product-recommendations [data-recommendations]');
      if (!inner) { this.remove(); return; }
      this.appendChild(inner);
      document.dispatchEvent(new CustomEvent('reveal:refresh'));
    } catch {
      this.remove();
    }
  }
}
if (!customElements.get('product-recommendations')) customElements.define('product-recommendations', ProductRecommendations);
