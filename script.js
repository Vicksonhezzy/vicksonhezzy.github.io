// Theme: follows the device until the visitor picks a mode with the button.
const root = document.documentElement;
const button = document.querySelector('.mode');
const device = matchMedia('(prefers-color-scheme: dark)');

const deviceTheme = () => (device.matches ? 'dark' : 'light');
const theme = () => root.dataset.theme || deviceTheme();

function label() {
  const dark = theme() === 'dark';
  button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  button.title = button.getAttribute('aria-label');
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0b0b0b' : '#ffffff';
}

function switchTheme() {
  const next = theme() === 'dark' ? 'light' : 'dark';
  // Choosing the device's own mode goes back to following the device.
  if (next === deviceTheme()) delete root.dataset.theme;
  else root.dataset.theme = next;
  try {
    if (root.dataset.theme) localStorage.setItem('theme', next);
    else localStorage.removeItem('theme');
  } catch {} // storage can be blocked; the switch still works for this visit
  label();
}

// The new theme spreads out from the button where the browser supports it.
button.addEventListener('click', async () => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return switchTheme();
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const change = document.startViewTransition(switchTheme);
  try {
    await change.ready;
    root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
  } catch {} // skipped, for example when the tab is hidden; the theme still changes
});
device.addEventListener('change', label);
label();

// Menu: hides while scrolling down, returns as soon as the page scrolls up.
const menu = document.querySelector('.nav');
let last = scrollY;
addEventListener('scroll', () => {
  const y = Math.max(0, Math.min(scrollY, root.scrollHeight - innerHeight)); // ignore bounce at the edges
  if (y === last) return;
  menu.classList.toggle('away', y > last && y > menu.offsetHeight);
  menu.classList.toggle('over', y > 0);
  last = y;
}, { passive: true });

// ---------- Motion (skipped for visitors who prefer less of it) ----------
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // Blocks below the screen rise in when they are reached.
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.remove('wait'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('#work h2, #work .copy, #work .plant > div:first-child, .pair article, #experience h2, .jobs li, .school, #skills h2, dl > div').forEach(el => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add('reveal', 'wait');
    seen.observe(el);
  });

  // Scroll-linked blocks: --p goes from 0 to 1 as each one arrives.
  const clamp = n => Math.max(0, Math.min(1, n));
  const blocks = [...document.querySelectorAll('[data-p]')];
  const progress = {
    enter: (r, h) => (h * .98 - r.top) / (h * .66),
    along: (r, h) => (h * .72 - r.top) / r.height,
    end: (r, h) => (h - r.top) / (Math.min(r.height, h) * .85),
  };
  let queued = false;
  const update = () => {
    queued = false;
    const rects = blocks.map(b => b.getBoundingClientRect());
    blocks.forEach((b, i) => b.style.setProperty('--p', clamp(progress[b.dataset.p](rects[i], innerHeight)).toFixed(4)));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  update();

  // Pointer effects, for a mouse only.
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', e => {
      hero.style.setProperty('--px', (e.clientX / innerWidth * 2 - 1).toFixed(3));
      hero.style.setProperty('--py', (e.clientY / innerHeight * 2 - 1).toFixed(3));
    });
    document.querySelectorAll('#work article').forEach(card => card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    }));
  }
}
