/* Home hero: an intention meets four gates. Each gate opens in turn, revealing the work aimed at it.
   The page ships in its final state (all open); JS rewinds it and plays once, only if motion is welcome. */

export function initHero() {
  const hero = document.querySelector('[data-hero]');
  if (!hero) return;
  const gates = [...hero.querySelectorAll('.gate')];
  const orb = hero.querySelector('.orb--travel');
  const replay = document.querySelector('[data-hero-replay]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timers = [];

  const moveTo = (el) => {
    const h = hero.getBoundingClientRect(); const r = el.getBoundingClientRect();
    orb.style.transform = `translate(${r.left - h.left + r.width / 2}px, ${r.top - h.top + r.height / 2}px)`;
  };
  const open = (i) => { gates[i].classList.add('is-open'); };
  const settle = () => { gates.forEach((g) => g.classList.add('is-open')); hero.classList.remove('is-playing'); hero.classList.add('is-done'); moveTo(hero.querySelector('.path__goal .orb')); };

  const play = () => {
    timers.forEach(clearTimeout); timers = [];
    gates.forEach((g) => g.classList.remove('is-open'));
    hero.classList.remove('is-done'); hero.classList.add('is-playing');
    moveTo(hero.querySelector('.path__start .orb'));
    gates.forEach((g, i) => {
      timers.push(setTimeout(() => moveTo(g.querySelector('.gate__bar')), 700 + i * 1300));
      timers.push(setTimeout(() => open(i), 1100 + i * 1300));
    });
    timers.push(setTimeout(settle, 700 + gates.length * 1300));
  };

  /* Gates can also be opened by hand: tap a gate to open or close it. */
  gates.forEach((g) => g.querySelector('.gate__head').addEventListener('click', () => {
    timers.forEach(clearTimeout); hero.classList.remove('is-playing');
    g.classList.toggle('is-open'); g.querySelector('.gate__head').setAttribute('aria-expanded', g.classList.contains('is-open'));
    moveTo(g.querySelector('.gate__bar'));
  }));

  hero.classList.add('is-armed');
  replay?.addEventListener('click', play);
  addEventListener('resize', () => (hero.classList.contains('is-done') ? moveTo(hero.querySelector('.path__goal .orb')) : null));
  if (reduced.matches) settle();
  else {
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: 0.35 });
    io.observe(hero);
    settle(); /* until it scrolls into view, show the finished state */
  }
}
