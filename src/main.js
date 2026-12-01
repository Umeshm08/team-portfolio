import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

/* ───────────── Smooth scrolling ───────────── */
const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); lenis.scrollTo(target, { duration: 1.6 }); }
  });
});

/* Scroll indicator on the right edge */
const thumb = document.querySelector('.scroll-rail i');
lenis.on('scroll', ({ progress }) => { if (thumb) thumb.style.top = `${progress * 30}px`; });

/* ───────────── Particle scene ───────────── */
const canvas = document.querySelector('#particle-canvas');
const isMobile = () => window.innerWidth < 800;
const COUNT = isMobile() ? 7000 : 16000;
const BIG = 14; // first N particles are large outlined triangles that drift around the edges

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
} catch (err) {
  console.warn('WebGL unavailable — particle scene disabled.', err);
}

if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const FOV = 40;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const rand = (a, b) => a + Math.random() * (b - a);
  const randDir = () => {
    let x, y, z, l;
    do { x = rand(-1, 1); y = rand(-1, 1); z = rand(-1, 1); l = x * x + y * y + z * z; } while (l > 1 || l < 0.01);
    l = Math.sqrt(l);
    return [x / l, y / l, z / l];
  };

  /* Palette */
  const C = {
    yellow: new THREE.Color('#ffc233'), orange: new THREE.Color('#ff8a3d'),
    purple: new THREE.Color('#8a5cff'), violet: new THREE.Color('#b48cff'),
    white: new THREE.Color('#f2f0ff'), teal: new THREE.Color('#2fe0c0'), blue: new THREE.Color('#4f7cff')
  };
  const pick = (list) => C[list[Math.floor(Math.random() * list.length)]];

  /* ── Shape generators: each returns [x, y, z] ── */
  const bigPoint = () => [rand(-6, 6) * (Math.random() < .5 ? 1 : .7), rand(-3.4, 3.4), rand(-1, 4.5)];

  function brainPoint() {
    const r = Math.random();
    if (r < 0.82) {
      const [dx, dy, dz] = randDir();
      const f = 1 + .055 * Math.sin(dx * 9 + dy * 3) * Math.sin(dy * 8 + dz * 2.5) + .045 * Math.sin(dz * 11 + dx * 4.5) + .035 * Math.sin(dy * 14 + dx * 6);
      const rad = (.9 + .1 * Math.random()) * f;
      let x = dx * 2.1 * rad, y = dy * 1.4 * rad, z = dz * 1.2 * rad;
      if (y < 0) y *= .65;
      if (y > 0) y -= Math.exp(-Math.pow(z / .12, 2)) * .18; // midline groove
      return [x, y, z];
    }
    if (r < 0.94) { // cerebellum
      const [dx, dy, dz] = randDir();
      return [-1.15 + dx * .85, -1.0 + dy * .5 + .04 * Math.sin(dy * 40), dz * .7];
    }
    const t = Math.random(), a = rand(0, Math.PI * 2), rad = .2 * (1 - .3 * t); // brain stem
    return [-.25 - .35 * t + Math.sin(a) * rad, -.8 - 1.3 * t, Math.cos(a) * rad];
  }

  function chaosPoint() { return [rand(-6.5, 6.5), rand(-3.6, 3.6), rand(-3, 3.5)]; }

  function bulbPoint() {
    const r = Math.random();
    if (r < 0.62) { // glass globe (upper part of a sphere)
      let d;
      do { d = randDir(); } while (d[1] < -.55);
      const rad = 1.4 * (.93 + .07 * Math.random());
      return [d[0] * rad, .6 + d[1] * rad, d[2] * rad];
    }
    if (r < 0.74) { // glowing core
      const d = randDir(), rad = .85 * Math.cbrt(Math.random());
      return [d[0] * rad, .6 + d[1] * rad, d[2] * rad];
    }
    if (r < 0.86) { // neck
      const t = Math.random(), y = -.75 - t * .55, a = rand(0, Math.PI * 2);
      const rad = (.85 - t * .25) * (.95 + .05 * Math.random());
      return [Math.cos(a) * rad, y, Math.sin(a) * rad];
    }
    const y = rand(-2.1, -1.3), a = rand(0, Math.PI * 2); // screw base
    const rad = .6 * (1 + .07 * Math.sin(y * 30)) * (.95 + .05 * Math.random());
    return [Math.cos(a) * rad, y, Math.sin(a) * rad];
  }

  function globePoint() {
    const d = randDir();
    const bump = 1 + .03 * Math.sin(d[0] * 7) * Math.sin(d[1] * 6 + d[2] * 4);
    const rad = (Math.random() < .86 ? rand(.97, 1) : Math.cbrt(Math.random())) * 1.9 * bump;
    return [d[0] * rad, d[1] * rad, d[2] * rad];
  }

  function swirlPoint() {
    const th = rand(0, Math.PI * 4.2);
    const arm = Math.floor(Math.random() * 3) * (Math.PI * 2 / 3);
    const rad = .15 + th * .26;
    const a = th + arm;
    const spread = .12 + rad * .12;
    return [Math.cos(a) * rad + rand(-spread, spread), Math.sin(a) * rad * .8 + rand(-spread, spread), rand(-.9, .9) * (1 - rad / 4) + Math.sin(th * 2) * .3];
  }

  /* Colour rules per shape */
  const colorFns = {
    brain: ([x, y]) => {
      if (Math.abs(x) > 1.25 && Math.random() < .75) return pick(['yellow', 'yellow', 'orange', 'violet']);
      if (y < -.7) return pick(['purple', 'violet', 'blue']);
      if (y > .7 && Math.random() < .5) return pick(['purple', 'violet', 'teal']);
      return Math.random() < .4 ? C.white : pick(['violet', 'yellow', 'teal', 'white']);
    },
    chaos: () => pick(['yellow', 'purple', 'violet', 'white', 'teal', 'orange']),
    bulb: ([, y]) => {
      if (y < -.7) return pick(['purple', 'blue', 'violet']);
      if (y > 1.4 && Math.random() < .6) return pick(['yellow', 'orange']);
      return Math.random() < .55 ? C.white : pick(['yellow', 'violet', 'white']);
    },
    globe: ([x, y, z]) => {
      const n = Math.sin(x * 2.2 + z) * Math.sin(y * 2.6 - x) + Math.sin(z * 3.1 + y);
      if (n > .5) return pick(['yellow', 'orange']);
      if (n > -.3) return pick(['violet', 'purple', 'white']);
      return pick(['teal', 'blue', 'white', 'violet']);
    },
    swirl: ([x, y]) => {
      const a = Math.atan2(y, x), r = Math.hypot(x, y);
      if (r < 1.2) return pick(['yellow', 'orange']);
      if (r < 2.4) return pick(['orange', 'purple', 'violet']);
      return pick(['teal', 'blue', 'purple']);
    }
  };

  const FORM_DEFS = [
    ['brain', brainPoint], ['chaos', chaosPoint], ['bulb', bulbPoint],
    ['globe', globePoint], ['chaos', chaosPoint], ['swirl', swirlPoint]
  ];
  const forms = FORM_DEFS.map(() => new Float32Array(COUNT * 3));
  const formColors = FORM_DEFS.map(() => new Float32Array(COUNT * 3));

  FORM_DEFS.forEach(([colorKey, gen], f) => {
    for (let i = 0; i < COUNT; i++) {
      const p = i < BIG ? bigPoint() : gen();
      const col = i < BIG ? pick(['teal', 'purple', 'yellow', 'violet']) : colorFns[colorKey](p);
      forms[f].set(p, i * 3);
      formColors[f].set([col.r, col.g, col.b], i * 3);
    }
  });

  /* Per-point random data: x=stagger, y=spin angle, z=size, w=big flag */
  const aRand = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const big = i < BIG;
    aRand.set([Math.random(), rand(0, Math.PI * 2), big ? rand(.35, .75) : rand(.035, .075), big ? 1 : 0], i * 4);
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(new Float32Array(forms[0]), 3).setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(new Float32Array(formColors[0]), 3).setUsage(THREE.DynamicDrawUsage);
  const toAttr = new THREE.BufferAttribute(new Float32Array(forms[0]), 3).setUsage(THREE.DynamicDrawUsage);
  const toColAttr = new THREE.BufferAttribute(new Float32Array(formColors[0]), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('color', colAttr);
  geometry.setAttribute('aTo', toAttr);
  geometry.setAttribute('aToColor', toColAttr);
  geometry.setAttribute('aRand', new THREE.BufferAttribute(aRand, 4));

  const uniforms = {
    uMix: { value: 1 }, uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() },
    uScale: { value: 600 }, uDim: { value: 1 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: /* glsl */`
      attribute vec3 aTo;
      attribute vec3 aToColor;
      attribute vec4 aRand;
      uniform float uMix, uTime, uPx, uScale, uDim;
      varying vec3 vColor;
      varying float vAng, vBig, vAlpha;
      void main() {
        float t = clamp((uMix - aRand.x * 0.4) / 0.6, 0.0, 1.0);
        t = t * t * (3.0 - 2.0 * t);
        vec3 p = mix(position, aTo, t);
        float burst = sin(t * 3.14159);
        p += vec3(sin(aRand.x * 40.0), cos(aRand.x * 31.0), sin(aRand.x * 23.0)) * burst * 1.3;
        p += vec3(sin(uTime * 0.4 + aRand.x * 20.0), cos(uTime * 0.35 + aRand.x * 17.0), sin(uTime * 0.3 + aRand.x * 11.0)) * (aRand.w > 0.5 ? 0.35 : 0.025);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aRand.z * uPx * uScale / -mv.z;
        vColor = mix(color, aToColor, t);
        vAng = aRand.y + uTime * (0.3 + aRand.x * 0.9) * (aRand.w > 0.5 ? 0.25 : 1.0);
        vBig = aRand.w;
        vAlpha = aRand.w > 0.5 ? 0.9 : 0.85 * uDim;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor;
      varying float vAng, vBig, vAlpha;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        p.y = -p.y;
        float c = cos(vAng), s = sin(vAng);
        p = mat2(c, -s, s, c) * p;
        float k = 1.7320508;
        float r = 0.8;
        p.x = abs(p.x) - r;
        p.y = p.y + r / k;
        if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
        p.x -= clamp(p.x, -2.0 * r, 0.0);
        float d = -length(p) * sign(p.y);
        float a;
        if (vBig > 0.5) {
          a = smoothstep(0.06, 0.0, abs(d + 0.06)) + smoothstep(0.0, -0.3, d) * 0.07;
        } else {
          a = smoothstep(0.08, -0.08, d);
        }
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`
  });

  const cloud = new THREE.Points(geometry, material);
  cloud.frustumCulled = false;
  const group = new THREE.Group();
  group.add(cloud);
  scene.add(group);

  /* ── Scroll-driven scene states ── */
  // form: index in FORM_DEFS; x/y: position on desktop; s: scale; dim: particle brightness
  const STATES = [
    { form: 0, x: 2.4, y: 0, s: 1.05, dim: 1 },    // hero — brain right
    { form: 0, x: -2.4, y: 0, s: 1.0, dim: 1 },    // about — brain left
    { form: 1, x: 0, y: 0, s: 1, dim: 1 },         // chaos
    { form: 2, x: -2.5, y: -.1, s: 1.0, dim: 1 },  // skills — lightbulb left
    { form: 3, x: 2.6, y: 0, s: 1.05, dim: 1 },    // next — globe right
    { form: 4, x: 0, y: 0, s: 1, dim: .5 },        // team / campus — dim scatter
    { form: 5, x: 0, y: .1, s: 1, dim: 1 }         // closing swirl
  ];

  let curState = -1;
  let curForm = 0;
  const posArr = posAttr.array, colArr = colAttr.array;

  /* Bake the current (possibly half-way) positions into the "from" buffers so interrupted morphs stay smooth */
  function snapshot() {
    const m = uniforms.uMix.value;
    for (let i = 0; i < COUNT; i++) {
      let t = Math.min(Math.max((m - aRand[i * 4] * 0.4) / 0.6, 0), 1);
      t = t * t * (3 - 2 * t);
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k;
        posArr[j] += (toAttr.array[j] - posArr[j]) * t;
        colArr[j] += (toColAttr.array[j] - colArr[j]) * t;
      }
    }
    posAttr.needsUpdate = true; colAttr.needsUpdate = true;
  }

  function setState(n) {
    if (n === curState) return;
    curState = n;
    const st = STATES[n];
    const mobile = isMobile();

    if (st.form !== curForm) {
      snapshot();
      toAttr.array.set(forms[st.form]);
      toColAttr.array.set(formColors[st.form]);
      toAttr.needsUpdate = true; toColAttr.needsUpdate = true;
      curForm = st.form;
      gsap.killTweensOf(uniforms.uMix);
      uniforms.uMix.value = 0;
      gsap.to(uniforms.uMix, { value: 1, duration: 2.4, ease: 'none' });
    }

    const wide = st.form === 1 || st.form === 4 || st.form === 5;
    const tx = mobile ? 0 : st.x;
    const ty = mobile ? (wide ? 0 : 1.7) : st.y;
    const ts = mobile ? (wide ? .8 : .55) : st.s;
    gsap.to(group.position, { x: tx, y: ty, duration: 2, ease: 'power3.inOut', overwrite: true });
    gsap.to(group.scale, { x: ts, y: ts, z: ts, duration: 2, ease: 'power3.inOut', overwrite: true });
    gsap.to(uniforms.uDim, { value: mobile ? Math.min(st.dim, .6) : st.dim, duration: 1.2, overwrite: true });
  }

  document.querySelectorAll('[data-state]').forEach((el) => {
    const n = Number(el.dataset.state);
    ScrollTrigger.create({
      trigger: el, start: 'top 55%', end: 'bottom 55%',
      onEnter: () => setState(n), onEnterBack: () => setState(n)
    });
  });
  setState(0);

  /* ── Pointer parallax ── */
  let px = 0, py = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth - .5) * 2;
    ty = (e.clientY / window.innerHeight - .5) * 2;
  }, { passive: true });

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uScale.value = h / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    uniforms.uPx.value = renderer.getPixelRatio();
    camera.position.z = w < 800 ? 10 : 9;
  }
  window.addEventListener('resize', () => { resize(); const s = curState; curState = -1; setState(s); });
  resize();

  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    uniforms.uTime.value = t;
    px += (tx - px) * .05; py += (ty - py) * .05;
    group.rotation.y = Math.sin(t * .18) * .22 + px * .22;
    group.rotation.x = Math.cos(t * .14) * .06 + py * .1;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
}

/* ───────────── Text reveals ───────────── */
gsap.utils.toArray('.copy, .team-copy, .logos span').forEach((el) => {
  gsap.fromTo(el, { y: 30, opacity: 0 }, {
    y: 0, opacity: 1, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 15%', toggleActions: 'play reverse play reverse' }
  });
});
gsap.from('.hero .copy > *', { y: 28, opacity: 0, duration: 1, stagger: .12, delay: .3, ease: 'power3.out' });

/* ───────────── Team carousel ───────────── */
const members = [...document.querySelectorAll('.member')];
const meta = document.querySelector('.member-meta');
const roleEl = meta.querySelector('.role'), nameEl = meta.querySelector('.name'), tagsEl = meta.querySelector('.tags'), bioEl = meta.querySelector('.bio');
let active = 0;

function layoutCarousel(animate = true) {
  const n = members.length;
  const gap = isMobile() ? 135 : 250;
  members.forEach((m, i) => {
    const off = ((i - active + 1 + n * 10) % n) - 1; // -1, 0, 1
    const props = {
      x: off * gap, scale: off === 0 ? 1.08 : .78, opacity: off === 0 ? 1 : .55,
      rotationY: off * -28, transformPerspective: 900,
      filter: off === 0 ? 'grayscale(0)' : 'grayscale(1) brightness(.85)',
      zIndex: off === 0 ? 3 : 1, duration: animate ? .7 : 0, ease: 'power3.out'
    };
    gsap.to(m, props);
  });
  const cur = members[active];
  members.forEach((m, i) => m.classList.toggle('is-active', i === active));
  const ghost = document.querySelector('.ghost-name');
  if (ghost) { gsap.fromTo(ghost, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, ease: 'power3.out' }); ghost.textContent = cur.dataset.name.split(' ')[0].toUpperCase(); }
  const countEl = document.querySelector('.car-btns .count');
  if (countEl) countEl.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(members.length).padStart(2, '0');
  gsap.fromTo(meta, { opacity: 0, x: 10 }, { opacity: 1, x: 0, duration: .5, ease: 'power2.out' });
  roleEl.textContent = cur.dataset.role;
  nameEl.textContent = cur.dataset.name;
  tagsEl.innerHTML = cur.dataset.tags.split(' · ').map((t) => `<span>${t}</span>`).join('');
  bioEl.textContent = cur.dataset.bio;
}
document.querySelector('#next').addEventListener('click', () => { active = (active + 1) % members.length; layoutCarousel(); });
document.querySelector('#prev').addEventListener('click', () => { active = (active - 1 + members.length) % members.length; layoutCarousel(); });
layoutCarousel(false);

/* Team carousel extras: click a side photo, keyboard, swipe, hover tilt, autoplay */
members.forEach((m, i) => m.addEventListener('click', () => { if (i !== active) { active = i; layoutCarousel(); restartAuto(); } }));
const teamSection = document.querySelector('#team');
let inView = false;
if (teamSection && 'IntersectionObserver' in window) new IntersectionObserver((e) => { inView = e[0].isIntersecting; }, { threshold: .5 }).observe(teamSection);
window.addEventListener('keydown', (e) => {
  if (!inView) return;
  if (e.key === 'ArrowRight') document.querySelector('#next').click();
  if (e.key === 'ArrowLeft') document.querySelector('#prev').click();
});
let sx = null;
const carouselEl = document.querySelector('.carousel');
carouselEl.addEventListener('pointerdown', (e) => { sx = e.clientX; });
window.addEventListener('pointerup', (e) => {
  if (sx === null) return;
  const dx = e.clientX - sx; sx = null;
  if (Math.abs(dx) > 50) document.querySelector(dx < 0 ? '#next' : '#prev').click();
});
carouselEl.addEventListener('pointermove', (e) => {
  const img = members[active].querySelector('img'), r = members[active].getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width - .5) * 2, ny = ((e.clientY - r.top) / r.height - .5) * 2;
  if (Math.abs(nx) <= 1.2 && Math.abs(ny) <= 1.2) img.style.transform = `perspective(700px) rotateY(${nx * 12}deg) rotateX(${-ny * 12}deg)`;
});
carouselEl.addEventListener('pointerleave', () => { members.forEach((m) => { m.querySelector('img').style.transform = ''; }); });
let autoTimer = null, hovering = false;
carouselEl.addEventListener('pointerenter', () => { hovering = true; });
carouselEl.addEventListener('pointerleave', () => { hovering = false; });
function restartAuto() {
  clearInterval(autoTimer);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  autoTimer = setInterval(() => { if (inView && !hovering) { active = (active + 1) % members.length; layoutCarousel(); } }, 5000);
}
restartAuto();
