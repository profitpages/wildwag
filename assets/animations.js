/* Wildwag — animations.js: scroll reveal. Loaded only when animations are enabled in theme settings.
   - Elements marked [data-reveal] rise in once as they enter the viewport.
   - Stagger only applies between items that appear together (max 4 steps), so long grids never lag behind.
   - Horizontal swipe rows reveal as a whole: cards waiting off-screen to the right are already visible when swiped to.
   - After the reveal plays, the attribute is removed so hover-lift and other transforms work normally. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const STEP = 0.07; // seconds between items appearing together
const MAX_STEPS = 4;

const finish = (el, delay) => {
  // transitionend can be skipped (tab hidden, element off-screen); a timer guarantees cleanup
  const cleanup = () => {
    el.removeAttribute('data-reveal');
    el.classList.remove('is-in');
    el.style.removeProperty('--i');
  };
  setTimeout(cleanup, (delay + 0.6) * 1000 + 80);
};

const show = (els) => {
  els.forEach((el, n) => {
    const step = Math.min(n, MAX_STEPS);
    el.style.setProperty('--i', String(step));
    el.classList.add('is-in');
    finish(el, step * STEP);
  });
};

const isScroller = (el) => {
  const ox = getComputedStyle(el).overflowX;
  return (ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 4;
};

let io;
let heardFromObserver = false;
const observer = () => io || (io = new IntersectionObserver((entries) => {
  heardFromObserver = true;
  const batch = [];
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    io.unobserve(en.target);
    if (en.target.hasAttribute('data-reveal')) batch.push(en.target);
    else batch.push(...en.target.querySelectorAll('[data-reveal]:not(.is-in)')); // a swipe row
  });
  // Keep document order so the stagger reads left→right, top→bottom
  batch.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  show(batch);
}, { rootMargin: '0px 0px -6% 0px', threshold: 0 }));

const reveal = (root = document) => {
  const pending = Array.from(root.querySelectorAll('[data-reveal]:not(.is-in)'));
  if (!pending.length) return;
  if (reduce.matches || !('IntersectionObserver' in window) || !document.body.classList.contains('has-reveal')) {
    pending.forEach((el) => { el.removeAttribute('data-reveal'); });
    return;
  }
  const obs = observer();
  const handled = new Set();
  root.querySelectorAll('[data-reveal-group]').forEach((group) => {
    if (!isScroller(group)) return;
    group.querySelectorAll('[data-reveal]').forEach((el) => handled.add(el));
    obs.observe(group);
  });
  pending.forEach((el) => { if (!handled.has(el)) obs.observe(el); });
  // Safety net: an observer always reports once right after observe(). If it hasn't (page opened in a background
  // tab, throttled frame, broken polyfill), show everything rather than leave content invisible.
  setTimeout(() => {
    if (heardFromObserver) return;
    document.querySelectorAll('[data-reveal]').forEach((el) => el.removeAttribute('data-reveal'));
  }, 2500);
};

reveal();
document.addEventListener('shopify:section:load', (e) => reveal(e.target));
// Content swapped in by AJAX (filters, load more, recently viewed)
['facets:updated', 'cart:updated', 'reveal:refresh'].forEach((ev) => document.addEventListener(ev, () => reveal()));
reduce.addEventListener('change', () => reveal());
