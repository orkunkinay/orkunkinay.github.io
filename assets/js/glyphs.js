/* One small line glyph per project. Same drawing language everywhere (24px grid, 1.6 stroke):
   parallel lanes, a message that waits, a ceiling over bars, stacked meters, a typed trigger. */

const G = {
  agentlane: '<path d="M8 3v18M16 3v18"/><circle cx="8" cy="8" r="2" fill="currentColor"/><circle cx="16" cy="15" r="2"/>',
  pigeon: '<path d="M4 5h16v10h-9l-4 4v-4H4z"/><path d="M10 8.5v3M14 8.5v3"/>',
  frugal: '<path d="M3 5h18" stroke-dasharray="3 2.5"/><path d="M6 19v-8M12 19v-5M18 19v-3"/>',
  'cost-calculator': '<path d="M5 5h14M5 10h10M5 15h6M5 20h3"/>',
  promptdeck: '<circle cx="8" cy="9" r="1" fill="currentColor"/><path d="M8 13l-1.5 3"/><circle cx="16" cy="9" r="1" fill="currentColor"/><path d="M16 13l-1.5 3"/>',
  'vram-oracle': '<rect x="3" y="6" width="18" height="12"/><rect x="6" y="9" width="7" height="6" fill="currentColor"/>',
  'codex-session-share': '<path d="M12 3v18"/><circle cx="6.5" cy="12" r="3"/><circle cx="17.5" cy="12" r="3" stroke-dasharray="2 2"/>',
  'garden-finance': '<circle cx="12" cy="8" r="3"/><path d="M12 11v10M12 16c-3 0-4.5-2-4.5-3.5M12 17.5c3 0 4.5-2 4.5-3.5"/>',
  'spec-decoding': '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>',
  'speculative-decoding-routing': '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>',
  ambleout: '<path d="M12 21s6-5.5 6-10a6 6 0 10-12 0c0 4.5 6 10 6 10z"/><circle cx="12" cy="11" r="2"/>',
};

/* AmbleOut has a real brand mark; use it instead of a line glyph (light and dark variants swap with the theme). */
const LOGO = (cls) => `<span class="logo-mark ${cls}" aria-hidden="true"><img class="lm-color" src="/assets/img/ambleout/ambleout-symbol-color.svg" width="24" height="24" alt="" loading="lazy" decoding="async"><img class="lm-dark" src="/assets/img/ambleout/ambleout-symbol-dark.svg" width="24" height="24" alt="" loading="lazy" decoding="async"></span>`;

export const glyph = (id, cls = '') => (id === 'ambleout' ? LOGO(cls) : G[id]
  ? `<svg class="glyph ${cls}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${G[id]}</svg>`
  : '');

export function mountGlyphs(root = document) {
  root.querySelectorAll('[data-glyph]').forEach((el) => { if (!el.firstChild) el.innerHTML = glyph(el.dataset.glyph); });
}

/* Continuity between pages: the glyph you clicked becomes the glyph on the page you land on
   (cross-document view transitions, where supported; elsewhere nothing changes). */
export function mountContinuity() {
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href]');
    const g = a?.querySelector('.glyph, [data-glyph]') ?? a?.closest('li, article')?.querySelector('.glyph, [data-glyph]');
    if (g) g.style.viewTransitionName = 'project-glyph';
  });
  addEventListener('pageshow', () => document.querySelectorAll('.glyph, [data-glyph]').forEach((g) => { if (!g.closest('.page-head')) g.style.viewTransitionName = ''; }));
}
