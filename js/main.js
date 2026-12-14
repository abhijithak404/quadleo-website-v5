/* Quadleo — interactions & scroll choreography */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let vh = window.innerHeight, vw = window.innerWidth;

  /* ---------------------------------------------------------
     Nav: scrolled state, mobile menu, active link
     --------------------------------------------------------- */
  const nav = $('.nav');
  const burger = $('.nav__burger');
  const menu = $('#mobile-menu');
  const setMenu = open => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });

  const navLinks = $$('.nav__pill a');
  const spy = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => spy.observe(s));

  /* ---------------------------------------------------------
     Small builders
     --------------------------------------------------------- */
  // client marquee: duplicate the set for a seamless loop
  const track = $('.marquee__track');
  $$('img', track).forEach(img => { const c = img.cloneNode(true); c.alt = ''; c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });

  // uptime bars
  const bars = $('.uptime__bars');
  if (bars) bars.innerHTML = Array.from({ length: 30 }, (_, i) => `<i style="--i:${i};height:${i === 16 ? 55 : 100}%;align-self:end"></i>`).join('');

  // footer wordmark: split into letters
  const giant = $('[data-giant]');
  if (giant) {
    giant.innerHTML = [...giant.textContent].map((c, i) => c === ' ' ? ' ' : `<span class="ch" style="transition-delay:${i * 28}ms">${c}</span>`).join('');
    /* each letter shows its own slice of one gradient spanning the word */
    const paintGiant = () => {
      const g = giant.getBoundingClientRect();
      giant.querySelectorAll('.ch').forEach(ch => {
        ch.style.backgroundSize = g.width + 'px 100%';
        ch.style.backgroundPosition = (g.left - ch.getBoundingClientRect().left) + 'px 0';
      });
    };
    paintGiant();
    window.addEventListener('resize', paintGiant);
    document.fonts && document.fonts.ready.then(paintGiant);
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { giant.classList.add('in'); o.disconnect(); } }), { threshold: .4 }).observe(giant);
  }

  /* ---------------------------------------------------------
     Services: rows fade up 16px as they enter; mockups start
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     Hero: flowing mesh gradient (WebGL). Drawn at reduced
     resolution, paused off-screen, one still frame for reduced motion.
     --------------------------------------------------------- */
  const mesh = $('[data-mesh]');
  if (mesh) {
    const gl = mesh.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (gl) {
      const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = `precision mediump float;
uniform vec2 r;uniform float t;uniform vec2 m;
vec3 hash3(vec2 p){vec3 q=vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9)));return fract(sin(q)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
 float a=hash3(i).x,b=hash3(i+vec2(1,0)).x,c=hash3(i+vec2(0,1)).x,d=hash3(i+vec2(1,1)).x;
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
 float s=t*.06;
 vec2 q=vec2(fbm(p*.55+vec2(0.,s)),fbm(p*.55+vec2(5.2,1.3)-s));
 vec2 w=vec2(fbm(p*.5+1.6*q+vec2(1.7,9.2)+s*.8),fbm(p*.5+1.6*q+vec2(8.3,2.8)-s*.6));
 float f=smoothstep(.15,.85,fbm(p*.45+1.8*w+m*.6));
 // cursor position in the same space as p
 vec2 c=m*vec2(r.x/r.y,1.);
 // a wide ribbon of light sweeping from the top centre down to the bottom right; it leans toward the cursor
 vec2 pm=p-c*.35;
 float d=pm.x+.62*pm.y-.2+.16*sin(pm.y*2.2+t*.13)+(w.x-.5)*.9;
 float rib=exp(-d*d*4.2);
 float core=exp(-pow(d+.06,2.)*22.);
 float rib2=exp(-pow(d+.95,2.)*3.);
 vec3 base=vec3(.03,.024,.1);
 vec3 navy=vec3(.10,.08,.30);
 vec3 violet=vec3(.45,.28,1.);
 vec3 lilac=vec3(.62,.52,1.);
 vec3 indigo=vec3(.26,.27,.80);
 vec3 pink=vec3(.94,.38,.67);
 vec3 col=mix(base,navy,f*.8);
 col=mix(col,violet,rib*(.72+.28*f));
 col=mix(col,lilac,core*.55*(.4+.6*f));
 col=mix(col,indigo,rib2*.35*q.y);
 col+=pink*.08*rib*smoothstep(.5,.85,q.x);
 // soft light that follows the cursor
 float g=exp(-dot(p-c,p-c)*5.);
 col+=mix(violet,pink,.35)*.22*g*(.6+.4*f);
 // a deep shadow pocket drifting through, as in the reference
 float sh=smoothstep(.7,.2,length(p-vec2(-.55+.12*sin(t*.07),-.05+.1*cos(t*.05)))+(f-.5)*.4);
 col*=1.-.6*sh;
 col*=1.-.3*pow(length(uv-.5)*1.3,2.);
 gl_FragColor=vec4(col,1.);
}`;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const uR = gl.getUniformLocation(prog, 'r'), uT = gl.getUniformLocation(prog, 't'), uM = gl.getUniformLocation(prog, 'm');
        const scale = .5;
        const size = () => {
          const w = Math.max(2, Math.round(mesh.clientWidth * scale)), h = Math.max(2, Math.round(mesh.clientHeight * scale));
          if (mesh.width !== w || mesh.height !== h) { mesh.width = w; mesh.height = h; gl.viewport(0, 0, w, h); }
          gl.uniform2f(uR, w, h);
        };
        let mx = 0, my = 0, tx = 0, ty = 0, visible = true, raf = 0;
        const t0 = performance.now() - 20000;
        const draw = now => {
          mx += (tx - mx) * .06; my += (ty - my) * .06;
          gl.uniform1f(uT, (now - t0) / 1000);
          gl.uniform2f(uM, mx, my);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const loop = now => { draw(now); raf = visible ? requestAnimationFrame(loop) : 0; };
        size(); draw(performance.now()); mesh.classList.add('is-on');
        addEventListener('resize', () => { size(); if (reduce) draw(performance.now()); });
        if (!reduce) {
          new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(mesh);
          addEventListener('mousemove', e => { tx = e.clientX / innerWidth - .5; ty = .5 - e.clientY / innerHeight; }, { passive: true });
        }
      }
    }
  }

  /* products: one panel open; hover (mouse), click or keyboard opens another */
  const prodsEl = $('[data-prods]');
  if (prodsEl) {
    const prods = $$('[data-prod]');
    const openProd = el => {
      if (el.classList.contains('is-open')) return;
      prods.forEach(p => { const on = p === el; p.classList.toggle('is-open', on); $('.prod__tab', p).setAttribute('aria-expanded', on); });
    };
    const sizeProds = () => {
      const w = prodsEl.clientWidth, n = prods.length, gap = 12;
      prodsEl.style.setProperty('--ow', ((w - gap * (n - 1)) * 5.4 / (5.4 + n - 1)).toFixed(0) + 'px');
    };
    sizeProds(); addEventListener('resize', sizeProds);
    const fine = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    let hoverT;
    prods.forEach(p => {
      $('.prod__tab', p).addEventListener('click', () => openProd(p));
      p.addEventListener('mouseenter', () => { if (!fine.matches) return; clearTimeout(hoverT); hoverT = setTimeout(() => openProd(p), 90); });
      p.addEventListener('mouseleave', () => clearTimeout(hoverT));
    });
  }
  const feats = $$('[data-feat]');
  const featIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); featIO.unobserve(e.target); }
  }), { threshold: .25, rootMargin: '0px 0px -8% 0px' });
  feats.forEach(f => featIO.observe(f));

  /* services: section pins and shows one service at a time as you scroll */
  const featsBox = $('[data-feats]');
  const pinMQ = matchMedia('(min-width: 901px) and (min-height: 700px)');
  if (featsBox) {
    featsBox.style.setProperty('--n', feats.length);
    const tabs = $$('.svc-tabs a', featsBox); // [QL-SVC-TABS]
    let cur = -1, tab = -1, raf = 0;
    const setTab = i => { // [QL-SVC-TABS]
      if (i === tab) return; tab = i;
      tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      const t = tabs[i], bar = t && t.parentElement;
      if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - (bar.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' });
    };
    const setActive = i => {
      if (i === cur) return; cur = i;
      feats.forEach((f, k) => {
        f.classList.toggle('is-active', k === i);
        f.classList.toggle('is-past', k < i);
        f.classList.toggle('in', k === i);
      });
    };
    const update = () => {
      raf = 0;
      if (!pinMQ.matches) {
        if (cur !== -1) { cur = -1; feats.forEach(f => { f.classList.add('in'); f.classList.remove('is-active', 'is-past'); }); }
        let i = 0; feats.forEach((f, k) => { if (f.getBoundingClientRect().top < innerHeight * .45) i = k; });
        setTab(i);
        return;
      }
      const r = featsBox.getBoundingClientRect();
      const span = r.height - innerHeight;
      const prog = Math.min(.9999, Math.max(0, -r.top / span));
      const i = Math.floor(prog * feats.length);
      setActive(i); setTab(i);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    update();

    /* jump to one service — used by the hero chips [QL-HERO-CHIPS] and the tabs [QL-SVC-TABS] */
    const goService = i => {
      const f = feats[i]; if (!f) return;
      const behavior = reduce ? 'auto' : 'smooth';
      if (pinMQ.matches) {
        const top = featsBox.getBoundingClientRect().top + scrollY;
        scrollTo({ top: top + (featsBox.offsetHeight - innerHeight) * (i + .5) / feats.length, behavior });
      } else {
        scrollTo({ top: f.getBoundingClientRect().top + scrollY - 140, behavior });
      }
    };
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-go-svc]'); if (!a) return;
      e.preventDefault(); goService(+a.dataset.goSvc);
    });
  }

  /* [QL-HERO-ROTATE] start — cycle the service word in the hero headline */
  const rotEl = $('[data-rot]');
  if (rotEl && !reduce) {
    const ws = $$('.rot__w', rotEl);
    let ri = 0;
    rotEl.style.width = ws[0].offsetWidth + 'px';
    const fitRot = () => { rotEl.style.width = ws[ri].offsetWidth + 'px'; };
    addEventListener('resize', fitRot);
    if (document.fonts) document.fonts.ready.then(fitRot);
    setInterval(() => {
      if (document.hidden) return;
      const prev = ws[ri]; ri = (ri + 1) % ws.length; const next = ws[ri];
      ws.forEach(w => w.classList.remove('is-out'));
      prev.classList.remove('is-on'); prev.classList.add('is-out');
      next.classList.add('is-on');
      rotEl.style.width = next.offsetWidth + 'px';
      setTimeout(() => prev.classList.remove('is-out'), 650);
    }, 2400);
  }
  /* [QL-HERO-ROTATE] end */

  /* [QL-NEED-PICKER] start — picker pre-fills the contact form */
  const need = $('[data-need]');
  if (need) {
    const whatOut = $('[data-need-what]', need), forOut = $('[data-need-for]', need);
    const sel = n => $(`input[name="${n}"]:checked`, need);
    const sync = () => { whatOut.textContent = sel('need_what').value; forOut.textContent = sel('need_for').value; };
    need.addEventListener('change', sync); sync();
    $('[data-need-go]', need).addEventListener('click', () => {
      const w = sel('need_what'), fr = sel('need_for');
      const radios = $$('#contact-form input[name="form_service"]');
      const r = radios[+w.dataset.svcI];
      if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
      const msg = $('#contact-form textarea[name="form_message"]');
      if (msg && !msg.value.trim()) { msg.value = `Hi! I need ${w.value} for my ${fr.value}. `; msg.dispatchEvent(new Event('input', { bubbles: true })); }
      setTimeout(() => { const f = $('#contact-form input[name="first_name"]'); if (f) f.focus({ preventScroll: true }); }, 900);
    });
  }
  /* [QL-NEED-PICKER] end */

  /* ---------------------------------------------------------
     FAQ: smooth open / close, one at a time
     --------------------------------------------------------- */
  const faqs = $$('.acc details');
  const animateBody = (d, open) => {
    const body = $('.acc__body', d);
    if (reduce) { d.open = open; return; }
    if (open) {
      d.open = true;
      body.animate([{ height: '0px', opacity: 0 }, { height: body.scrollHeight + 'px', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    } else {
      const a = body.animate([{ height: body.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
      a.onfinish = () => { d.open = false; };
    }
  };
  faqs.forEach(d => $('summary', d).addEventListener('click', e => {
    e.preventDefault();
    const willOpen = !d.open;
    if (willOpen) faqs.forEach(o => { if (o !== d && o.open) animateBody(o, false); });
    animateBody(d, willOpen);
  }));

  /* ---------------------------------------------------------
     Count-ups and number rows
     --------------------------------------------------------- */
  const countUp = el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1500;
    const tick = now => { const k = clamp((now - t0) / dur); el.textContent = Math.round(end * easeOut(k)); if (k < 1) requestAnimationFrame(tick); };
    el.textContent = '0'; requestAnimationFrame(tick);
  };
  const rowIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    rowIO.unobserve(e.target);
    e.target.classList.add('in');
    const c = $('[data-count]', e.target);
    if (c && !reduce) countUp(c);
  }), { threshold: .5 });
  $$('[data-row]').forEach(r => rowIO.observe(r));

  /* ---------------------------------------------------------
     Contact form
     --------------------------------------------------------- */
  const cap = $('.captcha');
  if (cap) cap.addEventListener('error', () => { cap.style.visibility = 'hidden'; });
  const form = $('#contact-form');
  if (form) {
    const status = $('.form__status', form);
    const fields = $$('input:not([type=hidden]):not([type=radio]), textarea', form);
    const msg = el => {
      if (el.validity.valueMissing) return 'Please fill this in.';
      if (el.type === 'email' && el.validity.typeMismatch) return 'Enter an email like name@company.com.';
      if (el.name === 'form_phone' && el.validity.patternMismatch) return 'Enter a 10-digit phone number.';
      return '';
    };
    const check = el => {
      const m = msg(el), f = el.closest('.field');
      f.classList.toggle('has-error', !!m);
      $('.err', f).textContent = m;
      el.setAttribute('aria-invalid', String(!!m));
      return !m;
    };
    fields.forEach(el => el.addEventListener('blur', () => { if (el.value) check(el); }));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!fields.map(check).every(Boolean)) { fields.find(f => f.getAttribute('aria-invalid') === 'true').focus(); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form) });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.textContent = 'Thanks — your message is with our team. We will get back to you soon.';
      } catch {
        status.textContent = 'We couldn’t send that just now. Please email info@quadleo.com or WhatsApp +91 70127 33393.';
      } finally {
        btn.disabled = false; btn.textContent = 'Send message';
        if (cap && cap.style.visibility !== 'hidden') cap.src = 'mail/captcha.php?' + Date.now();
      }
    });
  }

  const y = $('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------
     Nav background (needed with or without motion)
     --------------------------------------------------------- */
  const curtainEl = $('.curtain');
  const navState = () => {
    nav.classList.toggle('is-scrolled', window.scrollY > 10);
    nav.classList.toggle('on-dark', !!curtainEl && curtainEl.getBoundingClientRect().top > 64);
  };
  window.addEventListener('scroll', navState, { passive: true });
  navState();

  if (reduce) { feats.forEach(f => f.classList.add('in')); return; }

  /* =========================================================
     Scroll choreography (one rAF loop)
     ========================================================= */
  const hero = $('[data-hero]');
  const heroCopy = $('[data-hero-copy]');
  const tech = $('[data-tech]');
  const prodSec = $('#products');
  const pcards = $$('[data-prod]');
  const reveal = $('[data-lines]');
  const process = $('[data-process]');
  const trackFill = $('[data-track-fill]');
  const steps = $$('.step');
  const voices = $('[data-voices]');
  const qcols = $$('.qcol');
  const cta = $('[data-grow-card]');

  // paragraph → masked lines
  let lines = [];
  const original = reveal ? reveal.innerHTML : '';
  const buildLines = () => {
    if (!reveal) return;
    reveal.innerHTML = original;
    const tokens = [];
    [...reveal.childNodes].forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/\s+/).filter(Boolean).forEach(w => { const s = document.createElement('span'); s.textContent = w; s.style.whiteSpace = 'nowrap'; tokens.push(s); });
      else tokens.push(n.cloneNode(true));
    });
    reveal.innerHTML = '';
    tokens.forEach((t, i) => { reveal.appendChild(t); if (i < tokens.length - 1) reveal.appendChild(document.createTextNode(' ')); });
    const tol = parseFloat(getComputedStyle(reveal).fontSize) * .5;
    const groups = []; let top = null;
    tokens.forEach(t => {
      const r = t.getBoundingClientRect(), tp = r.top + r.height / 2;
      if (top === null || Math.abs(tp - top) > tol) { groups.push([]); top = tp; }
      groups[groups.length - 1].push(t);
    });
    reveal.innerHTML = '';
    lines = groups.map(g => {
      const ln = document.createElement('span'); ln.className = 'ln';
      const inner = document.createElement('span');
      g.forEach((t, i) => { inner.appendChild(t); if (i < g.length - 1) inner.appendChild(document.createTextNode(' ')); });
      ln.appendChild(inner); reveal.appendChild(ln);
      return ln;
    });
  };

  const frame = () => {
    const sy = window.scrollY;

    /* hero: copy lifts and blurs away as the client strip slides over */
    hero.style.setProperty('--p', clamp(sy / (vh * .7)).toFixed(4));

    /* tech: icons fly in around the big word */
    {
      const r = tech.getBoundingClientRect();
      const tp = clamp(-r.top / (tech.offsetHeight - vh) * 1.25 + .05);
      tech.style.setProperty('--tp', easeOut(tp).toFixed(4));
    }

    /* products: cards rise one after another */
    {
      const r = prodSec.getBoundingClientRect();
      const base = (vh - r.top) / (vh * .9);
      pcards.forEach((c, i) => {
        const k = clamp(base * 1.5 - .35 - i * .14);
        c.style.setProperty('--rise', (1 - easeOut(k)).toFixed(4));
      });
    }

    /* about: masked lines slide up in turn */
    lines.forEach(ln => {
      const top = ln.getBoundingClientRect().top;
      const k = clamp((vh * .9 - top) / (vh * .22));
      ln.style.setProperty('--lp', (1 - easeOut(k)).toFixed(4));
    });

    /* process: track fills, dots light */
    {
      const r = process.getBoundingClientRect();
      const f = clamp((vh * .75 - r.top) / (r.height * .55));
      trackFill.style.setProperty('--tf', f.toFixed(4));
      steps.forEach((s, i) => s.classList.toggle('on', f >= i / (steps.length - 1) - .02));
    }

    /* testimonials: columns drift at different speeds */
    if (vw > 1080) {
      const r = voices.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height)) - .5;
      qcols.forEach(c => c.style.setProperty('--qy', (p * 2 * +c.dataset.speed).toFixed(1) + 'px'));
    }

    /* contact: card widens to fill the screen, then narrows as it leaves */
    {
      const r = cta.getBoundingClientRect();
      const grow = clamp((vh - r.top) / (vh * .85));
      const shrink = clamp((r.bottom - vh * .3) / (vh * .7));
      cta.style.setProperty('--e', easeInOut(Math.min(grow, shrink)).toFixed(4));
    }
  };

  let queued = false;
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
  const layout = () => { vh = window.innerHeight; vw = window.innerWidth; buildLines(); frame(); };

  window.addEventListener('scroll', request, { passive: true });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 120); });
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
})();
