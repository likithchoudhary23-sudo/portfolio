// ===== Footer year =====
document.getElementById('year').textContent = new Date().getFullYear();

// ===== Mobile nav toggle =====
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
});

navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
    });
});

// ===== Scroll reveal =====
const revealEls = document.querySelectorAll('.reveal');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (reduceMotion) {
    revealEls.forEach(el => el.classList.add('is-visible'));
} else if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    revealEls.forEach(el => revealObserver.observe(el));
} else {
    revealEls.forEach(el => el.classList.add('is-visible'));
}

// ===== Active nav link on scroll =====
const sections = document.querySelectorAll('main section[id]');
const navAnchors = document.querySelectorAll('.nav-links a[data-nav]');

function setActiveLink() {
    let currentId = '';
    const scrollPos = window.scrollY + window.innerHeight * 0.35;

    sections.forEach(section => {
        if (scrollPos >= section.offsetTop) {
            currentId = section.id;
        }
    });

    navAnchors.forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === '#' + currentId);
    });
}

window.addEventListener('scroll', setActiveLink, { passive: true });
setActiveLink();

// ===== Preloader: counts up, then lifts like a curtain =====
(function preloader() {
    const root = document.documentElement, pl = document.getElementById('preloader');
    const done = () => {
        root.classList.add('ready');
        if (pl) { pl.classList.add('hide'); setTimeout(() => pl.remove(), 1400); }
    };
    if (!pl || reduceMotion) { if (pl) pl.remove(); root.classList.add('ready'); return; }
    const num = document.getElementById('plNum'), bar = document.getElementById('plBar');
    let loaded = document.readyState === 'complete';
    window.addEventListener('load', () => { loaded = true; });
    const t0 = performance.now(), MIN = 1600, MAX = 4500;
    (function tick(now) {
        const p = Math.min(1, (now - t0) / MIN), e = 1 - Math.pow(1 - p, 3);
        num.textContent = Math.round(e * 100); bar.style.transform = 'scaleX(' + e + ')';
        if (p < 1 || (!loaded && now - t0 < MAX)) return requestAnimationFrame(tick);
        setTimeout(done, 220);
    })(t0);
})();

// ===== Name: split into letters for the masked reveal and hover lift =====
(function splitName() {
    const h1 = document.querySelector('.hero h1');
    if (!h1) return;
    h1.querySelectorAll('.ln').forEach((ln, li) => {
        const txt = ln.textContent; ln.textContent = '';
        Array.from(txt).forEach((c, i) => {
            const s = document.createElement('span');
            s.className = 'ch'; s.textContent = c; s.style.setProperty('--d', (0.1 + li * 0.35 + i * 0.05).toFixed(2) + 's');
            ln.appendChild(s);
        });
    });
})();

// ===== Tagline decodes itself when the page opens =====
(function decodeTagline() {
    const el = document.querySelector('.hero .tagline');
    if (!el || reduceMotion) return;
    const finalText = el.textContent, pool = '01<>/\\{}[]#$%&*+=-';
    const run = () => {
        const t0 = performance.now(), DUR = 1500;
        (function step(now) {
            const p = Math.min(1, (now - t0) / DUR), keep = Math.floor(p * finalText.length);
            el.textContent = finalText.split('').map((ch, i) => (i < keep || ch === ' ' || ch === '·') ? ch : pool[(Math.random() * pool.length) | 0]).join('');
            if (p < 1) requestAnimationFrame(step); else el.textContent = finalText;
        })(t0);
    };
    const wait = () => (document.documentElement.classList.contains('ready') ? setTimeout(run, 1100) : setTimeout(wait, 80));
    wait();
})();

// ===== Homepage hero: black & white lunar field =====
// A real crescent moon with its unlit limb completed, an instrument-like halo of
// ticks and orbit rings, and drifting stars that join into a neural constellation
// around the cursor, which also acts as a soft light.
(function heroMoon() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const hero = canvas.closest('.hero');
    const ctx = canvas.getContext('2d');
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const TAU = Math.PI * 2;
    const IMG = { w: 1033, h: 1600, cx: 89.4, cy: 797.1, r: 702.9 }; // moon-bw.webp: full-circle fit of the limb
    const h1 = hero.querySelector('h1');
    const mags = Array.from(hero.querySelectorAll('.btn')).map(el => ({ el, x: 0, y: 0 }));
    const chars = Array.from(hero.querySelectorAll('h1 .ch')).map(el => ({ el, x: 0, y: 0, o: 0 }));
    const isReady = () => document.documentElement.classList.contains('ready');
    function measureChars() { chars.forEach(c => { const r = c.el.getBoundingClientRect(); c.x = r.left + r.width / 2; c.y = r.top + window.scrollY + r.height / 2 - c.o; }); }
    const m = { x: 0, y: 0, tx: 0, ty: 0, px: 0, py: 0, cx: -1e4, cy: -1e4, last: 0 };
    const moon = new Image();
    let ready = false, W = 0, H = 0, cx = 0, cy = 0, R = 0, small = false, stars = [], builtSmall = null;
    let mc = null, sb = 1, dprC = 1;
    let lastP = '', moonEl = document.querySelector('.moon');
    function setP(v) { const s = v.toFixed(3); if (s === lastP) return; lastP = s; hero.style.setProperty('--p', s); if (moonEl) moonEl.style.setProperty('--p', s); }
    let running = false, visible = true, prev = 0, t0 = 0, sx = [], sy = [], sp = 0, sTarget = 0;

    // pre-scale the moon once per resize so every frame blits a ready-sized bitmap
    function cacheMoon() {
        if (!ready || !W) return;
        sb = R / IMG.r;
        mc = document.createElement('canvas');
        mc.width = Math.round(IMG.w * sb * dprC); mc.height = Math.round(IMG.h * sb * dprC);
        const c = mc.getContext('2d'); c.imageSmoothingQuality = 'high';
        c.drawImage(moon, 0, 0, mc.width, mc.height);
    }
    moon.onload = () => { ready = true; cacheMoon(); if (!running) draw(0, 0, 1); };
    moon.src = 'moon-bw.webp';

    function build() {
        stars = Array.from({ length: small ? 26 : 52 }, () => ({ fx: Math.random(), fy: Math.random(), z: .25 + Math.random() * .75, vx: (Math.random() - .5) * 1e-4, vy: (Math.random() - .5) * 1e-4, tw: Math.random() * TAU }));
        builtSmall = small;
    }
    const home = () => ({ x: cx + R * .55, y: cy });

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = canvas.offsetWidth; H = canvas.offsetHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        small = W < 760;
        R = small ? W * .46 : Math.min(H * .5, W * .3);
        cx = small ? W * .5 : Math.min(W * .62, W * .97 - R); cy = small ? H * .34 : H * .5;
        dprC = dpr; cacheMoon();
        if (builtSmall !== small) build();
        if (!m.last) { const h = home(); m.x = m.tx = h.x; m.y = m.ty = h.y; }
        if (!running) draw(0, 0, 1);
    }

    function draw(t, dt, intro) {
        ctx.clearRect(0, 0, W, H);
        const rise = (1 - intro) * 22;
        const mx = cx - m.px * 14, my = cy - m.py * 10 + rise;        // moon layer
        const rx = cx - m.px * 7, ry = cy - m.py * 5 + rise * .6;     // rings layer (slower)

        // soft atmosphere behind the lit limb
        ctx.globalCompositeOperation = 'lighter';
        const ag = ctx.createRadialGradient(mx + R * .5, my, R * .35, mx + R * .5, my, R * 1.3);
        ag.addColorStop(0, 'rgba(255,255,255,' + (.07 * intro) + ')'); ag.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = ag; ctx.fillRect(mx - R * .9, my - R * 1.3, R * 2.8, R * 2.6);
        ctx.globalCompositeOperation = 'source-over';

        if (ready && mc) {
            const s = sb * (.92 + .08 * intro);
            ctx.globalAlpha = .95 * intro;
            ctx.drawImage(mc, mx - IMG.cx * s, my - IMG.cy * s, IMG.w * s, IMG.h * s);
            ctx.globalAlpha = 1;
        }

        // unlit limb, completing the circle
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255,255,255,' + (.14 * intro) + ')';
        ctx.beginPath(); ctx.arc(mx, my, R * 1.003, 0, TAU); ctx.stroke();

        // one hairline orbit with a single body and a fading trail
        ctx.strokeStyle = 'rgba(255,255,255,' + (.09 * intro) + ')';
        ctx.beginPath(); ctx.arc(rx, ry, R * 1.22, 0, TAU); ctx.stroke();
        const oa = t * .08 + 1.1, orad = R * 1.22;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 14; i++) {
            ctx.beginPath(); ctx.arc(rx, ry, orad, oa - (i + 1) * .028, oa - i * .028);
            ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - i / 14) * .55 * intro) + ')'; ctx.stroke();
        }
        ctx.lineWidth = 1;
        const ox = rx + Math.cos(oa) * orad, oy = ry + Math.sin(oa) * orad;
        ctx.beginPath(); ctx.arc(ox, oy, 8, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,' + (.1 * intro) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(ox, oy, 2.2, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,' + intro + ')'; ctx.fill();

        // moonlight that follows the cursor
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 300);
        g.addColorStop(0, 'rgba(255,255,255,.11)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(m.x - 300, m.y - 300, 600, 600);
        ctx.globalCompositeOperation = 'source-over';

        // stars; those near the cursor join into a neural constellation
        stars.forEach((s, i) => {
            s.fx = (s.fx + s.vx * dt * 60 + 1) % 1; s.fy = (s.fy + s.vy * dt * 60 + 1) % 1;
            sx[i] = s.fx * W - m.px * 30 * s.z; sy[i] = s.fy * H - m.py * 20 * s.z;
        });
        for (let i = 0; i < stars.length; i++) {
            for (let j = i + 1; j < stars.length; j++) {
                const dx = sx[i] - sx[j], dy = sy[i] - sy[j], d = Math.hypot(dx, dy);
                if (d > 140) continue;
                const dc = Math.hypot((sx[i] + sx[j]) / 2 - m.x, (sy[i] + sy[j]) / 2 - m.y);
                if (dc > 240) continue;
                ctx.beginPath(); ctx.moveTo(sx[i], sy[i]); ctx.lineTo(sx[j], sy[j]);
                ctx.strokeStyle = 'rgba(255,255,255,' + ((1 - d / 140) * (1 - dc / 240) * .5 * intro) + ')'; ctx.stroke();
            }
        }
        stars.forEach((s, i) => {
            const near = Math.max(0, 1 - Math.hypot(sx[i] - m.x, sy[i] - m.y) / 200), tw = .6 + .4 * Math.sin(t * .8 + s.tw);
            ctx.beginPath(); ctx.arc(sx[i], sy[i], (.5 + s.z * .9) * (1 + near * 1.2), 0, TAU);
            ctx.fillStyle = 'rgba(255,255,255,' + ((.25 + .5 * s.z) * tw * (1 + near) * intro) + ')'; ctx.fill();
        });
    }

    function frame(now) {
        if (!running) return;
        requestAnimationFrame(frame);
        if (!isReady()) t0 = now;
        const dt = Math.min(.05, (now - prev) / 1000), t = (now - t0) / 1000; prev = now;
        const e = Math.min(1, t / 3.4), intro = 1 - Math.pow(1 - e, 4);
        const k = r => 1 - Math.pow(1 - r, dt * 60); // frame-rate independent easing
        if (coarse && now - m.last > 2500) { m.tx = cx + Math.cos(t * .35) * R * 1.1; m.ty = cy + Math.sin(t * .5) * R * .8; }
        m.x += (m.tx - m.x) * k(.07); m.y += (m.ty - m.y) * k(.07);
        m.px += ((m.tx / W - .5) * 2 - m.px) * k(.04); m.py += ((m.ty / H - .5) * 2 - m.py) * k(.04);
        sp += (sTarget - sp) * k(.09);
        setP(sp);
        draw(t, dt, intro);
        if (h1) h1.style.translate = (-m.px * 8).toFixed(2) + 'px ' + (-m.py * 5).toFixed(2) + 'px';
        if (!coarse && t > 2.6) chars.forEach(c => {
            const f = Math.max(0, 1 - Math.hypot(m.cx - c.x, m.cy - (c.y - window.scrollY)) / 170);
            c.o += (-f * 16 - c.o) * k(.12); c.el.style.translate = '0 ' + c.o.toFixed(2) + 'px';
        });
        if (!coarse) mags.forEach(b => {
            const r = b.el.getBoundingClientRect(), bx = r.left + r.width / 2 - b.x, by = r.top + r.height / 2 - b.y;
            const dx = m.cx - bx, dy = m.cy - by, f = Math.max(0, 1 - Math.hypot(dx, dy) / 120);
            b.x += (dx * f * .22 - b.x) * k(.1); b.y += (dy * f * .22 - b.y) * k(.1);
            b.el.style.translate = b.x.toFixed(2) + 'px ' + b.y.toFixed(2) + 'px';
        });
    }
    function start() { if (running || reduceMotion || !visible || document.hidden) return; running = true; prev = performance.now(); if (!t0) t0 = prev; requestAnimationFrame(frame); }
    function stop() { running = false; sp = sTarget; setP(sp); }

    window.addEventListener('mousemove', ev => {
        const r = hero.getBoundingClientRect();
        m.tx = ev.clientX - r.left; m.ty = ev.clientY - r.top; m.cx = ev.clientX; m.cy = ev.clientY; m.last = performance.now();
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { const h = home(); m.tx = h.x; m.ty = h.y; m.cx = m.cy = -1e4; });
    ['touchstart', 'touchmove'].forEach(n => hero.addEventListener(n, ev => {
        const t = ev.touches[0], r = hero.getBoundingClientRect();
        m.tx = t.clientX - r.left; m.ty = t.clientY - r.top; m.last = performance.now();
    }, { passive: true }));
    window.addEventListener('scroll', () => {
        sTarget = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight * .85)));
        if (!running) { sp = sTarget; setP(sp); }
    }, { passive: true });
    window.addEventListener('resize', () => { resize(); measureChars(); });
    setTimeout(measureChars, 4200);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
    resize(); start();
})();

// ===== Interests: constellation network animation =====
(function constellation() {
    const canvas = document.getElementById('constellation-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let cOn = true;
    let width, height, nodes;

    function resize() {
        width = canvas.width = canvas.offsetWidth;
        height = canvas.height = canvas.offsetHeight;
    }

    function createNodes() {
        const count = Math.min(45, Math.floor((width * height) / 14000));
        nodes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.2
        }));
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        nodes.forEach(n => {
            n.x += n.vx;
            n.y += n.vy;
            if (n.x < 0 || n.x > width) n.vx *= -1;
            if (n.y < 0 || n.y > height) n.vy *= -1;
        });

        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[i].x - nodes[j].x;
                const dy = nodes[i].y - nodes[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const maxDist = 140;

                if (dist < maxDist) {
                    ctx.beginPath();
                    ctx.moveTo(nodes[i].x, nodes[i].y);
                    ctx.lineTo(nodes[j].x, nodes[j].y);
                    ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 * (1 - dist / maxDist)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }
        }

        nodes.forEach(n => {
            ctx.beginPath();
            ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(200, 225, 255, 0.7)';
            ctx.fill();
        });

        if (!reduceMotion && cOn) requestAnimationFrame(draw);
    }

    window.addEventListener('resize', () => {
        resize();
        createNodes();
    });

    resize();
    createNodes();
    draw();
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !cOn) { cOn = true; requestAnimationFrame(draw); } cOn = on; }).observe(canvas);
    }
})();


// ===== Skill definitions popup =====
(function skillPopup() {
    const defs = {
        'Python': 'A high-level, general-purpose programming language known for its clear, readable syntax. Widely used for automation, data science, AI and backend development.',
        'HTML': 'HyperText Markup Language: the standard language that gives a web page its structure, such as headings, paragraphs, links, images and forms.',
        'CSS': 'Cascading Style Sheets: the language that controls how HTML looks, including colours, fonts, layout, animation and responsive design.',
        'JavaScript': 'The programming language of the web. It runs in the browser to make pages interactive, and can also run on servers with Node.js.',
        'Artificial Intelligence': 'Building computer systems that perform tasks normally needing human intelligence, like understanding language, recognising images and making decisions. Machine learning is a major approach.',
        'Web Development': 'Designing, building and maintaining websites and web apps, from the front end people see to the back end that handles servers and data.',
        'Physics': 'The science of matter, energy, forces and motion, explaining everything from atoms to galaxies.',
        'Astrophysics': 'The branch of astronomy that uses physics to understand stars, galaxies, black holes and how the universe evolves.',
        'Cosmology': 'The study of the origin, structure, evolution and eventual fate of the universe as a whole.'
    };
    const modal = document.getElementById('skillModal');
    const title = document.getElementById('skillTitle');
    const text = document.getElementById('skillText');
    const closeBtn = document.getElementById('skillClose');
    if (!modal) return;
    let opener = null;

    function open(btn) {
        opener = btn;
        const name = btn.dataset.skill;
        title.textContent = name;
        text.textContent = defs[name] || '';
        modal.hidden = false;
        closeBtn.focus();
    }
    function close() {
        modal.hidden = true;
        if (opener) opener.focus();
    }

    document.querySelectorAll('.skill[data-skill]').forEach(b => b.addEventListener('click', () => open(b)));
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
})();

// ===== Secret photo flip: four images, each with its own gesture =====
//  0 skull    --(PC: up, up | touch: 3 taps)-->                                 1 globe
//  1 globe    --(PC: 3 clicks, down, down | touch: 5 taps, wait 3s, tap)-->     2 portrait
//  2 portrait --(PC: 2 clicks, up | touch: 2 taps, swipe up)-->                 3 original photo
//  2 or 3     --(PC: up, up | touch: 3 taps)-->                                 0 skull
(function photoFlip() {
    const inner = document.getElementById('photoFlip');
    if (!inner) return;
    const faces = { front: inner.querySelector('.front'), back: inner.querySelector('.back') };
    const IMGS = [
        { src: 'flip-photo.jpg', alt: 'Illustrated skull holding a red rose' },
        { src: 'flip-earth.jpg', alt: 'Globe made of letters and symbols' },
        { src: 'flip-portrait.jpg', alt: 'Illustrated profile portrait in red digital rain' },
        { src: 'profile.jpg', alt: 'Portrait of Likith Choudhary' }
    ];
    IMGS.forEach(i => { new Image().src = i.src; });
    let state = 0;

    function goTo(n) {
        const flipped = inner.classList.contains('flipped');
        const img = faces[flipped ? 'front' : 'back'].querySelector('img');   // the face that is turned away right now
        img.src = IMGS[n].src; img.alt = IMGS[n].alt;
        const on = inner.classList.toggle('flipped');
        faces.front.setAttribute('aria-hidden', String(on));
        faces.back.setAttribute('aria-hidden', String(!on));
        state = n;
    }
    const TAP3 = { 0: 1, 2: 0, 3: 0 };       // where 3 quick taps lead
    const touchMode = window.matchMedia('(pointer: coarse)').matches;
    const photo = document.querySelector('.about-photo');

    // ---- PC: mouse strokes and clicks on the photo go into one short history ----
    const THRESH = 70, PAUSE = 110, WINDOW = 3000;
    let ax = null, ay = null, lastMove = 0, lastDir = null, hist = [], timer;
    const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy < 0 ? 'up' : 'down'));
    // an "up" between two "downs" (or the reverse) is just the hand returning, so it is dropped
    const normalise = h => h.filter((d, i) => !((d === 'down' && h[i - 1] === 'up' && h[i + 1] === 'up') || (d === 'up' && h[i - 1] === 'down' && h[i + 1] === 'down')));
    const tail = (h, pat) => h.length >= pat.length && pat.every((d, i) => h[h.length - pat.length + i] === d);

    function register(tok) {
        hist.push(tok); if (hist.length > 10) hist.shift();
        clearTimeout(timer); timer = setTimeout(() => { hist = []; }, WINDOW);
        const n = normalise(hist);
        let to = -1;
        if (state === 0 && tail(n, ['up', 'up'])) to = 1;
        else if (state === 1 && tail(n, ['click', 'click', 'click', 'down', 'down'])) to = 2;
        else if (state === 2 && tail(n, ['click', 'click', 'up'])) to = 3;
        else if ((state === 2 || state === 3) && tail(n, ['up', 'up'])) to = 0;
        if (to >= 0) { hist = []; goTo(to); }
    }
    if (!touchMode) {
        window.addEventListener('mousemove', e => {
            const now = performance.now();
            if (ax === null || now - lastMove > PAUSE) { ax = e.clientX; ay = e.clientY; lastDir = null; }
            lastMove = now;
            const dx = e.clientX - ax, dy = e.clientY - ay;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < THRESH) return;
            const d = dirOf(dx, dy);
            if (d !== lastDir) { lastDir = d; register(d); }
            ax = e.clientX; ay = e.clientY;
        }, { passive: true });
        if (photo) photo.addEventListener('click', () => register('click'));
    }

    // ---- touch: taps (and one swipe) on the photo ----
    if (touchMode && photo) {
        let taps = 0, lastTap = 0, armed = false, tx0 = 0, ty0 = 0;
        photo.addEventListener('click', () => {
            const now = performance.now(), gap = now - lastTap;
            if (state === 1) {
                // 5 quick taps, then wait at least 3 seconds, then one more tap
                if (armed) {
                    armed = false; taps = 0;
                    if (gap >= 3000 && gap <= 15000) { lastTap = now; goTo(2); return; }
                }
                taps = gap <= 1200 ? taps + 1 : 1; lastTap = now;
                if (taps >= 5) { armed = true; taps = 0; }
            } else {
                taps = gap <= 1200 ? taps + 1 : 1; lastTap = now;
                if (taps >= 3) { taps = 0; goTo(TAP3[state]); }
            }
        });
        // portrait to original photo: 2 quick taps, then swipe up on the photo
        photo.addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
        photo.addEventListener('touchend', e => {
            const t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0;
            if (state === 2 && taps === 2 && performance.now() - lastTap <= 3000 && dy <= -50 && Math.abs(dy) > Math.abs(dx)) { taps = 0; goTo(3); }
        }, { passive: true });
    }
})();


// ===== Staggered entrance for grouped items =====
document.querySelectorAll('.grid, .skills, .interest-labels').forEach(group => {
    Array.from(group.children).forEach((el, i) => el.style.setProperty('--i', i));
});


// ===== Page polish: progress bar, nav tuck-away, cursor, inertial scroll =====
(function polish() {
    const root = document.documentElement, nav = document.querySelector('nav'), prog = document.getElementById('scrollProgress');
    let lastY = window.scrollY;
    const onScroll = () => {
        const y = window.scrollY, max = Math.max(1, root.scrollHeight - innerHeight);
        if (prog) prog.style.setProperty('--sp', (y / max).toFixed(4));
        const dy = y - lastY;
        if (nav && !reduceMotion) {
            const open = document.getElementById('navLinks').classList.contains('open');
            if (y > 160 && dy > 6 && !open) nav.style.setProperty('--ny', '-150%');
            else if (dy < -6 || y < 160) nav.style.setProperty('--ny', '0%');
        }
        lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine || reduceMotion) return;

    // inertial wheel scrolling
    root.style.scrollBehavior = 'auto';
    let target = window.scrollY, pos = window.scrollY, anim = false;
    const maxY = () => root.scrollHeight - innerHeight;
    const frame = () => {
        pos += (target - pos) * .105;
        if (Math.abs(target - pos) < .4) { pos = target; anim = false; }
        window.scrollTo(0, pos);
        if (anim) requestAnimationFrame(frame);
    };
    const go = y => { target = Math.max(0, Math.min(maxY(), y)); if (!anim) { anim = true; pos = window.scrollY; requestAnimationFrame(frame); } };
    window.addEventListener('wheel', e => {
        const modal = document.getElementById('skillModal');
        if (e.ctrlKey || (modal && !modal.hidden)) return;
        e.preventDefault();
        let d = e.deltaY; if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= innerHeight;
        go((anim ? target : window.scrollY) + d);
    }, { passive: false });
    window.addEventListener('scroll', () => { if (!anim) { target = pos = window.scrollY; } }, { passive: true });
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        if (id === '#') { e.preventDefault(); return go(0); }
        const el = document.querySelector(id);
        if (el) { e.preventDefault(); go(el.getBoundingClientRect().top + window.scrollY); }
    }));
})();

// ===== Glitch cursor: sharp pointer, RGB split, trailing distortion, morse readout =====
(function glitchCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || reduceMotion) return;
    const root = document.documentElement;
    const PATH = 'M0 0 L0 15 L4 11.4 L6.8 17.5 L9 16.6 L6.3 10.6 L11.2 10.6 Z';
    const arrow = c => '<svg class="' + c + '" width="12" height="18" viewBox="0 0 12 18" fill="currentColor"><path d="' + PATH + '"/></svg>';
    const MORSE = { L: '.-..', C: '-.-.' };
    let k = 0;
    const morse = 'LC'.split('').map(ch => '<span class="ml">' + MORSE[ch].split('').map(s => '<i class="' + (s === '.' ? 'd' : 'l') + '" style="--k:' + (k++) + '"></i>').join('') + '</span>').join('');
    const wrap = document.createElement('div'); wrap.className = 'gc'; wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<div class="gc-ringpos"><div class="gc-ring"></div></div><div class="gc-ms">' + morse + '</div><div class="gc-pt">' + arrow('c1') + arrow('c2') + arrow('c3') + arrow('c0') + '</div>';
    const cv = document.createElement('canvas'); cv.id = 'gcTrail';
    document.body.append(cv, wrap);
    root.classList.add('has-cursor');
    const pt = wrap.querySelector('.gc-pt'), ms = wrap.querySelector('.gc-ms'), rp = wrap.querySelector('.gc-ringpos'), ring = wrap.querySelector('.gc-ring');
    const ctx = cv.getContext('2d');
    let W = 0, H = 0;
    const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
    size(); window.addEventListener('resize', size);

    const N = 12, pts = Array.from({ length: N }, () => ({ x: -100, y: -100 }));
    const CLICKABLE = 'a[href], button, .skill, input, textarea, select, summary, [role="button"], label';
    const COLORS = ['0,229,255', '47,107,255', '155,92,255'];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const frags = [];
    let mx = -100, my = -100, msx = -100, msy = -100, rx = -100, ry = -100, lx = -100, ly = -100, vel = 0;
    let hoverEl = null, first = true, looping = false, prev = 0, lastAct = 0, lastCheck = 0, active = false;

    const spawn = n => { for (let i = 0; i < n; i++) frags.push({ x: mx + rnd(-6, 8), y: my + rnd(-6, 12), vx: rnd(-40, 40), vy: rnd(-14, 14), w: rnd(2, 7), h: rnd(1, 2), life: 0, max: rnd(.2, .45), c: COLORS[(Math.random() * 3) | 0] }); };
    const wake = () => { lastAct = performance.now(); if (!looping) { looping = true; prev = lastAct; requestAnimationFrame(tick); } };
    const flash = (el, ms2) => { el.classList.add('glitch'); setTimeout(() => el.classList.remove('glitch'), ms2 || 190); };
    function setHover(el) {
        if (el === hoverEl) return;
        hoverEl = el; wrap.classList.toggle('hover', !!el);
        if (el) flash(ring, 180);
    }

    function tick(now) {
        const dt = Math.min(.05, (now - prev) / 1000) || .016; prev = now;
        const e = r => 1 - Math.pow(1 - r, dt * 60);
        vel += (Math.hypot(mx - lx, my - ly) / dt - vel) * e(.2); lx = mx; ly = my;

        pts[0].x += (mx - pts[0].x) * e(.5); pts[0].y += (my - pts[0].y) * e(.5);
        for (let i = 1; i < N; i++) { pts[i].x += (pts[i - 1].x - pts[i].x) * e(.4); pts[i].y += (pts[i - 1].y - pts[i].y) * e(.4); }
        msx += (mx - msx) * e(.3); msy += (my - msy) * e(.3);
        ms.style.transform = 'translate3d(' + msx.toFixed(1) + 'px,' + msy.toFixed(1) + 'px,0)';

        let tx = mx, ty = my;
        if (hoverEl) { const r = hoverEl.getBoundingClientRect(); tx = mx + (r.left + r.width / 2 - mx) * .3; ty = my + (r.top + r.height / 2 - my) * .3; }
        rx += (tx - rx) * e(.2); ry += (ty - ry) * e(.2);
        rp.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
        pt.style.setProperty('--ab', (0.9 + Math.min(2.6, vel / 700)).toFixed(2) + 'px');

        if (now - lastCheck > 120 && mx > -50) { lastCheck = now; const el = document.elementFromPoint(mx, my); setHover(el && el.closest ? el.closest(CLICKABLE) : null); }
        if (vel > 350 && Math.random() < .05) spawn(1);

        // trail: cyan / violet split with a core line, and the odd sliced segment
        ctx.clearRect(0, 0, W, H);
        const slice = Math.random() < .05 ? (Math.random() * (N - 2)) | 0 : -1, jit = rnd(-3, 3);
        [['0,229,255', -.9, .38], ['155,92,255', .9, .38], ['120,150,255', 0, .5]].forEach(p => {
            for (let i = 0; i < N - 1; i++) {
                const f = 1 - i / (N - 1), o = p[1] + (i === slice ? jit : 0);
                ctx.beginPath(); ctx.moveTo(pts[i].x + o, pts[i].y); ctx.lineTo(pts[i + 1].x + o, pts[i + 1].y);
                ctx.strokeStyle = 'rgba(' + p[0] + ',' + (p[2] * f) + ')'; ctx.lineWidth = .4 + 1.5 * f; ctx.stroke();
            }
        });
        for (let i = frags.length - 1; i >= 0; i--) {
            const f = frags[i]; f.life += dt;
            if (f.life > f.max) { frags.splice(i, 1); continue; }
            f.x += f.vx * dt; f.y += f.vy * dt;
            ctx.fillStyle = 'rgba(' + f.c + ',' + (1 - f.life / f.max) * .85 + ')'; ctx.fillRect(f.x, f.y, f.w, f.h);
        }

        const gap = Math.abs(pts[N - 1].x - mx) + Math.abs(pts[N - 1].y - my) + Math.abs(rx - tx) + Math.abs(ry - ty) + Math.abs(msx - mx) + Math.abs(msy - my);
        if (now - lastAct < 700 || frags.length || gap > .8) requestAnimationFrame(tick);
        else { looping = false; ctx.clearRect(0, 0, W, H); }
    }

    window.addEventListener('mousemove', ev => {
        mx = ev.clientX; my = ev.clientY; active = true;
        pt.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
        if (first) { first = false; pts.forEach(p => { p.x = mx; p.y = my; }); msx = rx = lx = mx; msy = ry = ly = my; }
        wrap.classList.add('on');
        setHover(ev.target.closest ? ev.target.closest(CLICKABLE) : null);
        wake();
    }, { passive: true });
    window.addEventListener('scroll', () => { if (!first) wake(); }, { passive: true });
    window.addEventListener('mousedown', () => { wrap.classList.add('down'); spawn(4); flash(pt, 160); wake(); });
    window.addEventListener('mouseup', () => wrap.classList.remove('down'));
    document.addEventListener('mouseleave', () => { wrap.classList.remove('on'); active = false; });
    window.addEventListener('touchstart', () => { root.classList.remove('has-cursor'); wrap.remove(); cv.remove(); }, { once: true, passive: true });

    // the odd tiny glitch, every few seconds
    (function idle() {
        if (active) { flash(pt, 170); if (hoverEl) flash(ring, 190); spawn(2); wake(); }
        setTimeout(idle, 3200 + Math.random() * 4200);
    })();
})();

// ===== About: a comet leaves the moon and leaves a half star on the photo, then the quote appears =====
(function aboutComet() {
    const sec = document.getElementById('about'), star = document.getElementById('photoStar');
    const photo = document.querySelector('.about-photo'), q = document.getElementById('aboutQuote');
    if (!sec || !star || !photo || !q) return;
    const words = q.textContent.trim().split(/\s+/);
    q.setAttribute('aria-label', words.join(' ')); q.textContent = '';
    words.forEach((w, i) => {
        const s = document.createElement('span'); s.className = 'w'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i); s.textContent = w;
        q.appendChild(s); if (i < words.length - 1) q.appendChild(document.createTextNode(' '));
    });
    const reveal = () => { star.classList.add('on'); q.classList.add('show'); };
    if (reduceMotion || !('IntersectionObserver' in window) || !Element.prototype.animate) { reveal(); return; }

    let fired = false;
    function launch() {
        if (fired) return; fired = true;
        const moon = document.querySelector('.moon'), mr = moon.getBoundingClientRect(), pr = photo.getBoundingClientRect();
        const sx = Math.min(innerWidth - 30, mr.left + mr.width * .42), sy = Math.max(100, mr.top + mr.height * .34);
        const ex = pr.right - 68, ey = pr.top - 56, ang = Math.atan2(ey - sy, ex - sx), L = 150;
        const tf = (x, y) => 'translate(' + (x - L) + 'px,' + (y - 1) + 'px) rotate(' + ang + 'rad)';
        const c = document.createElement('div'); c.className = 'comet'; document.body.appendChild(c);
        c.animate([
            { transform: tf(sx, sy), opacity: 0 },
            { transform: tf(sx + (ex - sx) * .12, sy + (ey - sy) * .12), opacity: 1, offset: .12 },
            { transform: tf(sx + (ex - sx) * .88, sy + (ey - sy) * .88), opacity: 1, offset: .88 },
            { transform: tf(ex, ey), opacity: 0 }
        ], { duration: 1500, easing: 'cubic-bezier(.45,.05,.75,.5)', fill: 'forwards' }).onfinish = () => { c.remove(); reveal(); };
    }
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); setTimeout(launch, 450); } }, { threshold: .45 }).observe(sec);
})();


// ===== Copy email =====
(function copyEmail() {
    const btn = document.getElementById('copyEmail');
    if (!btn) return;
    const text = btn.textContent;
    btn.addEventListener('click', async () => {
        const email = btn.dataset.email;
        try { await navigator.clipboard.writeText(email); }
        catch (e) {
            const t = document.createElement('textarea'); t.value = email; document.body.appendChild(t); t.select();
            try { document.execCommand('copy'); } catch (e2) {}
            t.remove();
        }
        btn.textContent = 'Copied \u2713';
        setTimeout(() => { btn.textContent = text; }, 1800);
    });
})();
