/* Wildwag — animations.js: scroll reveal with stagger. Loaded only when animations are enabled in theme settings.
   Elements marked [data-reveal] rise in once; siblings in the same [data-reveal-group] get an 80ms stagger via --i. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const reveal = (root = document) => {
  const els = Array.from(root.querySelectorAll('[data-reveal]:not(.is-in)'));
  if (!els.length) return;
  if (reduce.matches || !('IntersectionObserver' in window) || !document.body.classList.contains('has-reveal')) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  root.querySelectorAll('[data-reveal-group]').forEach((g) => {
    g.querySelectorAll('[data-reveal]').forEach((el, i) => el.style.setProperty('--i', Math.min(i, 8)));
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('is-in');
      io.unobserve(el);
      // Hand the element back to its own transforms (hover lift etc.) once the reveal has played
      const done = (ev) => {
        if (ev.target !== el) return;
        el.removeEventListener('transitionend', done);
        el.removeAttribute('data-reveal');
        el.classList.remove('is-in');
      };
      el.addEventListener('transitionend', done);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach((el) => io.observe(el));
};

reveal();
document.addEventListener('shopify:section:load', (e) => reveal(e.target));
// Content swapped in by AJAX (filters, load more, recommendations)
['facets:updated', 'cart:updated', 'reveal:refresh'].forEach((ev) => document.addEventListener(ev, () => reveal()));
reduce.addEventListener('change', () => reveal());
