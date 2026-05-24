import './style.css';

// ── Device capability detection ──
const TOUCH    = window.matchMedia('(pointer: coarse)').matches;
const REDUCED  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Low-end = truly weak CPU/RAM only — mobile is NOT automatically low-end
const LOW_END  = (navigator.hardwareConcurrency || 4) <= 2 &&
                 (navigator.deviceMemory        || 4) <= 1;

const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// =====================================================
// 1. INSTANT NAV SCROLL
// =====================================================
const initInstantNav = () => {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.getElementById(link.getAttribute('href').slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      // close mobile drawer if open
      document.getElementById('mobile-drawer')?.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
};

// =====================================================
// 2. PARTICLE CONSTELLATION BACKGROUND
// =====================================================
const initParticles = () => {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });

  const isMobile      = window.innerWidth < 768;
  const COUNT         = LOW_END ? 20 : (isMobile ? 40 : 100);
  const CONN_DIST     = LOW_END ? 90  : (isMobile ? 130 : 180);
  const CONN_DIST_SQ  = CONN_DIST * CONN_DIST;
  const SPEED         = LOW_END ? 0.4 : (isMobile ? 0.7 : 1.0);
  const FRAME_MS      = LOW_END ? 1000 / 24 : 1000 / 60;

  let particles = [], rafId = null, lastFrame = 0, hidden = false;

  const resize = debounce(() => {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }, 200);

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x  = Math.random() * canvas.width;
      this.y  = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * SPEED;
      this.vy = (Math.random() - 0.5) * SPEED;
      this.r  = Math.random() * 2.5 + 1.0;
    }
    update() {
      this.x += this.vx; this.y += this.vy;
      if (this.x < 0 || this.x > canvas.width)  this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height)  this.vy *= -1;
    }
  }

  const init = () => {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    particles = Array.from({ length: COUNT }, () => new Particle());
  };

  const animate = now => {
    if (hidden) return;
    rafId = requestAnimationFrame(animate);
    if (now - lastFrame < FRAME_MS) return;
    lastFrame = now;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // connections
    ctx.lineWidth = 0.9;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dSq = dx * dx + dy * dy;
        if (dSq < CONN_DIST_SQ) {
          const a = (1 - Math.sqrt(dSq) / CONN_DIST) * 0.42;
          ctx.strokeStyle = `rgba(74,222,128,${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }

    // dots
    ctx.fillStyle = 'rgba(74,222,128,0.95)';
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      ctx.beginPath();
      ctx.arc(particles[i].x, particles[i].y, particles[i].r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // pause when tab is hidden — saves CPU/battery
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!hidden) { lastFrame = 0; rafId = requestAnimationFrame(animate); }
    else if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  });

  window.addEventListener('resize', resize);
  init();
  rafId = requestAnimationFrame(animate);
};

// =====================================================
// 3. SCROLL SPY — IntersectionObserver (no scroll event overhead)
// =====================================================
const initScrollSpy = () => {
  const navLinks = document.querySelectorAll('nav a[href^="#"]');

  const setActive = id => {
    navLinks.forEach(link => {
      const active = link.getAttribute('href') === `#${id}`;
      link.style.opacity           = active ? '1' : '';
      link.style.fontWeight        = active ? '700' : '';
      link.style.textDecoration    = active ? 'underline' : '';
      link.style.textUnderlineOffset = active ? '4px' : '';
    });
  };

  const obs = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }),
    { threshold: 0.3, rootMargin: '-8% 0px -58% 0px' }
  );

  document.querySelectorAll('section[id]').forEach(s => obs.observe(s));
};

// =====================================================
// 4. MOBILE DRAWER
// =====================================================
const initMobileMenu = () => {
  const btn    = document.getElementById('menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  const close  = document.getElementById('mobile-close');

  const openMenu  = () => { drawer?.classList.add('open');    document.body.style.overflow = 'hidden'; };
  const closeMenu = () => { drawer?.classList.remove('open'); document.body.style.overflow = ''; };

  btn?.addEventListener('click', openMenu);
  close?.addEventListener('click', closeMenu);
  drawer?.querySelectorAll('a').forEach(l => l.addEventListener('click', closeMenu));
};

// =====================================================
// 5. MOUSE FX — skip on touch / reduced-motion
// =====================================================
const initMouseFX = () => {
  if (TOUCH || REDUCED) return;

  const orb = document.createElement('div');
  Object.assign(orb.style, {
    position: 'fixed', top: '0', left: '0',
    width: '28px', height: '28px', borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(74,222,128,0.55) 0%, rgba(74,222,128,0) 70%)',
    pointerEvents: 'none', zIndex: '9999',
    transform: 'translate3d(-50%,-50%,0)', opacity: '0',
    transition: 'opacity 0.3s', mixBlendMode: 'screen',
  });
  document.body.appendChild(orb);

  const ring = document.createElement('div');
  Object.assign(ring.style, {
    position: 'fixed', top: '0', left: '0',
    width: '44px', height: '44px', borderRadius: '50%',
    border: '1.5px solid rgba(74,222,128,0.35)',
    pointerEvents: 'none', zIndex: '9998',
    transform: 'translate3d(-50%,-50%,0)', opacity: '0',
    transition: 'opacity 0.3s',
  });
  document.body.appendChild(ring);

  // Lightweight trail canvas — flat fill (no per-dot gradient)
  const tc = document.createElement('canvas');
  Object.assign(tc.style, { position:'fixed', inset:'0', zIndex:'9997', pointerEvents:'none' });
  document.body.appendChild(tc);
  const tCtx = tc.getContext('2d');
  const resizeTC = debounce(() => { tc.width = innerWidth; tc.height = innerHeight; }, 200);
  resizeTC();
  window.addEventListener('resize', resizeTC);

  let mx = 0, my = 0, ox = 0, oy = 0, rx = 0, ry = 0;
  let moving = false, stopT = null, trail = [];
  const MAX_TRAIL = 35;

  class Dot {
    constructor(x, y) {
      this.x = x; this.y = y;
      this.vx = (Math.random() - 0.5) * 1;
      this.vy = (Math.random() - 0.5) - 0.4;
      this.r = Math.random() * 2.2 + 0.8;
      this.life = 1; this.decay = Math.random() * 0.04 + 0.025;
    }
    update() { this.x += this.vx; this.y += this.vy; this.vy += 0.03; this.life -= this.decay; this.r *= 0.97; }
    dead()   { return this.life <= 0 || this.r < 0.15; }
  }

  const loop = () => {
    ox += (mx - ox) * 0.2; oy += (my - oy) * 0.2;
    rx += (mx - rx) * 0.1; ry += (my - ry) * 0.1;
    orb.style.transform  = `translate3d(calc(${ox}px - 50%), calc(${oy}px - 50%), 0)`;
    ring.style.transform = `translate3d(calc(${rx}px - 50%), calc(${ry}px - 50%), 0)`;

    tCtx.clearRect(0, 0, tc.width, tc.height);
    if (moving && trail.length < MAX_TRAIL) {
      const n = Math.floor(Math.random() * 2) + 1;
      for (let i = 0; i < n; i++) trail.push(new Dot(mx, my));
    }
    trail = trail.filter(d => !d.dead());
    trail.forEach(d => {
      d.update();
      tCtx.beginPath();
      tCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      tCtx.fillStyle = `rgba(74,222,128,${(d.life * 0.65).toFixed(2)})`;
      tCtx.fill();
    });
    requestAnimationFrame(loop);
  };
  loop();

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    if (!moving) { moving = true; orb.style.opacity = '1'; ring.style.opacity = '1'; }
    clearTimeout(stopT);
    stopT = setTimeout(() => { moving = false; orb.style.opacity = '0'; ring.style.opacity = '0'; }, 600);
  }, { passive: true });

  document.addEventListener('click', e => {
    const r = document.createElement('div');
    Object.assign(r.style, {
      position:'fixed', left: e.clientX+'px', top: e.clientY+'px',
      width:'6px', height:'6px', borderRadius:'50%',
      border:'2px solid rgba(74,222,128,0.9)',
      transform:'translate(-50%,-50%) scale(1)',
      pointerEvents:'none', zIndex:'9999',
      animation:'ripple-out 0.55s ease-out forwards',
    });
    document.body.appendChild(r);
    r.addEventListener('animationend', () => r.remove(), { once: true });
  });
};

// =====================================================
// 6. SCROLL REVEAL
// =====================================================
const initScrollReveal = () => {
  const els = document.querySelectorAll('.reveal');
  if (REDUCED) { els.forEach(el => el.classList.add('visible')); return; }

  const obs = new IntersectionObserver(
    entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } }),
    { threshold: 0.08, rootMargin: '0px 0px -25px 0px' }
  );
  els.forEach(el => obs.observe(el));
};

// Ripple keyframe
const s = document.createElement('style');
s.textContent = `@keyframes ripple-out{0%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-50%) scale(9);opacity:0}}`;
document.head.appendChild(s);

// =====================================================
// INIT
// =====================================================
document.addEventListener('DOMContentLoaded', () => {
  // Hide the loading overlay
  const loader = document.getElementById('page-loader');
  if (loader) {
    loader.classList.add('fade-out');
    setTimeout(() => loader.remove(), 450);
  }

  initInstantNav();
  initParticles();
  initScrollSpy();
  initMobileMenu();
  initMouseFX();
  initScrollReveal();
});
