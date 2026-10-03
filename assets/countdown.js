/* Wildwag — <count-down>: ticks once a second (pauses while the tab is hidden); handles the ended state. */
class CountDown extends HTMLElement {
  connectedCallback() {
    this.end = new Date(this.dataset.end).getTime();
    this.els = {};
    this.querySelectorAll('[data-cd]').forEach((el) => { this.els[el.dataset.cd] = el; });
    if (Number.isNaN(this.end)) { this.querySelector('[data-cd-timer]')?.setAttribute('hidden', ''); return; }
    this.tick();
    this.timer = setInterval(() => { if (!document.hidden) this.tick(); }, 1000);
  }
  disconnectedCallback() { clearInterval(this.timer); }
  tick() {
    let left = Math.max(0, Math.floor((this.end - Date.now()) / 1000));
    if (left === 0) { this.finish(); return; }
    const d = Math.floor(left / 86400); left -= d * 86400;
    const h = Math.floor(left / 3600); left -= h * 3600;
    const m = Math.floor(left / 60); const s = left - m * 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (this.els.days) this.els.days.textContent = pad(d);
    if (this.els.hours) this.els.hours.textContent = pad(h);
    if (this.els.minutes) this.els.minutes.textContent = pad(m);
    if (this.els.seconds) this.els.seconds.textContent = pad(s);
  }
  finish() {
    clearInterval(this.timer);
    if (this.dataset.ended === 'hide' && !window.Shopify?.designMode) {
      this.closest('.shopify-section')?.setAttribute('hidden', '');
      return;
    }
    this.querySelector('[data-cd-timer]')?.setAttribute('hidden', '');
    this.querySelector('[data-cd-ended]')?.removeAttribute('hidden');
  }
}
if (!customElements.get('count-down')) customElements.define('count-down', CountDown);
