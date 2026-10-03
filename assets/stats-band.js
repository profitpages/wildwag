/* Wildwag — <stats-band>: counts the numeric part of each stat up once when visible (text content only, no layout
   animation). Skipped for reduced motion / animations off; the final value is always in the HTML for crawlers. */
class StatsBand extends HTMLElement {
  connectedCallback() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.classList.contains('motion-on') || !('IntersectionObserver' in window)) return;
    const els = Array.from(this.querySelectorAll('[data-count]'));
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      this.count(en.target);
    }), { threshold: 0.5 });
    els.forEach((el) => io.observe(el));
  }
  count(el) {
    const final = el.textContent.trim();
    const m = final.match(/^(\D*)([\d.,]+)(.*)$/);
    if (!m) return;
    const [, pre, num, post] = m;
    const decimals = (num.split('.')[1] || '').length;
    const target = parseFloat(num.replace(/,/g, ''));
    if (!Number.isFinite(target) || target === 0) return;
    const fmt = new Intl.NumberFormat(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: num.includes(',') });
    const start = performance.now(); const dur = 1100;
    el.setAttribute('aria-label', final);
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - (1 - t) ** 3;
      el.textContent = pre + fmt.format(target * eased) + post;
      if (t < 1) requestAnimationFrame(step); else { el.textContent = final; el.removeAttribute('aria-label'); }
    };
    requestAnimationFrame(step);
  }
}
if (!customElements.get('stats-band')) customElements.define('stats-band', StatsBand);
