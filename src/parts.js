// Pieces the pages are put together from. vite.config.js swaps each <!--use:name--> for the piece with that name,
// so everything below ends up as plain HTML and nothing here is sent to visitors.
import { work } from './work.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- The logo
const mark = '<svg class="mark" viewBox="0 0 56 40" aria-hidden="true"><path d="M0 0h12a20 20 0 0 1 0 40H0zM8 8v24h4a12 12 0 0 0 0-24z"/><path d="M24 0h12a20 20 0 0 1 0 40H24zM32 8v24h4a12 12 0 0 0 0-24z"/></svg>';
const logo = `<a class="logo" href="/">${mark}<span>Daive Development</span></a>`;
const arrow = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5"/></svg>';

// ---- The sample product: a home coffee course. The cup is the logo's D turned on its side.
// The background is drawn far wider than the cup, so it fills a box of any shape without cropping the cup.
const cup = (cls = '') => `<svg class="cup ${cls}" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <rect x="-400" y="-400" width="1200" height="1200" class="c-bg"/><circle cx="200" cy="196" r="150" class="c-sun"/><rect x="-400" y="316" width="1200" height="600" class="c-table"/>
  <g fill="#1b1c1f"><path d="M138 62h124l-34 62h-56z"/><rect x="118" y="50" width="164" height="14" rx="7"/><rect x="186" y="122" width="28" height="16" rx="3"/></g>
  <path class="pour" d="M200 138v64" fill="none" stroke="#3a1a10" stroke-width="7" stroke-linecap="round"/>
  <path d="M284 218h10a31 31 0 0 1 0 62h-22" class="c-ear"/>
  <path d="M112 200h176v28a88 88 0 0 1-176 0z" class="c-cup"/><path d="M288 200v28a88 88 0 0 1-88 88 110 110 0 0 0 52-116z" class="c-shade"/><rect x="128" y="200" width="144" height="9" rx="4.5" fill="#3a1a10"/>
  <rect x="96" y="314" width="208" height="12" rx="6" class="c-cup"/></svg>`;
const tick = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const play = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3l8 5-8 5z"/></svg>';
const LESSONS = ['Pick your beans', 'Get the grind right', 'The pour', 'Milk without a machine', 'Fix a bad cup'];
const lessons = (done = 2, on = 2) => `<ol class="m-less">${LESSONS.map((l, i) => `<li class="${i < done ? 'did' : ''} ${i === on ? 'on' : ''}"><i>${tick}</i><span>${l}</span></li>`).join('')}</ol>`;

// 1em inside a picture is one sixtieth of its width, so it scales like an image (see .fit in style.css)
const course = () => `<div class="fit"><div class="m m-course" aria-hidden="true">
  <div class="m-top"><b>Better coffee at home</b><span class="m-me"></span></div>
  <div class="m-cols"><div><div class="m-vid">${cup()}<span class="m-play">${play}</span><span class="m-time"><i></i></span></div><p class="m-h">The pour</p><p class="m-p">Slow circles, and stop at three minutes.</p></div>
  <div><p class="m-k">2 of 5 watched</p>${lessons()}</div></div></div></div>`;

const phone = () => `<div class="fit"><div class="m m-phone" aria-hidden="true"><div class="m-screen"><div class="m-cover">${cup()}</div><p class="m-h">Better coffee at home</p><p class="m-p">Five short lessons. Use the kettle you already own.</p>${lessons(5, -1)}<span class="m-btn">Get the course</span></div></div></div>`;

const guide = () => `<div class="fit"><div class="m m-guide" aria-hidden="true">
  <div class="m-page"><p class="m-h">Get the grind right</p><p class="m-p">Too fine and it tastes bitter. Too coarse and it tastes like water. Start in the middle and change one thing at a time.</p>
  <ul><li><b>French press</b><i style="--w:88%"></i></li><li><b>Pour over</b><i style="--w:58%"></i></li><li><b>Moka pot</b><i style="--w:34%"></i></li><li><b>Espresso</b><i style="--w:16%"></i></li></ul><p class="m-k">Coarse to fine</p></div>
  <div class="m-book">${cup('grey')}<p>The home coffee guide</p></div></div></div>`;

const book = () => `<div class="fit"><div class="m m-book" aria-hidden="true">${cup('grey')}<p>The home coffee guide</p></div></div>`;

const members = () => `<div class="fit"><div class="m m-club" aria-hidden="true"><div class="m-side"><b>Coffee club</b><span class="on">Show your cup</span><span>Ask me anything</span><span>Beans worth buying</span><span>Live calls</span></div>
  <div class="m-chat"><p class="m-b" style="--c:#aeb2ba"><b>Maya</b>Day three of the slow pour. Look at this!</p><div class="m-shot">${cup()}</div><p class="m-b" style="--c:#6d727c"><b>Tom</b>What grind did you use?</p><p class="m-b me" style="--c:#ea1019"><b>You</b>That looks great, Maya. We'll go through it on Thursday's call.</p></div></div></div>`;

const sell = () => `<div class="fit"><div class="m m-sell" aria-hidden="true"><div class="m-url"><i></i><i></i><i></i></div><div class="m-hero"><div><p class="m-h">Better coffee at home</p><p class="m-p">Five short lessons. Use the kettle you already own.</p><span class="m-btn">Get the course</span></div>${cup()}</div>
  <div class="m-three"><p><b>Watch it anywhere</b>Phone, laptop or TV.</p><p><b>Short lessons</b>Each one fits in a brew.</p><p><b>Ask questions</b>Get answers under every lesson.</p></div></div></div>`;

const DAYS = [['Mon', 'Short video: why your coffee is bitter', 'Video'], ['Tue', 'Reply to questions and save the good ones', 'Comments'], ['Wed', 'Email: one fix to try tomorrow morning', 'Email'], ['Thu', 'Live call with members', 'Call'], ['Fri', 'Try a new first line on the page', 'Page']];
const grow = () => `<div class="fit"><div class="m m-grow" aria-hidden="true"><p class="m-h">This week</p><ol>${DAYS.map(([d, t, k], i) => `<li style="--i:${i}"><b>${d}</b><span>${t}</span><em>${k}</em></li>`).join('')}</ol></div></div>`;

// ---- The scroll scene. One video (.s-cover) moves through four settings; main.js moves it as you scroll.
const scene = () => `<div class="s-box" aria-hidden="true">
  <div class="s-phone"></div>
  <div class="s-win s-course"><div class="m-top"><b>Better coffee at home</b><span class="m-me"></span></div><p class="m-h">The pour</p><p class="m-p">Slow circles, and stop at three minutes.</p>${lessons(0, 2)}</div>
  <div class="s-win s-page"><div class="m-url"><i></i><i></i><i></i></div><p class="m-h">Better coffee at home</p><p class="m-p">Five short lessons. Use the kettle you already own.</p><span class="m-btn">Get the course</span></div>
  <div class="s-win s-pay"><p class="m-h">Checkout</p><p class="s-item"><b>Better coffee at home</b><span>Five lessons</span></p><span class="s-field">you@example.com</span><span class="s-field">Card number</span><span class="m-btn s-go">Pay</span></div>
  <div class="s-cover">${cup()}<span class="m-play">${play}</span><p class="s-cap"><b>@yourname</b>The pour that fixed my coffee</p></div>
  <p class="s-say" style="left:0;top:13em"><span>How do you pour it that slowly?</span></p><p class="s-say r" style="right:0;top:24em"><span>What grinder is that?</span></p><p class="s-say" style="left:1em;top:37em"><span>Please make a full course!</span></p>
  <div class="s-in"><i>${tick}</i><p><b>You're in.</b>Lesson one is ready to watch.</p></div></div>`;

// ---- Client work, from src/work.js. Nothing shows until there is at least one project in there.
const project = (p, i) => `<li class="job${i % 2 ? ' flip' : ''}"><div class="job-pic"><img src="/work/${esc(p.image)}" alt="${esc(p.alt || `The ${p.name} site`)}" loading="lazy"${p.size ? ` width="${p.size[0]}" height="${p.size[1]}"` : ''}></div>
  <div class="job-say"><h3>${esc(p.name)}</h3><p>${esc(p.about)}</p>${p.made?.length ? `<ul class="made">${p.made.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}${p.quote ? `<blockquote><p>${esc(p.quote)}</p>${p.by ? `<cite>${esc(p.by)}</cite>` : ''}</blockquote>` : ''}${p.link ? `<a class="more" href="${esc(p.link)}" target="_blank" rel="noopener">Visit the site ${arrow}</a>` : ''}</div></li>`;
const jobs = () => work.length ? `<section class="work" id="work"><div class="wrap"><h2 class="up">Our work</h2><ul>${work.map(project).join('')}</ul></div></section>` : '';
const worklink = () => work.length ? '<a href="#work">Our work</a>' : '';

const footer = `<footer><div class="wrap"><span>© 2027 Daive Development</span><nav aria-label="Footer"><a href="https://www.instagram.com/daivescales/" target="_blank" rel="noopener">Instagram</a><a href="/privacy">Privacy</a></nav></div></footer>`;

const parts = { mark, logo, arrow, cup, course, phone, guide, book, members, sell, grow, scene, jobs, worklink, footer };
export const fill = html => html.replace(/<!--use:([a-z]+)-->/g, (_, k) => { const p = parts[k]; if (!p) throw new Error(`No piece called "${k}" in src/parts.js`); return typeof p === 'function' ? p() : p; });
