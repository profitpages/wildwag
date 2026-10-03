/* Wildwag — <video-reviews>: muted in-view previews, rail arrows, full-size player dialog with prev/next. */
const W = window.Wildwag || {};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.classList.contains('motion-on');

class VideoReviews extends HTMLElement {
  connectedCallback() {
    this.track = this.querySelector('[data-vr-track]');
    this.items = Array.from(this.querySelectorAll('.vr__item'));
    this.modal = this.querySelector('[data-vr-modal]');
    this.body = this.querySelector('[data-vr-body]');

    // Arrows live in the section heading (outside this element)
    this.closest('section')?.querySelectorAll('[data-vr-scroll]').forEach((b) => b.addEventListener('click', () => {
      const card = this.items[0];
      const step = card ? card.getBoundingClientRect().width + 16 : 260;
      this.track.scrollBy({ left: step * Number(b.dataset.vrScroll) * 2, behavior: calm() ? 'auto' : 'smooth' });
    }));

    this.addEventListener('click', (e) => {
      const open = e.target.closest('[data-vr-open]');
      if (open) this.open(Number(open.dataset.vrOpen), open);
      if (e.target.closest('[data-vr-close]')) this.modal.close();
      const step = e.target.closest('[data-vr-step]');
      if (step) this.show(this.current + Number(step.dataset.vrStep));
    });
    this.modal?.addEventListener('close', () => { this.body.replaceChildren(); this.resumePreviews(); });
    this.modal?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') this.show(this.current + 1);
      if (e.key === 'ArrowLeft') this.show(this.current - 1);
    });

    // Muted previews only while visible
    if (this.dataset.autoplay === 'true' && !calm() && 'IntersectionObserver' in window) {
      this.io = new IntersectionObserver((entries) => entries.forEach((en) => {
        const v = en.target.querySelector('video');
        if (!v) return;
        if (en.isIntersecting && !this.modal?.open) { v.muted = true; v.play().catch(() => {}); } else v.pause();
      }), { threshold: 0.6 });
      this.items.forEach((it) => this.io.observe(it));
    }
  }
  disconnectedCallback() { this.io?.disconnect(); }

  open(i, opener) {
    this.items.forEach((it) => it.querySelector('video')?.pause());
    this.show(i);
    if (W.utils) W.utils.openDialog(this.modal, opener); else this.modal.showModal();
  }
  show(i) {
    const playable = this.items.filter((it) => it.querySelector('.vr__play:not([disabled])'));
    if (!playable.length) return;
    let idx = (i + this.items.length) % this.items.length;
    // Skip clips without a video
    for (let n = 0; n < this.items.length && this.items[idx].querySelector('.vr__play[disabled]'); n += 1) idx = (idx + (i < this.current ? -1 : 1) + this.items.length) % this.items.length;
    this.current = idx;
    const tpl = this.items[idx].querySelector('template[data-vr-template]');
    this.body.replaceChildren(tpl.content.cloneNode(true));
    const v = this.body.querySelector('video');
    if (v) { v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }
  }
  resumePreviews() {
    if (!this.io) return;
    this.items.forEach((it) => { this.io.unobserve(it); this.io.observe(it); });
  }
}
if (!customElements.get('video-reviews')) customElements.define('video-reviews', VideoReviews);
