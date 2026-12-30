/* Loading video -> Continue sign -> New Year greeting -> messages */

const $ = (id) => document.getElementById(id);

const intro = $('intro');
const loop = $('loop');
const continueButton = $('continue');
const pages = $('pages');
const hint = $('hint');
const fireworks = $('fireworks');

const HINT_DELAY = 3500; // ms before "Scroll down" appears
const COLORS = ['#ffcf4a', '#fce8b2', '#ff7a59', '#ff8fc7', '#8fe07a', '#8fd8e8'];

/* ========== Background music ========== */
// Browsers only allow sound after a tap, so it starts on the first one.
addEventListener('click', () => $('music').play().catch(() => {}), { once: true });

$('mute').addEventListener('click', (event) => {
  const music = $('music');
  music.muted = !music.muted;
  event.target.textContent = music.muted ? 'Unmute music' : 'Mute music';
});

/* ========== Loading screen ========== */
const showContinue = () => { continueButton.hidden = false; };

intro.classList.add('on');
intro.addEventListener('ended', () => {
  loop.play().then(() => {
    loop.classList.add('on');
    intro.classList.remove('on');
  }).catch(() => {});
  showContinue();
});
intro.addEventListener('error', showContinue);
intro.play().catch(() => {
  addEventListener('click', () => intro.play(), { once: true });
  setTimeout(showContinue, 4000);
});

/* ========== Pixel-art Continue sign ========== */
const sign = $('sign').getContext('2d');
const FONT = { // 5x7 letters
  C: '01110 10001 10000 10000 10000 10001 01110',
  O: '01110 10001 10001 10001 10001 10001 01110',
  N: '10001 11001 11001 10101 10011 10011 10001',
  T: '11111 00100 00100 00100 00100 00100 00100',
  I: '11111 00100 00100 00100 00100 00100 11111',
  U: '10001 10001 10001 10001 10001 10001 01110',
  E: '11111 10000 10000 11110 10000 10000 11111'
};
let frame = 0;

function box(color, x, y, w, h) {
  sign.fillStyle = color;
  sign.fillRect(x, y, w, h);
}

function word(text, x, y, color) {
  [...text].forEach((letter, i) =>
    FONT[letter].split(' ').forEach((row, r) =>
      [...row].forEach((bit, c) => {
        if (bit === '1') box(color, x + i * 8 + c, y + r * 2, 1, 2);
      })));
}

function leaf(x, y, flip) {
  const part = (color, dx, dy, w) => box(color, flip ? x - dx - w : x + dx, y + dy, w, 1);
  part('#1f4d1c', 1, 0, 4);
  part('#6abe30', 0, 1, 6);
  part('#99e550', 1, 2, 4);
  part('#1f4d1c', 2, 3, 3);
}

function drawSign() {
  sign.clearRect(0, 0, 96, 44);
  box('#4a2410', 5, 12, 86, 30);
  box('#4a2410', 3, 14, 90, 26);
  box('#e8a24a', 5, 14, 86, 26);
  box('#b86b2b', 7, 16, 82, 22);
  box('#f7d188', 9, 18, 78, 18);
  box('#fce8b2', 11, 19, 74, 14);
  [[6, 15], [88, 15], [6, 37], [88, 37]].forEach(([x, y]) => box('#4a2410', x, y, 2, 2));
  word('CONTINUE', 17, 21, '#d9a35b');
  word('CONTINUE', 16, 20, '#4a2410');

  const sway = frame % 2;
  box('#1f4d1c', 47, 6, 2, 6);
  leaf(48, 3 + sway, false);
  leaf(48, 4 - sway, true);
  leaf(1, 38 - sway, false);
  leaf(95, 37 + sway, true);

  const [sx, sy] = [[20, 6], [76, 4], [89, 9], [8, 7]][frame % 4];
  box('#fff6c9', sx, sy - 2, 1, 5);
  box('#fff6c9', sx - 2, sy, 5, 1);
  frame++;
}
drawSign();
setInterval(drawSign, 450);

/* ========== Stars and fireworks ========== */
// Small canvas stretched to full screen = chunky pixels
function fit(canvas, pixel) {
  const w = Math.ceil(canvas.clientWidth / pixel);
  const h = Math.ceil(canvas.clientHeight / pixel);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  return [canvas.getContext('2d'), w, h];
}

function dot(ctx, x, y, color, size = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), size, size);
}

const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), Math.random()]);
let rockets = [];
let sparks = [];
let nextLaunch = 0;
let lastTime = 0;

function drawStars(time) {
  const [ctx, w, h] = fit($('stars'), 3);
  ctx.clearRect(0, 0, w, h);
  stars.forEach(([x, y, speed], i) => {
    ctx.globalAlpha = .25 + .5 * Math.abs(Math.sin(time / 900 + i));
    dot(ctx, x * w, ((y - time / 90000 * (.3 + speed) + 2) % 1) * h, COLORS[i % COLORS.length]);
  });
}

function explode({ x, y, color }, unit) {
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const speed = (i % 2 ? 32 : 18) * unit;
    sparks.push({ x, y, color, life: 1, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed });
  }
}

function drawFireworks(time, dt) {
  const [ctx, w, h] = fit(fireworks, 4);
  const unit = Math.min(w, h) / 100;
  ctx.clearRect(0, 0, w, h);

  if (time > nextLaunch) {
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    rockets.push({ x: w * (.1 + Math.random() * .8), y: h, top: h * (.1 + Math.random() * .4), color });
    nextLaunch = time + 500 + Math.random() * 600;
  }

  rockets = rockets.filter((r) => {
    r.y -= h * .8 * dt;
    dot(ctx, r.x, r.y, '#fce8b2');
    dot(ctx, r.x, r.y + 2, r.color);
    if (r.y > r.top) return true;
    explode(r, unit);
    return false;
  });

  sparks = sparks.filter((s) => {
    s.life -= dt * .8;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 1 - dt;
    s.vy = s.vy * (1 - dt) + 14 * unit * dt; // gravity
    ctx.globalAlpha = Math.max(0, Math.ceil(s.life * 4) / 4);
    dot(ctx, s.x, s.y, s.color, s.life > .7 ? 2 : 1);
    ctx.globalAlpha *= .4;
    dot(ctx, s.x - s.vx * .08, s.y - s.vy * .08, s.color); // tail
    return s.life > 0;
  });
  ctx.globalAlpha = 1;
}

function animate(time) {
  const dt = Math.min((time - lastTime) / 1000, .05);
  lastTime = time;
  drawStars(time);
  if (!fireworks.hidden && pages.scrollTop < pages.clientHeight) drawFireworks(time, dt);
  requestAnimationFrame(animate);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(animate);

/* ========== Pixel iris transition ========== */
function transition(swapScreens) {
  const [ctx, w, h] = fit(Object.assign($('wipe'), { hidden: false }), 14);
  const max = Math.hypot(w, h) / 2 + 1;
  let start;
  let swapped = false;

  function step(time) {
    start ??= time;
    const t = (time - start) / 800; // close, short hold, open
    if (t >= 1 && !swapped) {
      swapped = true;
      swapScreens();
    }
    const radius = max * Math.max(0, t < 1 ? 1 - t : t - 1.25);
    ctx.fillStyle = '#1a0d06';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.hypot(x + .5 - w / 2, y + .5 - h / 2) < radius) ctx.clearRect(x, y, 1, 1);
      }
    }
    if (t < 2.25) requestAnimationFrame(step);
    else $('wipe').hidden = true;
  }
  requestAnimationFrame(step);
}

/* ========== Scrolling: fade in, slide down, fade out ========== */
function updateScroll() {
  const height = pages.clientHeight;
  for (const section of pages.children) {
    const top = section.offsetTop - pages.scrollTop;
    const bottom = top + section.offsetHeight;
    const distance = (top > 0 ? top : Math.min(bottom - height, 0)) / height;
    const box = section.firstElementChild;
    box.style.opacity = Math.max(0, 1 - Math.abs(distance) * 1.8);
    box.style.transform = `translateY(${-distance * height * 1.15}px)`;
  }
  fireworks.style.opacity = Math.max(0, 1 - (pages.scrollTop / height) * 2);
  hint.classList.toggle('away', pages.scrollTop > height * .1);
}
pages.addEventListener('scroll', updateScroll, { passive: true });
addEventListener('resize', () => { if (!pages.hidden) updateScroll(); });

/* ========== Buttons ========== */
function showPages() {
  loop.pause();
  intro.pause();
  $('stage').hidden = true;
  pages.hidden = false;
  fireworks.hidden = false;
  document.body.classList.add('night');
  updateScroll();
  setTimeout(() => { hint.hidden = false; }, HINT_DELAY);
}

continueButton.addEventListener('click', () => {
  continueButton.disabled = true;
  transition(showPages);
});
$('replay').addEventListener('click', () => location.reload());
