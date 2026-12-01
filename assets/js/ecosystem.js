/* Ecosystem views, rendered from data/ecosystem.json.
   [data-ecosystem-map]    layered map with a detail panel and relation lines
   [data-ecosystem-loops]  the observe → learn loop, one documented instance at a time
   [data-ecosystem-text]   the same content as plain linear text
   [data-ecosystem-extras] timeline and potential connections
   [data-slot="ecosystem"] "Role in the ecosystem" section on a project page */

import { load } from './data.js';
import { esc } from './render.js';
import { glyph } from './glyphs.js';

let pending;
const loadEco = () => (pending ??= fetch('/data/ecosystem.json').then((r) => {
  if (!r.ok) throw new Error(`ecosystem.json: ${r.status}`);
  return r.json();
}));

const byId = (eco) => Object.fromEntries(eco.nodes.map((n) => [n.id, n]));
const KIND_ORDER = ['documented', 'shared-setting', 'conceptual', 'potential'];

function nodeInfo(node, data) {
  const e = node.entry ? data.entries.find((x) => x.id === node.entry) : null;
  return { title: node.title ?? e?.title ?? node.id, label: node.label ?? node.title ?? e?.title ?? node.id, href: e ? e.url : node.href, internal: Boolean(e) };
}
const placed = (eco, data) => (entry) => data.entries.find((x) => x.id === entry);

const relations = (eco, id) => eco.edges
  .filter((e) => e.from === id || e.to === id)
  .map((e) => ({ ...e, other: e.from === id ? e.to : e.from, outgoing: e.from === id }))
  .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));

const kindBadge = (eco, k) => `<span class="rel-kind rel-kind--${k}" title="${esc(eco.kinds[k].gloss)}">${esc(eco.kinds[k].label)}</span>`;

function relationItem(eco, data, nodes, r, { button = false } = {}) {
  const o = nodeInfo(nodes[r.other], data);
  const name = button
    ? `<button type="button" class="rel-go" data-select="${r.other}">${esc(o.title)}</button>`
    : (o.href ? `<a href="${esc(o.href)}">${esc(o.title)}</a>` : esc(o.title));
  const src = r.source ? ` <span class="rel-src">Source: ${r.href ? `<a href="${esc(r.href)}">${esc(r.source)}</a>` : esc(r.source)}</span>` : '';
  return `<li>${kindBadge(eco, r.kind)} <strong>${name}</strong> <span class="rel-short">· ${esc(r.short)}</span><br><span class="rel-flow">${esc(r.flow)}</span>${src}</li>`;
}

/* ---- map ------------------------------------------------------------------- */

function renderMap(el, eco, data) {
  const nodes = byId(eco);
  const params = new URLSearchParams(location.search);
  let layerFilter = eco.layers.some((l) => l.id === params.get('layer')) ? params.get('layer') : 'all';
  let selected = nodes[params.get('p')] ? params.get('p') : null;

  const chip = (n, layer, primary) => {
    const i = nodeInfo(n, data);
    return `<li><button type="button" class="chip${primary ? '' : ' chip--also'}" data-node="${n.id}" data-primary="${primary}" aria-pressed="false">
      <span class="chip__mode" data-mode="${n.mode}">${glyph(n.id)}${esc(n.mode)}</span>${esc(i.label)}${n.status ? `<small>${esc(n.status)}</small>` : ''}</button></li>`;
  };
  const bands = eco.layers.map((l) => {
    const items = eco.nodes.filter((n) => n.layer === l.id).map((n) => chip(n, l.id, true))
      .concat(eco.nodes.filter((n) => n.also?.includes(l.id)).map((n) => chip(n, l.id, false)));
    return `<section class="band" data-layer="${l.id}" aria-labelledby="band-${l.id}">
      <header><h3 id="band-${l.id}">${esc(l.name)}</h3><p>${esc(l.question)}</p></header>
      <ul class="chips">${items.join('')}</ul></section>`;
  }).join('');

  el.innerHTML = `
    <div class="eco-filter" role="group" aria-label="Show by problem">
      <button type="button" data-layer-filter="all" aria-pressed="false">All problems</button>
      ${eco.layers.map((l) => `<button type="button" data-layer-filter="${l.id}" aria-pressed="false">${esc(l.name)}</button>`).join('')}
    </div>
    <div class="eco-stage">
      <svg class="eco-lines" aria-hidden="true"></svg>
      <div class="bands">${bands}</div>
    </div>
    <div class="eco-legend" aria-label="How to read the lines">
      ${KIND_ORDER.map((k) => `<span><i class="swatch swatch--${k}"></i>${esc(eco.kinds[k].label)}: ${esc(eco.kinds[k].gloss)}</span>`).join('')}
      <span class="legend-note">A moving dot travels from the source of an idea or constraint to what it informs.</span>
    </div>
    <div class="eco-panel" aria-live="polite" tabindex="-1"></div>
    <details class="eco-unplaced"><summary>Work not yet placed (${eco.notPlaced.length})</summary>
      <p>I would rather leave these off the map than place them on thin evidence.</p>
      <ul>${eco.notPlaced.map((p) => {
        const e = data.entries.find((x) => x.id === p.entry);
        return e ? `<li><a href="${e.url}">${esc(e.title)}</a> <span class="faint">${esc(p.note)}</span></li>` : '';
      }).join('')}</ul></details>`;

  const stage = el.querySelector('.eco-stage');
  const svg = el.querySelector('.eco-lines');
  const panel = el.querySelector('.eco-panel');
  const wide = matchMedia('(min-width: 56rem)');

  const draw = () => {
    svg.replaceChildren();
    if (!selected || !wide.matches) return;
    const box = stage.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.setAttribute('height', box.height);
    const centre = (id) => {
      const b = stage.querySelector(`[data-node="${id}"][data-primary="true"]`);
      if (!b || b.closest('.band').hidden) return null;
      const r = b.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, w: r.width, h: r.height };
    };
    const NS = 'http://www.w3.org/2000/svg';
    for (const r of relations(eco, selected)) {
      const a = centre(selected); const b = centre(r.other);
      if (!a || !b) continue;
      const sameRow = Math.abs(a.y - b.y) < 6;
      const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
      const bend = sameRow ? -46 : 0;
      const ctrl = sameRow ? `${mx},${my + bend}` : `${(a.x + b.x) / 2 + 60},${my}`;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${a.x},${a.y} Q${ctrl} ${b.x},${b.y}`);
      p.setAttribute('class', `line line--${r.kind}`);
      svg.append(p);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', r.kind === 'potential' ? 2.5 : 3.5); dot.setAttribute('class', `flow flow--${r.kind}`);
        const am = document.createElementNS(NS, 'animateMotion'); am.setAttribute('dur', '2.6s'); am.setAttribute('repeatCount', 'indefinite'); am.setAttribute('path', p.getAttribute('d'));
        if (!r.outgoing) { am.setAttribute('keyPoints', '1;0'); am.setAttribute('keyTimes', '0;1'); am.setAttribute('calcMode', 'linear'); }
        dot.append(am); svg.append(dot);
      }
    }
  };

  const paint = () => {
    el.querySelectorAll('[data-layer-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layerFilter === layerFilter)));
    const related = new Set(selected ? relations(eco, selected).map((r) => r.other) : []);
    stage.querySelectorAll('.band').forEach((b) => { b.hidden = layerFilter !== 'all' && b.dataset.layer !== layerFilter; });
    stage.querySelectorAll('.chip').forEach((c) => {
      const id = c.dataset.node;
      c.setAttribute('aria-pressed', String(id === selected));
      c.classList.toggle('is-related', related.has(id));
      c.classList.toggle('is-dim', Boolean(selected) && id !== selected && !related.has(id));
    });
    if (!selected) {
      panel.innerHTML = `<p class="eco-hint">Choose a project to see the problem it addresses, what it does, and how it relates to the others. Related projects light up. Each relation below says what flows between them.</p>`;
    } else {
      const n = nodes[selected]; const i = nodeInfo(n, data);
      const layers = [n.layer, ...(n.also ?? [])].map((id) => eco.layers.find((l) => l.id === id).name).join(' · ');
      const rels = relations(eco, selected);
      panel.innerHTML = `
        <p class="eco-panel__meta">${esc(n.mode)} · ${esc(layers)}${n.status ? ` · ${esc(n.status)}` : ''}</p>
        <h3>${glyph(n.id, 'glyph--lg')} ${i.href ? `<a href="${esc(i.href)}">${esc(i.title)}${i.internal ? ' essay →' : ' ↗'}</a>` : esc(i.title)}</h3>
        <dl>
          <dt>The problem</dt><dd>${esc(n.problem)}</dd>
          <dt>Its role</dt><dd>${esc(n.role)}</dd>
          ${n.open ? `<dt>Still open</dt><dd>${esc(n.open)}</dd>` : ''}
        </dl>
        ${rels.length ? `<h4>Relations</h4><ul class="rel-list">${rels.map((r) => relationItem(eco, data, nodes, r, { button: true })).join('')}</ul>` : '<p class="faint">No relations documented yet.</p>'}`;
    }
    draw();
  };

  const select = (id, { scroll = false } = {}) => {
    selected = selected === id ? null : id;
    const url = new URL(location);
    selected ? url.searchParams.set('p', selected) : url.searchParams.delete('p');
    history.replaceState(null, '', url);
    paint();
    if (scroll && selected && !wide.matches) panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  el.addEventListener('click', (ev) => {
    const chipEl = ev.target.closest('[data-node]');
    const goEl = ev.target.closest('[data-select]');
    const filt = ev.target.closest('[data-layer-filter]');
    if (chipEl) select(chipEl.dataset.node, { scroll: true });
    else if (goEl) { selected = null; select(goEl.dataset.select, { scroll: false }); }
    else if (filt) {
      layerFilter = filt.dataset.layerFilter;
      const url = new URL(location);
      layerFilter === 'all' ? url.searchParams.delete('layer') : url.searchParams.set('layer', layerFilter);
      history.replaceState(null, '', url);
      paint();
    }
  });
  addEventListener('resize', draw);
  wide.addEventListener('change', draw);
  paint();
}

/* ---- loops ------------------------------------------------------------------ */

function ringSvg(eco, loop) {
  const n = eco.stages.length; const R = 92; const c = 120;
  const pts = eco.stages.map((s, i) => {
    const a = (-90 + (360 / n) * i) * Math.PI / 180;
    return { s, x: c + R * Math.cos(a), y: c + R * Math.sin(a), a };
  });
  const arcs = pts.map((p, i) => {
    const q = pts[(i + 1) % n];
    return `<path d="M${p.x},${p.y} A${R},${R} 0 0 1 ${q.x},${q.y}" class="ring-arc"/>`;
  }).join('');
  const dots = pts.map((p, i) => {
    const step = loop.steps[i];
    const lx = c + (R + 28) * Math.cos(p.a); const ly = c + (R + 28) * Math.sin(p.a);
    const anchor = Math.abs(lx - c) < 8 ? 'middle' : lx > c ? 'start' : 'end';
    return `<circle cx="${p.x}" cy="${p.y}" r="7" class="ring-dot${step.documented ? ' is-doc' : ''}"/>
      <text x="${lx + (anchor === 'start' ? -14 : anchor === 'end' ? 14 : 0)}" y="${ly + 4}" text-anchor="${anchor}" class="ring-label">${p.s.label}</text>`;
  }).join('');
  return `<svg class="ring" viewBox="-60 -8 360 256" role="img" aria-label="The loop: ${eco.stages.map((s) => s.label).join(', ')}, then back to observe. Filled dots mark steps with documented evidence.">${arcs}${dots}
    <text x="${c}" y="${c - 4}" text-anchor="middle" class="ring-centre">new problems</text>
    <text x="${c}" y="${c + 12}" text-anchor="middle" class="ring-centre">feed the next</text></svg>`;
}

function renderLoops(el, eco, data) {
  let cur = eco.loops[0].id;
  const nodes = byId(eco);
  const paint = () => {
    const loop = eco.loops.find((l) => l.id === cur);
    el.innerHTML = `
      <div class="eco-filter" role="group" aria-label="Choose a documented example">
        ${eco.loops.map((l) => `<button type="button" data-loop="${l.id}" aria-pressed="${l.id === cur}">${esc(l.title)}</button>`).join('')}
      </div>
      <div class="loop">
        ${ringSvg(eco, loop)}
        <ol class="loop-steps">${loop.steps.map((s, i) => `
          <li class="${s.documented ? 'is-doc' : 'is-undoc'}"><span class="loop-stage">${esc(eco.stages[i].label)}</span>
          <span>${esc(s.text)}</span>
          <small>${s.documented ? 'Documented' : 'Not documented, or my inference'}</small></li>`).join('')}</ol>
      </div>
      <p class="loop-note">Source: <a href="${esc(loop.href)}">${esc(loop.source)}</a>. Filled dots are steps the repository documents. Hollow dots are steps I am inferring or cannot show. ${nodes[loop.node].entry ? `<a href="/${nodes[loop.node].entry}/">Read the essay →</a>` : ''}</p>`;
  };
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-loop]');
    if (!b) return;
    cur = b.dataset.loop; paint();
    el.querySelector(`[data-loop="${cur}"]`)?.focus();
  });
  paint();
}

/* ---- linear text, timeline, potentials -------------------------------------------- */

function renderText(el, eco, data) {
  const nodes = byId(eco);
  el.innerHTML = eco.layers.map((l) => {
    const members = eco.nodes.filter((n) => n.layer === l.id || n.also?.includes(l.id));
    return `<section class="text-layer"><h3>${esc(l.name)}: ${esc(l.question)}</h3><p>${esc(l.why)}</p>
      <ul>${members.map((n) => {
        const i = nodeInfo(n, data);
        return `<li><strong>${i.href ? `<a href="${esc(i.href)}">${esc(i.title)}</a>` : esc(i.title)}</strong>${n.layer === l.id ? '' : ' <span class="faint">(also)</span>'}. ${esc(n.role)}</li>`;
      }).join('')}</ul></section>`;
  }).join('') + `<section class="text-layer"><h3>Every relation</h3><ul class="rel-list">${eco.edges.map((r) => {
    const a = nodeInfo(nodes[r.from], data).title; const b = nodeInfo(nodes[r.to], data).title;
    return `<li>${kindBadge(eco, r.kind)} <strong>${esc(a)} → ${esc(b)}</strong><br><span class="rel-flow">${esc(r.flow)}</span></li>`;
  }).join('')}</ul></section>`;
}

function renderExtras(el, eco, data) {
  const nodes = byId(eco);
  const part = (name) => el.dataset.ecosystemExtras === name;
  if (part('timeline')) {
    el.innerHTML = `<ol class="timeline">${eco.timeline.map((t) => {
      const i = nodeInfo(nodes[t.node], data);
      return `<li><span class="timeline__when">${esc(t.when)}</span><span>${i.href ? `<a href="${esc(i.href)}">${esc(i.title)}</a>: ` : ''}${esc(t.what)}</span></li>`;
    }).join('')}</ol>`;
  } else {
    el.innerHTML = `<ul class="potentials">${eco.potentials.map((p) => `<li><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
      <p class="thread__with">${p.nodes.map((id) => { const i = nodeInfo(nodes[id], data); return `<a href="${esc(i.href)}">${esc(i.title)}</a>`; }).join('')}</p></li>`).join('')}</ul>`;
  }
}

/* ---- role on a project page ------------------------------------------------------------- */

function renderRole(el, eco, data) {
  const id = el.closest('[data-entry]')?.dataset.entry;
  const node = eco.nodes.find((n) => n.entry === id);
  if (!node) { el.closest('section')?.setAttribute('hidden', ''); return; }
  const head = document.querySelector('.page-head h1');
  if (head && !head.querySelector('.glyph, img')) head.insertAdjacentHTML('afterbegin', `<span class="head-glyph" style="view-transition-name: project-glyph" data-layer="${node.layer}">${glyph(node.id)}</span>`);
  const nodes = byId(eco);
  const layers = [node.layer, ...(node.also ?? [])].map((l) => eco.layers.find((x) => x.id === l));
  const rels = relations(eco, node.id);
  el.innerHTML = `
    <p>${layers.map((l, i) => `<a class="layer-pill${i ? ' layer-pill--also' : ''}" data-layer="${l.id}" href="/ecosystem/?layer=${l.id}">${esc(l.name)}</a>`).join(' ')}</p>
    <p><strong>${esc(layers[0].question)}</strong> ${esc(node.role)}</p>
    ${rels.length ? `<ul class="rel-list">${rels.map((r) => relationItem(eco, data, nodes, r)).join('')}</ul>` : ''}
    <p><a href="/ecosystem/?p=${node.id}">See it on the map →</a></p>`;
}

export async function initEcosystem() {
  const sel = '[data-ecosystem-map],[data-ecosystem-loops],[data-ecosystem-text],[data-ecosystem-extras],[data-slot="ecosystem"]';
  if (!document.querySelector(sel)) return;
  try {
    const [eco, data] = await Promise.all([loadEco(), load()]);
    document.querySelectorAll('[data-ecosystem-map]').forEach((el) => renderMap(el, eco, data));
    document.querySelectorAll('[data-ecosystem-loops]').forEach((el) => renderLoops(el, eco, data));
    document.querySelectorAll('[data-ecosystem-text]').forEach((el) => renderText(el, eco, data));
    document.querySelectorAll('[data-ecosystem-extras]').forEach((el) => renderExtras(el, eco, data));
    document.querySelectorAll('[data-slot="ecosystem"]').forEach((el) => renderRole(el, eco, data));
    document.dispatchEvent(new Event('ecosystem:ready'));
  } catch (err) {
    console.error(err);
  }
}
