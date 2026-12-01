import { mountShell } from './shell.js';
import { init } from './views.js';
import { initEcosystem } from './ecosystem.js';
import { mountGlyphs, mountContinuity } from './glyphs.js';
import { initHero } from './hero.js';
import { initDemos } from './demos.js';

if (new URLSearchParams(location.search).has('empty')) {
  document.documentElement.classList.add('show-empty');
}

mountShell();
init();
mountGlyphs();
mountContinuity();
initHero();
initDemos();
initEcosystem();
