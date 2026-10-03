/* Wildwag — <video-player>: swaps the cover for the real player on click (no third-party scripts until then);
   pauses ambient loops for reduced motion / animations off. */
class VideoPlayer extends HTMLElement {
  connectedCallback() {
    const ambient = this.querySelector('.vp__ambient');
    if (ambient && (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.classList.contains('motion-on'))) {
      ambient.pause();
      ambient.removeAttribute('autoplay');
    }
    this.querySelector('[data-vp-play]')?.addEventListener('click', () => this.play());
  }
  play() {
    const tpl = this.querySelector('template[data-vp-template]');
    if (!tpl || !tpl.content.childElementCount) return;
    const frame = document.createElement('div');
    frame.className = 'vp__frame';
    frame.appendChild(tpl.content.cloneNode(true));
    this.replaceChildren(frame);
    const el = frame.querySelector('video, iframe');
    el?.focus?.();
    el?.play?.().catch(() => {});
  }
}
if (!customElements.get('video-player')) customElements.define('video-player', VideoPlayer);
