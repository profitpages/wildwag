/* Wildwag — <reviews-carousel>: one quote at a time, prev/next, optional auto-rotate (pauses on hover/focus, never with reduced motion). */
class ReviewsCarousel extends HTMLElement {
  connectedCallback() {
    this.slides = Array.from(this.querySelectorAll('.review'));
    this.counter = this.querySelector('[data-review-index]');
    this.i = 0;
    if (this.slides.length < 2) return;
    this.querySelectorAll('[data-review]').forEach((b) => b.addEventListener('click', () => this.go(this.i + (b.dataset.review === 'next' ? 1 : -1))));
    this.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') this.go(this.i + 1);
      if (e.key === 'ArrowLeft') this.go(this.i - 1);
    });
    if (this.dataset.autoplay === 'true' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ['mouseenter', 'focusin'].forEach((ev) => this.addEventListener(ev, () => { this.paused = true; }));
      ['mouseleave', 'focusout'].forEach((ev) => this.addEventListener(ev, () => { this.paused = false; }));
      this.timer = setInterval(() => { if (!this.paused && !document.hidden) this.go(this.i + 1); }, Number(this.dataset.interval) || 7000);
    }
    // Theme editor: jump to the selected review block
    document.addEventListener('shopify:block:select', (e) => {
      const idx = this.slides.findIndex((s) => s.contains(e.target) || s === e.target);
      if (idx > -1) this.go(idx);
    });
  }
  disconnectedCallback() { clearInterval(this.timer); }
  go(n) {
    const next = (n + this.slides.length) % this.slides.length;
    if (next === this.i) return;
    this.slides[this.i].classList.remove('is-active');
    this.slides[this.i].hidden = true;
    this.i = next;
    this.slides[this.i].hidden = false;
    this.slides[this.i].classList.add('is-active');
    if (this.counter) this.counter.textContent = String(this.i + 1);
  }
}
if (!customElements.get('reviews-carousel')) customElements.define('reviews-carousel', ReviewsCarousel);
