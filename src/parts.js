// Pieces the pages are put together from. vite.config.js swaps each <!--use:name--> for the piece with that name,
// so everything below ends up as plain HTML and nothing here is sent to visitors.
import { work } from './work.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- The logo, drawn as one shape from the original artwork
const mark = '<svg class="mark" viewBox="0 0 1032 726" aria-hidden="true"><path fill-rule="evenodd" d="M0 0H423A265 246.5 0 0 1 687.3 265H811A221 230.5 0 0 1 811 726H381V493H0ZM143 114V380H418.5A120 133 0 0 0 418.5 114ZM519 381V616.5H783A108 117.75 0 0 0 783 381Z"/></svg>';
const logo = `<a class="logo" href="/">${mark}<span>Daive Development</span></a>`;
const tick = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';

// ---- The sample course. It works: pick a lesson, mark it done, and the progress moves.
const LESSONS = [
  ['Collect the questions', 'Open your last 20 posts. Write down every question people asked in the comments and messages, word for word.'],
  ['Find the one that repeats', 'Group the questions that mean the same thing. The biggest group is what people already want help with.'],
  ['Promise one result', 'Finish this sentence: “After this, you’ll be able to…” If your answer needs the word “and”, you have two products.'],
  ['Choose the format', 'If people need to watch you do it, make a course. If they need steps to follow, make a guide. If they need help along the way, make a members area.'],
];
const course = `<div class="demo course" id="course">
  <div class="course-list"><p class="demo-name">Find your first product</p><p class="course-count" aria-live="polite"><span>0 of ${LESSONS.length} done</span></p><div class="course-bar" aria-hidden="true"><i></i></div>
    <ol>${LESSONS.map(([t], i) => `<li><button type="button" aria-pressed="${i === 0}"><i>${tick}</i><span>${t}</span></button></li>`).join('')}</ol></div>
  <div class="course-page">${LESSONS.map(([t, p], i) => `<div class="lesson"${i ? ' hidden' : ''}><h4 tabindex="-1">${t}</h4><p>${p}</p></div>`).join('')}<button type="button" class="btn dark" id="done">Mark as done</button></div>
</div>`;

// ---- The sample product page. Colour, size and quantity change the picture, the price and the cart.
const COLOURS = [['oxblood', 'Oxblood', '#5a1822'], ['ice', 'Ice', '#c3d3dc'], ['black', 'Black', '#1f1e20']];
const pic = (name, attrs) => `<picture><source srcset="/art/${name}.avif" type="image/avif"><img src="/art/${name}.jpg" ${attrs}></picture>`;
const shop = `<div class="demo shop" id="shop">
  <div class="shop-pics">${COLOURS.map(([k, n], i) => pic(`flask-${k}`, `width="900" height="1000" alt="${n} steel bottle with the Daive Development logo"${i ? ' hidden' : ''} data-colour="${k}" loading="lazy"`)).join('')}</div>
  <form class="shop-buy" id="buy">
    <p class="shop-cart" aria-live="polite">Cart <b>0</b></p>
    <p class="demo-name">Everyday bottle</p><p class="shop-price" id="price">$32</p>
    <fieldset><legend>Color: <span id="colour">Oxblood</span></legend><div class="swatches">${COLOURS.map(([k, n, c], i) => `<label><input type="radio" name="colour" value="${k}" data-name="${n}"${i ? '' : ' checked'}><span style="--c:${c}"></span><span class="sr">${n}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Size</legend><div class="sizes"><label><input type="radio" name="size" value="32" checked><span>17 oz</span></label><label><input type="radio" name="size" value="38"><span>25 oz</span></label></div></fieldset>
    <div class="shop-row"><div class="qty"><button type="button" data-by="-1" aria-label="One fewer">−</button><output id="qty" aria-label="Quantity">1</output><button type="button" data-by="1" aria-label="One more">+</button></div><button class="btn dark" id="add">Add to cart</button></div>
  </form>
</div>`;

// ---- Client work, from src/work.js
const project = p => `<li class="job">${p.image ? `<img src="/work/${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : ''}
  <div><h3>${esc(p.name)}</h3>${p.about ? `<p>${esc(p.about)}</p>` : ''}${p.made?.length ? `<p class="made">${p.made.map(esc).join(', ')}</p>` : ''}${p.quote ? `<blockquote><p>“${esc(p.quote)}”</p>${p.by ? `<cite>${esc(p.by)}</cite>` : ''}</blockquote>` : ''}${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">Visit ${esc(p.name)}</a>` : ''}</div></li>`;
const jobs = () => work.length ? `<section class="work" id="work"><div class="wrap"><h2>Our work</h2><ul>${work.map(project).join('')}</ul></div></section>` : '';
const worklink = () => work.length ? '<a href="#work">Our work</a>' : '';

const footer = `<footer><div class="wrap">${logo}<nav aria-label="Footer"><a href="https://www.instagram.com/daivescales/" target="_blank" rel="noopener">Instagram</a><a href="/privacy">Privacy</a></nav><span>© 2027 Daive Development</span></div></footer>`;

const parts = { mark, logo, course, shop, jobs, worklink, footer };
export const fill = html => html.replace(/<!--use:([a-z]+)-->/g, (_, k) => { const p = parts[k]; if (!p) throw new Error(`No piece called "${k}" in src/parts.js`); return typeof p === 'function' ? p() : p; });
