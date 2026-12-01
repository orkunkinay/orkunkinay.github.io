/* Small, honest demonstrations. Each one is labelled either "Measured" (numbers from a repository's
   own evidence) or "Illustration" (a mechanism drawn to be understood, with no data claim).
   No libraries: DOM, CSS and a few timers. Each starts only when it scrolls into view. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const usd = (n) => (n < 1 ? `$${n.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}` : `$${n.toFixed(2)}`);
const num = (n) => Math.round(n).toLocaleString('en-GB');

function frame(el, { kind, title, controls = '', body, caption, alt }) {
  el.classList.add('demo');
  el.innerHTML = `
    <div class="demo__head"><span class="demo__kind demo__kind--${kind.toLowerCase()}">${kind}</span><p class="demo__title">${title}</p></div>
    ${controls ? `<div class="demo__bar">${controls}</div>` : ''}
    <div class="demo__body">${body}</div>
    <figcaption class="demo__caption">${caption}</figcaption>
    <p class="visually-hidden">${alt}</p>`;
}

const seg = (items, name) => `<div class="seg" role="group" aria-label="${name}">${items.map(([v, l], i) => `<button type="button" data-v="${v}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>`;
function wireSeg(el, onChange) {
  el.addEventListener('click', (ev) => {
    const b = ev.target.closest('.seg button'); if (!b) return;
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    onChange(b.dataset.v, b.parentElement);
  });
}

/* ---- AgentLane: one pointer, or two lanes ------------------------------------------------ */
function agentlane(el) {
  frame(el, {
    kind: 'Illustration', title: 'You and an agent, in one browser',
    controls: `${seg([['shared', 'One shared input'], ['lanes', 'Separate lanes']], 'Setup')}<button type="button" class="linkish" data-play>Pause</button>`,
    body: `<div class="al">
      <div class="al-win" data-w="human"><header>Your window</header><p class="al-field" aria-hidden="true"><span data-text></span><i class="al-caret"></i></p><p class="al-state" data-hstate>You are typing</p></div>
      <div class="al-win" data-w="agent"><header>Agent</header><ol class="al-steps" aria-hidden="true"><li>Open the page</li><li>Search</li><li>Click a result</li><li>Read it</li><li>Close the tab</li></ol><p class="al-state" data-astate>Waiting</p></div>
    </div>
    <dl class="readout"><div><dt>Keystrokes you typed</dt><dd data-typed>0</dd></div><div><dt>Lost to the agent</dt><dd data-lost class="is-bad">0</dd></div><div><dt>Agent steps</dt><dd data-steps>0</dd></div></dl>`,
    caption: 'Illustration, not a recording. In the first setup the agent’s clicks take focus from you, as a shared pointer does. In the second, its input goes to its own window. What is measured: 138 workflow rounds and 2,208 tool calls in 120.7 s without interfering with the person using Chrome (one person, one machine), and one real failure, a Tab key event that moved window focus.',
    alt: 'An animation of a person typing a sentence while an agent works through five steps. With one shared input, some of the person’s keystrokes are lost each time the agent acts. With separate lanes, none are.',
  });
  const TEXT = 'Can we move Thursday’s call to 3pm? Thanks!';
  let mode = 'shared'; let tick = 0; let typed = 0; let lost = 0; let steps = 0; let idx = 0; let out = []; let timer = null; let playing = !reduced();
  const t = $('[data-text]', el); const hs = $('[data-hstate]', el); const as = $('[data-astate]', el);
  const items = $$('.al-steps li', el);
  const reset = () => { tick = 0; typed = 0; lost = 0; steps = 0; idx = 0; out = []; paint(); };
  const paint = () => {
    t.innerHTML = out.map((c) => (c.lost ? '<s class="lost">▯</s>' : c.ch)).join('');
    $('[data-typed]', el).textContent = typed; $('[data-lost]', el).textContent = lost; $('[data-steps]', el).textContent = steps;
  };
  const step = () => {
    const phase = tick % 26; const acting = phase >= 12 && phase < 22;
    const stolen = acting && mode === 'shared';
    if (tick % 4 !== 3) { /* the person types most ticks */
      if (idx >= TEXT.length) { if (tick % 26 === 25) { out = []; idx = 0; } } else {
        out.push({ ch: TEXT[idx], lost: stolen }); idx++; typed++; if (stolen) lost++;
      }
    }
    if (phase === 12) { steps++; }
    items.forEach((li, i) => li.classList.toggle('is-on', acting && i === Math.min(4, Math.floor((phase - 12) / 2))));
    el.classList.toggle('is-stolen', stolen);
    hs.textContent = stolen ? 'Focus taken by the agent' : 'You are typing';
    as.textContent = acting ? 'Working' : 'Waiting';
    tick++; paint();
  };
  const run = () => { clearInterval(timer); if (playing) timer = setInterval(step, 130); $('[data-play]', el).textContent = playing ? 'Pause' : 'Play'; };
  wireSeg(el, (v, group) => { if (!group.closest('.demo__bar')) return; mode = v; reset(); });
  $('[data-play]', el).addEventListener('click', () => { playing = !playing; run(); });
  if (!playing) for (let i = 0; i < 130; i++) step();
  run();
}

/* ---- Pigeon: oversight without sitting there --------------------------------------------- */
function pigeon(el) {
  const STEPS = ['Read the code', 'Run the tests', 'Run the migration', 'Apply changes', 'Done'];
  frame(el, {
    kind: 'Illustration', title: 'An agent that needs a human yes',
    controls: `${seg([['away', 'Without Pigeon'], ['pigeon', 'With Pigeon']], 'Setup')}<button type="button" class="linkish" data-restart>Restart</button>`,
    body: `<div class="pg">
      <ol class="pg-track" aria-label="Agent steps">${STEPS.map((s, i) => `<li data-i="${i}"><span>${s}</span></li>`).join('')}</ol>
      <div class="pg-wait" aria-hidden="true"><i data-idle></i></div>
      <div class="pg-phone" aria-live="polite"><p class="pg-phone__title">Slack · Pigeon</p><p data-msg class="pg-msg">Nothing needs you.</p><div class="pg-btns" hidden><button type="button" data-ok>Approve once</button><button type="button" data-no>Deny</button></div></div>
    </div>
    <dl class="readout"><div><dt>Agent idle (simulated seconds)</dt><dd data-idlen class="is-bad">0</dd></div><div><dt>Who decided</dt><dd data-who>·</dd></div></dl>`,
    caption: 'Illustration of the flow Pigeon implements. In the first setup you are away from your desk and the agent waits until you return. In the second, the question reaches your phone, and the agent only proceeds if you say yes. Measured in one real test: about 1.4 s from a Slack message to delivery, and about 8.3 s to the agent’s final reply, which includes the model doing the work. The command shown is a stand-in.',
    alt: 'An agent works through five steps. At the third it needs approval. Without Pigeon it sits idle until you return to your desk. With Pigeon a message reaches your phone; you can approve once or deny, and the agent continues or stops accordingly.',
  });
  let mode = 'away'; let at = 0; let idle = 0; let state = 'run'; let timer; let ticks = 0;
  const lis = $$('.pg-track li', el); const msg = $('[data-msg]', el); const btns = $('.pg-btns', el);
  const paint = () => {
    lis.forEach((li, i) => { li.className = i < at ? 'is-done' : i === at ? (state === 'wait' ? 'is-wait' : state === 'stop' ? 'is-stop' : 'is-run') : ''; });
    $('[data-idlen]', el).textContent = idle; $('[data-idle]', el).style.width = `${Math.min(100, idle * 4)}%`;
  };
  const finish = (who) => { $('[data-who]', el).textContent = who; };
  const decide = (ok) => {
    btns.hidden = true;
    if (ok) { msg.textContent = 'Approved. The agent continues.'; state = 'run'; at = 3; finish('You, from your phone'); } else { msg.textContent = 'Denied. The agent stopped.'; state = 'stop'; finish('You said no'); clearInterval(timer); }
    paint();
  };
  const step = () => {
    ticks++;
    if (state === 'run') {
      if (at < 2 && ticks % 3 === 0) at++;
      else if (at === 2 && ticks % 3 === 0) { state = 'wait'; if (mode === 'pigeon') { msg.textContent = 'Codex wants to run “npm run migrate”. Approve?'; btns.hidden = false; } else msg.textContent = 'Nothing reaches you. You are away.'; }
      else if (at === 3 && ticks % 3 === 0) { at = 4; finish($('[data-who]', el).textContent); clearInterval(timer); msg.textContent = 'Finished.'; }
    } else if (state === 'wait') {
      idle++; if (mode === 'away' && idle >= 14) { msg.textContent = 'You are back, and approve.'; state = 'run'; at = 3; finish('You, at your desk'); }
    }
    paint();
  };
  const start = () => { clearInterval(timer); at = 0; idle = 0; ticks = 0; state = 'run'; msg.textContent = 'Nothing needs you.'; btns.hidden = true; $('[data-who]', el).textContent = '·'; paint(); if (!reduced()) timer = setInterval(step, 500); else { for (let i = 0; i < 12; i++) step(); } };
  wireSeg(el, (v, g) => { if (!g.closest('.demo__bar')) return; mode = v; start(); });
  $('[data-restart]', el).addEventListener('click', start);
  $('[data-ok]', el).addEventListener('click', () => decide(true));
  $('[data-no]', el).addEventListener('click', () => decide(false));
  start();
}

/* ---- Frugal: the AmbleOut numbers, then a model you can move ------------------------------ */
function frugal(el) {
  const KB = 32.5; const REGEN = 3000; const ALLOW = 10;
  const routes = [['/whats-on/[when]', 8.93], ['/category/[slug]', 4.59], ['/area/[slug]', 4.78], ['everything else', 19.558 - 18.307]];
  const replay = [['Crawler, respects robots', 22.77, 0.52], ['Crawler, ignores robots', 24.0, 0.02], ['Crawler, repeat visit', 24.0, 0.02], ['People, 40 sessions', 28.7, 0.63]];
  const bar = (label, v, max, cls = '', extra = '') => `<div class="hb ${cls}"><span class="hb__l">${label}</span><span class="hb__t"><i style="width:${Math.min(100, (v / max) * 100)}%"></i></span><span class="hb__v">${extra || v.toFixed(2)}</span></div>`;
  frame(el, {
    kind: 'Measured', title: 'Where the bytes went, and what a different design changes',
    body: `
      <p class="demo__sub">1 · One week of AmbleOut (24–30 Nov 2026), origin bytes in GB</p>
      <div class="hbs">${routes.map(([l, v], i) => bar(`<code>${l}</code>`, v, 20, i < 3 ? 'is-hot' : '', `${v.toFixed(2)} GB`)).join('')}</div>
      <p class="demo__note">Three listing routes carried 93.6% of the origin bytes. About 95% of CDN requests were cache misses.</p>
      <p class="demo__sub">2 · The same site under two designs. Move the traffic.</p>
      <div class="ctl"><label>Visits per month <output data-vo></output><input type="range" min="0" max="100" value="50" data-visits aria-label="Visits per month"></label>
      <label>Share still rendered dynamically in the static-first design <output data-so></output><input type="range" min="0" max="100" value="10" data-share aria-label="Dynamic share"></label></div>
      <div class="hbs hbs--model" data-model></div>
      <p class="demo__note" data-insight></p>
      <p class="demo__sub">3 · Replayed locally: origin transfer before and after, MB</p>
      <div class="pairs">${replay.map(([l, a, b]) => `<div class="pair"><span class="hb__l">${l}</span><span class="pair__bars"><i class="is-before" style="width:${(a / 30) * 100}%"></i><i class="is-after" style="width:${Math.max(1, (b / 30) * 100)}%"></i></span><span class="hb__v">${a} → ${b}</span></div>`).join('')}</div>`,
    caption: 'Parts 1 and 3 are measured and come from Frugal’s AmbleOut case study; part 3 is an archived local replay, not a live before-and-after. Part 2 is the case study’s own conditional model: visits × share dynamic × 32.5 KB per render, plus 3,000 regenerations, which reproduces its 2.05 GB and 19.60 GB figures. It ignores every other meter. The 10 GB line is the allowance in AmbleOut’s incident.',
    alt: 'Three charts. Three listing routes account for 93.6 percent of AmbleOut’s origin bytes. A model shows that at 600,000 visits an all-dynamic design sends about 19.5 GB while a static-first design sends about 2.05 GB; at 6 million visits the static-first design reaches about 19.6 GB. A local replay shows origin transfer falling from tens of megabytes to under one.',
  });
  const v = $('[data-visits]', el); const sh = $('[data-share]', el);
  const paint = () => {
    const visits = 60000 * Math.pow(100, v.value / 100); const share = sh.value / 100;
    const dyn = (visits * KB) / 1e6; const stat = (visits * share * KB + REGEN * KB) / 1e6;
    $('[data-vo]', el).textContent = num(Math.round(visits / 1000) * 1000); $('[data-so]', el).textContent = `${sh.value}%`;
    const max = 40;
    const m = (l, g, c) => `<div class="hb ${c}"><span class="hb__l">${l}</span><span class="hb__t"><i style="width:${Math.min(100, (g / max) * 100)}%"></i><b class="hb__mark" style="left:${(ALLOW / max) * 100}%" title="10 GB allowance"></b></span><span class="hb__v">${g.toFixed(2)} GB</span></div>`;
    $('[data-model]', el).innerHTML = m('All dynamic', dyn, dyn > ALLOW ? 'is-over' : '') + m('Static-first', stat, stat > ALLOW ? 'is-over' : 'is-ok');
    $('[data-insight]', el).textContent = `Static-first at this traffic sends the bytes the all-dynamic design would send at about ${num((visits * share) + REGEN)} visits, which is ${dyn > 0 ? (dyn / stat).toFixed(1) : '–'}× less. The marker is the 10 GB allowance.`;
  };
  v.addEventListener('input', paint); sh.addEventListener('input', paint); paint();
}

/* ---- Cost Calculator: the price is not tokens × rate -------------------------------------- */
function calculator(el) {
  const R = { input: 5, cached: 0.5, write: 6.25, out: 25 };
  frame(el, {
    kind: 'Measured', title: 'One call, priced the way the library prices it',
    controls: seg([['cache', 'Caching'], ['cliff', 'The cliff'], ['who', 'Who bills it']], 'Example'),
    body: `<div data-pane="cache">
        <div class="ctl">
          <label>Fresh input tokens <output data-o="i"></output><input type="range" min="0" max="200000" step="1000" value="10000" data-k="i"></label>
          <label>Cached input tokens (read) <output data-o="c"></output><input type="range" min="0" max="200000" step="1000" value="100000" data-k="c"></label>
          <label>Tokens written to cache <output data-o="w"></output><input type="range" min="0" max="50000" step="1000" value="10000" data-k="w"></label>
          <label>Output tokens <output data-o="o"></output><input type="range" min="0" max="20000" step="500" value="2000" data-k="o"></label>
        </div>
        <div class="stack" data-stack></div>
        <p class="bigcost"><span data-total></span><small data-vs></small></p>
      </div>
      <div data-pane="cliff" hidden>
        <div class="ctl"><label>Input tokens <output data-o="t"></output><input type="range" min="100000" max="400000" step="1000" value="271000" data-k="t"></label></div>
        <svg class="cliff" viewBox="0 0 400 150" role="img" aria-label="Cost against input tokens, jumping at 272,000 tokens"><path data-line fill="none" stroke="var(--c-cost)" stroke-width="2.4"/><line data-cur y1="8" y2="132" stroke="var(--text)" stroke-dasharray="3 3"/><circle data-dot r="5" fill="var(--accent)"/><text x="6" y="146" class="ax">100K</text><text x="394" y="146" text-anchor="end" class="ax">400K tokens</text><text data-lbl x="274" y="14" class="ax" text-anchor="start">272K</text></svg>
        <p class="bigcost"><span data-ctotal></span><small data-cnote></small></p>
      </div>
      <div data-pane="who" hidden><div class="hbs">
        <div class="hb"><span class="hb__l">Anthropic API</span><span class="hb__t"><i style="width:${(3 / 7) * 100}%"></i></span><span class="hb__v">$3.00</span></div>
        <div class="hb"><span class="hb__l">Amazon Bedrock, global endpoint</span><span class="hb__t"><i style="width:${(3 / 7) * 100}%"></i></span><span class="hb__v">$3.00</span></div>
        <div class="hb is-hot"><span class="hb__l">Google Vertex AI, regional, input above 200K</span><span class="hb__t"><i style="width:${(6.6 / 7) * 100}%"></i></span><span class="hb__v">$6.60</span></div></div>
        <p class="demo__note">The same Claude response, one million input tokens, nothing cached. Which invoice it lands on changes the price.</p></div>`,
    caption: 'Rates and rules are the library’s own README examples (a Claude Opus-class model at $5 / $0.50 / $6.25 / $25 per million tokens for input, cached read, cache write and output; an OpenAI long-context rule that prices every token at $10 per million from 272,000 input tokens, instead of $5). Prices change, and I have not re-verified them against the providers today. One request, no cache-write amortisation.',
    alt: 'Three examples. Caching: cached tokens cost a tenth of fresh input, so the same prompt can cost about a third as much. The cliff: crossing 272,000 input tokens doubles the rate for every token, so one extra token costs about $1.36. Who bills it: the same model costs $3.00 on Anthropic and Bedrock global, and $6.60 on Vertex regional above 200K.',
  });
  const k = (n) => +$(`[data-k="${n}"]`, el).value;
  const paint = () => {
    const [i, c, w, o] = ['i', 'c', 'w', 'o'].map(k);
    $$('[data-o]', el).forEach((out) => { out.textContent = num(k(out.dataset.o)); });
    const parts = [['Fresh input', i * R.input / 1e6], ['Cached read', c * R.cached / 1e6], ['Cache write', w * R.write / 1e6], ['Output', o * R.out / 1e6]];
    const tot = parts.reduce((a, [, x]) => a + x, 0);
    $('[data-stack]', el).innerHTML = parts.map(([l, x], n) => `<span class="stack__seg s${n}" style="flex:${Math.max(x, 0.00001)}" title="${l}"><b>${l}</b>${usd(x)}</span>`).join('');
    const none = (i + c + w) * R.input / 1e6 + o * R.out / 1e6;
    $('[data-total]', el).textContent = usd(tot);
    $('[data-vs]', el).textContent = tot > 0 && none > tot * 1.02 ? `With no caching, the same tokens would cost ${usd(none)} (${(none / tot).toFixed(1)}×)` : 'Move the sliders. Cached reads cost a tenth of fresh input.';
    /* the cliff */
    const t = k('t'); const cost = (x) => x * (x >= 272000 ? 10 : 5) / 1e6;
    const X = (x) => ((x - 100000) / 300000) * 400; const Y = (c2) => 132 - (c2 / 4.2) * 120;
    const pts = []; for (let x = 100000; x <= 400000; x += 3000) { if (x >= 271000 && !pts.some((p) => p[2] === 'a')) { pts.push([X(271999), Y(cost(271999)), 'a'], [X(272000), Y(cost(272000)), 'b']); } if (x < 271000 || x >= 272000) pts.push([X(x), Y(cost(x))]); }
    $('[data-line]', el).setAttribute('d', pts.map((p, n) => `${n ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(''));
    $('[data-cur]', el).setAttribute('x1', X(t)); $('[data-cur]', el).setAttribute('x2', X(t));
    $('[data-dot]', el).setAttribute('cx', X(t)); $('[data-dot]', el).setAttribute('cy', Y(cost(t)));
    $('[data-ctotal]', el).textContent = usd(cost(t));
    $('[data-cnote]', el).textContent = t >= 272000 ? 'Every token is now priced at $10 per million.' : `One more token past 272,000 would add ${usd(cost(272000) - cost(271999))}.`;
  };
  wireSeg(el, (v, g) => { if (!g.closest('.demo__bar')) return; $$('[data-pane]', el).forEach((p) => { p.hidden = p.dataset.pane !== v; }); });
  el.addEventListener('input', paint); paint();
}

/* ---- PromptDeck: type the trigger ---------------------------------------------------------- */
function promptdeck(el) {
  const LIB = [
    { cmd: 'paper', title: 'Read a paper critically', text: 'Read the paper below. List the claim, the evidence, and what would change my mind.', variants: { short: 'Summarise this paper in five bullet points.' } },
    { cmd: 'code-review', title: 'Review a diff', text: 'Review this diff for bugs first, style second. Quote the line for each finding.' },
    { cmd: 'explain', title: 'Explain simply', text: 'Explain this to a smart reader with no background. Use one example.' },
    { cmd: 'meeting', title: 'Notes to decisions', text: 'Turn these notes into decisions, owners and open questions.' },
  ];
  frame(el, {
    kind: 'Illustration', title: 'Type ;; and your own library appears',
    body: `<div class="pd">
      <div class="pd-try">Try <button type="button" data-try=";;paper">;;paper</button> <button type="button" data-try=";;paper:short">;;paper:short</button> <button type="button" data-try=";;code">;;code</button></div>
      <div class="pd-box"><textarea rows="3" aria-label="A text field. Type ;; followed by a word to search your prompts." placeholder="Write anything, then type ;;pa"></textarea>
      <ul class="pd-list" role="listbox" hidden></ul></div>
      <p class="demo__note">Enter or Tab inserts the highlighted prompt, Esc closes. <code>:short</code> picks a variant.</p>
    </div>`,
    caption: 'Illustration with four sample prompts. This is how PromptDeck’s browser helper behaves: a typed trigger (default <code>;;</code>), a search over your local library, insertion into the field, and variants chosen by a suffix. The same library is available from a terminal CLI and a VS Code extension, and stays local: no account, cloud or telemetry.',
    alt: 'A text field. Typing two semicolons and a word opens a list of matching saved prompts; choosing one replaces the typed trigger with the full prompt. A colon suffix selects a variant such as short.',
  });
  const ta = $('textarea', el); const list = $('.pd-list', el); let hits = []; let sel = 0; let tokenStart = -1;
  const close = () => { list.hidden = true; hits = []; ta.removeAttribute('aria-activedescendant'); };
  const render = () => {
    list.innerHTML = hits.map((h, i) => `<li role="option" id="pd-${i}" aria-selected="${i === sel}" data-i="${i}"><strong>/${h.cmd}${h.variant ? `:${h.variant}` : ''}</strong><span>${h.text}</span></li>`).join('');
    ta.setAttribute('aria-activedescendant', `pd-${sel}`);
  };
  const find = () => {
    const m = ta.value.slice(0, ta.selectionStart).match(/;;([\w-]*)(?::([\w-]*))?$/);
    if (!m) return close();
    tokenStart = ta.selectionStart - m[0].length; const q = m[1].toLowerCase(); const vs = m[2];
    hits = LIB.filter((p) => !q || p.cmd.includes(q) || p.title.toLowerCase().includes(q)).map((p) => (vs && p.variants?.[vs] ? { ...p, text: p.variants[vs], variant: vs } : p));
    sel = 0; if (!hits.length) return close(); list.hidden = false; render();
  };
  const insert = (h) => { const end = ta.selectionStart; ta.value = ta.value.slice(0, tokenStart) + h.text + ta.value.slice(end); ta.selectionStart = ta.selectionEnd = tokenStart + h.text.length; close(); ta.focus(); };
  ta.addEventListener('input', find);
  ta.addEventListener('keydown', (ev) => {
    if (list.hidden) return;
    if (ev.key === 'ArrowDown') { ev.preventDefault(); sel = (sel + 1) % hits.length; render(); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); sel = (sel - 1 + hits.length) % hits.length; render(); }
    else if (ev.key === 'Enter' || ev.key === 'Tab') { ev.preventDefault(); insert(hits[sel]); }
    else if (ev.key === 'Escape') { ev.preventDefault(); close(); }
  });
  list.addEventListener('mousedown', (ev) => { const li = ev.target.closest('li'); if (li) { ev.preventDefault(); insert(hits[+li.dataset.i]); } });
  $$('[data-try]', el).forEach((b) => b.addEventListener('click', () => { ta.value = b.dataset.try; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); find(); }));
}

/* ---- Research: how many tokens does a diffusion model commit at once? ---------------------- */
function unmasking(el) {
  const N = 16;
  const CONF = [0.92, 0.35, 0.78, 0.5, 0.97, 0.41, 0.66, 0.88, 0.3, 0.74, 0.95, 0.45, 0.6, 0.82, 0.38, 0.7];
  frame(el, {
    kind: 'Illustration', title: 'Filling in a sentence in fewer steps',
    controls: `${seg([['conf', 'Most confident first'], ['ltr', 'Left to right']], 'Order')}<label class="inline">Tokens committed per step <output data-ko></output><input type="range" min="1" max="8" value="2" data-k aria-label="Tokens per step"></label><button type="button" class="linkish" data-run>Replay</button>`,
    body: `<div class="um" data-cells></div><dl class="readout"><div><dt>Steps taken</dt><dd data-steps>0</dd></div><div><dt>Compared with one token at a time</dt><dd data-rel>0</dd></div></dl>`,
    caption: 'Schematic, with invented confidence values: no data and no result. A diffusion language model starts with every position masked and commits some of them at each step. Committing more per step is cheaper, but whether the committed tokens are right is the research question: deciding <em>which</em> positions to commit, from the model’s confidence alone or from more, is what the unmasking-policy work studies. My own results are not published on this site yet.',
    alt: 'Sixteen masked positions are revealed over several steps. Committing more tokens per step needs fewer steps, which costs less computation, but may commit wrong tokens. Order can be most confident first or left to right.',
  });
  const cells = $('[data-cells]', el); let order = 'conf'; let timer;
  cells.innerHTML = Array.from({ length: N }, (_, i) => `<span class="um__c" style="--cf:${CONF[i]}"><b></b></span>`).join('');
  const nodes = $$('.um__c', el);
  const plan = () => {
    const k = +$('[data-k]', el).value;
    const idx = [...Array(N).keys()]; if (order === 'conf') idx.sort((a, b) => CONF[b] - CONF[a]);
    const when = []; idx.forEach((pos, r) => { when[pos] = Math.floor(r / k) + 1; });
    return { k, when, total: Math.ceil(N / k) };
  };
  const show = (upto, p) => { nodes.forEach((n, i) => { const on = p.when[i] <= upto; n.classList.toggle('is-on', on); n.firstChild.textContent = on ? p.when[i] : ''; }); $('[data-steps]', el).textContent = Math.min(upto, p.total); $('[data-rel]', el).textContent = `${(p.total / N * 100).toFixed(0)}% of the steps`; };
  const run = () => {
    clearInterval(timer); const p = plan(); $('[data-ko]', el).textContent = p.k;
    if (reduced()) return show(p.total, p);
    let s = 0; show(0, p); timer = setInterval(() => { s++; show(s, p); if (s >= p.total) clearInterval(timer); }, 520);
  };
  wireSeg(el, (v, g) => { if (!g.closest('.demo__bar')) return; order = v; run(); });
  $('[data-k]', el).addEventListener('input', run); $('[data-run]', el).addEventListener('click', run); run();
}


/* ---- AmbleOut: how far did each real source get? -------------------------------------------- */
function sources(el) {
  const GATES = ['robots.txt', 'Terms and login walls', 'Machine-readable events', 'Test extraction', 'Human review'];
  /* stop = index of the gate that ended it; null = passed every gate. All outcomes are from AmbleOut's own source registry and research notes. */
  const S = [
    { n: 'Edinburgh Leisure', v: 'Declined', stop: 0, t: 'The WordPress events API was refused by robots.txt. The agent respected that and did not retry.' },
    { n: 'Students’ association', v: 'Declined', stop: 0, t: 'robots.txt disallows the whole site, so the source is recorded as excluded, not crawled.' },
    { n: 'Eventbrite search pages', v: 'Declined', stop: 1, t: 'Not crawled: its terms of use. The documented route is the official API with an organisation token.' },
    { n: 'Meetup search pages', v: 'Declined', stop: 1, t: 'Not crawled. Public per-group calendar feeds may be used once specific groups are identified.' },
    { n: 'Facebook and Instagram', v: 'Declined', stop: 1, t: 'Could not be inspected. No login wall, rate restriction or private group was bypassed.' },
    { n: 'A quiz-night site', v: 'Deferred', stop: 3, t: 'The tested endpoint gave too few upcoming events to meet the minimum. Proposed for review, not activated.' },
    { n: 'A community centre', v: 'Used, narrowed', stop: null, t: 'Activated through its WordPress events API. The agent chose a “featured only” filter so private room bookings were not imported.' },
    { n: 'A language exchange', v: 'Used, reviewed', stop: null, t: 'The agent wrote a selector parser and the server validated it. Its events start at a reduced confidence, so they are reviewed until an editor raises it.' },
  ];
  frame(el, {
    kind: 'Measured', title: 'Eight real sources, five gates',
    body: `<div class="gt"><ol class="gt__track" aria-label="Gates" data-track>${GATES.map((g, i) => `<li data-g="${i}"><i></i><span>${g}</span></li>`).join('')}</ol>
      <ul class="gt__list" role="list">${S.map((x, i) => `<li><button type="button" data-i="${i}" aria-pressed="${i === 0}"><span class="gt__n">${x.n}</span><span class="gt__v gt__v--${x.stop === null ? 'used' : x.stop === 3 ? 'defer' : 'no'}">${x.v}</span></button></li>`).join('')}</ul>
      <div class="gt__detail"><p class="gt__text" data-text aria-live="polite"></p></div></div>`,
    caption: 'Outcomes are taken from AmbleOut’s own source registry and research notes, with some organisers anonymised. “Declined” means the agent stopped and the refusal was recorded. A source that passes still has its events reviewed. The generic investigation is capped in requests and pages, and never activates a source by itself.',
    alt: 'Eight sources and how far each got. Edinburgh Leisure and a students’ association were stopped by robots.txt. Eventbrite and Meetup search pages and Facebook and Instagram were stopped by terms or login walls. A quiz site was deferred for low yield. A community centre and a language exchange were used, the first narrowed to avoid private bookings, the second with events held for review.',
  });
  const items = $$('.gt__track li', el); const text = $('[data-text]', el);
  const show = (i) => {
    const x = S[i];
    $$('.gt__list button', el).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === i)));
    items.forEach((li, g) => { li.className = x.stop === null ? 'is-pass' : g < x.stop ? 'is-pass' : g === x.stop ? 'is-stop' : 'is-skip'; });
    text.textContent = x.t;
  };
  el.addEventListener('click', (ev) => { const b = ev.target.closest('.gt__list button'); if (b) show(+b.dataset.i); });
  show(0);
}

/* ---- AmbleOut: three ways to discover sources ------------------------------------------------ */
function strategies(el) {
  const T = {
    fixed: { tag: 'Measured', steps: ['Read the two registered routes', 'Publish what they contain'], stats: [['Reads', 'the registered routes'], ['Cost', 'least'], ['Published', 'the exhibition']], note: 'One museum source, one paired run. The fixed strategy reads exactly the routes it was given.' },
    adaptive: { tag: 'Measured', steps: ['Read the two registered routes', 'Follow one link seen on a first-party page', 'Only if the target is already reviewed and in the pool', 'Publish what they contain'], stats: [['Reads', 'the routes plus one reviewed link'], ['Cost', 'more requests and time'], ['Published', 'the exhibition and a timed audio-described visit']], note: 'The same source and the same caps. It spent more to find one more event, and it cannot activate a new source on its own.' },
    recursive: { tag: 'No live result', steps: ['An agent proposes a new way to read a source', 'It is tested on fixtures', 'An independent reviewer approves the exact source, connector and version', 'Only then can the next run use it', 'If approval is withdrawn, the run stops and queued work is cancelled'], stats: [['Reads', 'a newly approved capability'], ['Cost', 'not measured'], ['Published', 'not measured']], note: 'The gates and recovery are verified on synthetic fixtures. The three-way trial has not been run on real sources, so there is no result to show.' },
  };
  frame(el, {
    kind: 'Illustration', title: 'Fixed, adaptive and recursive discovery',
    controls: seg([['fixed', 'Fixed sources'], ['adaptive', 'Adaptive'], ['recursive', 'Recursive']], 'Strategy'),
    body: `<div class="st"><ol class="st__steps" data-steps></ol><dl class="readout" data-stats></dl><p class="demo__note" data-note></p></div>`,
    caption: 'The two measured outcomes are from one pair of runs on a single museum source, with the same starting data, caps and time limit. Exact counts are withheld. They are one data point, not a comparison of strategies. The recursive arm is the design under test, shown as a mechanism only. In the repository these are three arms compared against one independently validated sample.',
    alt: 'Fixed collection published the exhibition. Adaptive collection followed one reviewed link, spent more requests and time, and also published a timed audio-described visit. The recursive arm adopts independently approved new capabilities; it has no live result yet.',
  });
  const steps = $('[data-steps]', el); const stats = $('[data-stats]', el); const note = $('[data-note]', el); const kind = $('.demo__kind', el);
  let timer; let cur = 'fixed';
  const paint = () => {
    const t = T[cur]; clearInterval(timer);
    kind.textContent = t.tag; kind.className = `demo__kind demo__kind--${t.tag === 'Measured' ? 'measured' : 'illustration'}`;
    steps.innerHTML = t.steps.map((s, i) => `<li class="${cur === 'recursive' && i === 2 ? 'is-gate' : ''}">${s}</li>`).join('');
    stats.innerHTML = t.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    note.textContent = t.note;
    const lis = $$('li', steps);
    const on = (n) => lis.forEach((li, i) => li.classList.toggle('is-on', i <= n));
    if (reduced()) return on(lis.length);
    let n = -1; timer = setInterval(() => { n = (n + 1) % (lis.length + 2); on(n); }, 900);
  };
  wireSeg(el, (v, g) => { if (!g.closest('.demo__bar')) return; cur = v; paint(); });
  paint();
}

/* ---- DJ AI: measured results from the paper ------------------------------------------------- */
function djai(el) {
  const R = {
    curated: { cos: [0.3735, 0.3888], dtw: [4.3117, 4.5018], label: 'Curated, already compatible playlist' },
    random: { cos: [0.3894, 0.4112], dtw: [4.4038, 4.7111], label: 'Randomly chosen songs' },
  };
  frame(el, {
    kind: 'Measured', title: 'DJ-AI against a standard crossfade',
    controls: seg([['curated', 'Curated playlist'], ['random', 'Random songs']], 'Test set'),
    body: `<div data-bars></div><p class="demo__note">Lower is better. Bars start at zero, so small differences look small: that is the honest scale.</p>
      <p class="demo__sub">Blind listening test · 20 listeners, 10 pairs each</p>
      <div class="split" role="img" aria-label="DJ-AI transitions were chosen 70.5 percent of the time and the crossfade 29.5 percent"><i class="split__a" style="width:70.5%"><b>DJ-AI 70.5%</b></i><i class="split__b" style="width:29.5%"><b>Crossfade 29.5%</b></i></div>`,
    caption: 'All numbers are from the paper (Audio Mostly 2025). Chromatic cosine distance measures tonal similarity across the join; chromatic DTW distance measures rhythmic alignment. The listening test had professional DJs, amateur DJs and casual listeners. It is a small sample against one baseline.',
    alt: 'On a curated playlist DJ-AI scored 0.3735 against 0.3888 for a crossfade on cosine distance, and 4.3117 against 4.5018 on DTW. On random songs it scored 0.3894 against 0.4112 and 4.4038 against 4.7111. In a blind test of 20 listeners DJ-AI transitions were preferred 70.5 percent of the time.',
  });
  const out = $('[data-bars]', el);
  const row = (name, [a, b], max) => `<div class="djr"><p class="djr__n">${name}<small>${(((b - a) / b) * 100).toFixed(1)}% lower with DJ-AI</small></p>
    <div class="hb"><span class="hb__l">DJ-AI</span><span class="hb__t"><i class="is-good" style="width:${(a / max) * 100}%"></i></span><span class="hb__v">${a}</span></div>
    <div class="hb"><span class="hb__l">Crossfade</span><span class="hb__t"><i style="width:${(b / max) * 100}%"></i></span><span class="hb__v">${b}</span></div></div>`;
  const paint = (k) => { const r = R[k]; out.innerHTML = row('Tonal mismatch (chromatic cosine distance)', r.cos, 0.5) + row('Rhythmic mismatch (chromatic DTW distance)', r.dtw, 5.5); };
  wireSeg(el, (v, g) => { if (g.closest('.demo__bar')) paint(v); });
  paint('curated');
}

/* ---- Task Projection Network: a schematic -------------------------------------------------- */
function tpn(el) {
  frame(el, {
    kind: 'Illustration', title: 'Pull each message towards its class’s anchor',
    controls: `<label class="inline">Projection <output data-po>0%</output><input type="range" min="0" max="100" value="0" data-s aria-label="Projection strength"></label><button type="button" class="linkish" data-go>Animate</button>`,
    body: `<svg class="tpn" viewBox="0 0 400 260" role="img" aria-label="Points of three classes that overlap, and move toward three anchors as the projection grows"><rect x="0.5" y="0.5" width="399" height="259" fill="none" stroke="var(--line)"/><g data-layer></g></svg>
      <dl class="readout"><div><dt>Nearest anchor is the wrong class</dt><dd data-wrong class="is-bad">0</dd></div><div><dt>Messages</dt><dd data-n>0</dd></div></dl>`,
    caption: 'Schematic with invented points. It shows the idea: the encoder is frozen, a small network learns to move each input towards its class’s anchor, and the nearest anchor decides. The straight-line movement here is a simplification of what the network learns. It is not data from the paper.',
    alt: 'Three groups of points overlap at first. As the projection increases, each point moves towards the anchor for its class, and fewer points are nearest to the wrong anchor.',
  });
  const rnd = (() => { let a = 7; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
  const anchors = [[80, 70], [320, 80], [200, 205]]; const cols = ['var(--c-cost)', 'var(--c-attention)', 'var(--c-authority)'];
  const pts = []; const mid = [200, 130];
  anchors.forEach((a, c) => { for (let i = 0; i < 12; i++) { const bx = mid[0] + (a[0] - mid[0]) * 0.45, by = mid[1] + (a[1] - mid[1]) * 0.45; pts.push({ c, x: bx + (rnd() - 0.5) * 120, y: by + (rnd() - 0.5) * 90 }); } });
  const layer = $('[data-layer]', el); const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); layer.append(n); return n; };
  const aN = anchors.map((a, c) => { const r = mk('circle', { cx: a[0], cy: a[1], r: 11, fill: 'none', stroke: cols[c], 'stroke-width': 2.5 }); mk('circle', { cx: a[0], cy: a[1], r: 3, fill: cols[c] }); return r; });
  const pN = pts.map((p) => mk('circle', { r: 5, fill: cols[p.c], 'fill-opacity': 0.85, stroke: 'var(--bg)', 'stroke-width': 1 }));
  const slider = $('[data-s]', el);
  const paint = () => {
    const t = slider.value / 100; let wrong = 0;
    pts.forEach((p, i) => { const a = anchors[p.c]; const x = p.x + (a[0] - p.x) * t; const y = p.y + (a[1] - p.y) * t;
      let best = 0, bd = 1e9; anchors.forEach((q, k) => { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < bd) { bd = d; best = k; } });
      const bad = best !== p.c; if (bad) wrong++;
      pN[i].setAttribute('cx', x); pN[i].setAttribute('cy', y); pN[i].setAttribute('stroke', bad ? 'var(--text)' : 'var(--bg)'); pN[i].setAttribute('stroke-width', bad ? 2.2 : 1); });
    $('[data-wrong]', el).textContent = wrong; $('[data-n]', el).textContent = pts.length; $('[data-po]', el).textContent = `${slider.value}%`;
  };
  let timer; $('[data-go]', el).addEventListener('click', () => { clearInterval(timer); slider.value = 0; paint(); if (reduced()) { slider.value = 100; return paint(); } timer = setInterval(() => { slider.value = +slider.value + 2; paint(); if (+slider.value >= 100) clearInterval(timer); }, 40); });
  slider.addEventListener('input', () => { clearInterval(timer); paint(); }); paint();
}

const DEMOS = { djai, tpn, agentlane, pigeon, frugal, calculator, promptdeck, unmasking, sources, strategies };

export function initDemos() {
  const els = $$('[data-demo]'); if (!els.length) return;
  const start = (el) => { const f = DEMOS[el.dataset.demo]; if (f && !el.dataset.ready) { el.dataset.ready = '1'; f(el); } };
  if (!('IntersectionObserver' in window)) return els.forEach(start);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); start(e.target); } }), { rootMargin: '250px' });
  els.forEach((el) => io.observe(el));
}
