import { mountShell } from './shell.js';
import { init } from './views.js';
import { mountGlyphs, mountContinuity } from './glyphs.js';

if (new URLSearchParams(location.search).has('empty')) {
  document.documentElement.classList.add('show-empty');
}

mountShell();
init();
mountGlyphs();
mountContinuity();

/* Heavier pieces load only on the pages that use them. */
const has = (sel) => document.querySelector(sel);
if (has('[data-hero]')) import('./hero.js').then((m) => m.initHero());
if (has('[data-demo]')) import('./demos.js').then((m) => m.initDemos());
if (has('[data-ecosystem-map],[data-ecosystem-loops],[data-ecosystem-text],[data-ecosystem-extras],[data-slot="ecosystem"]')) import('./ecosystem.js').then((m) => m.initEcosystem());
