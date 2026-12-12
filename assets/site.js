(() => {
'use strict';

/* Date firmă: completează aici. Câmpurile goale apar pe site ca „de completat”. */
const COMPANY = {
  phone: '+40 726 772 841',
  email: 'office@ancosenergy.ro',
  hours: 'Luni – Duminică, 08:00 – 22:00',
  whatsapp: ''   /* gol = același număr ca telefonul */
};

/* ------------------------------------------------------------------ utils */
const doc = document.documentElement;
const mm = q => (window.matchMedia ? matchMedia(q).matches : false);
const reduced = mm('(prefers-reduced-motion: reduce)');
const fine = mm('(hover: hover) and (pointer: fine)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const sstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const easeOut3 = t => 1 - Math.pow(1 - t, 3);
const hasIO = 'IntersectionObserver' in window;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
let vw = innerWidth, vh = innerHeight;
let menuOpen = false;

/* palette mirrored from CSS tokens for the canvases */
const C = {
  paper: hex('#E8E7E3'),
  signal: hex('#F3B300'),
  night: hex('#1A1A18'),
  nightLine: [0.30, 0.295, 0.28]
};

const pointer = { x: vw * 0.62, y: vh * 0.45, active: false };
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = true;
}, { passive: true });
addEventListener('mouseout', e => { if (!e.relatedTarget) pointer.active = false; });
addEventListener('blur', () => { pointer.active = false; });

/* ------------------------------------------------------------------ company fields */
const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function makeBtn(href, label, cls) {
  const a = document.createElement('a');
  a.className = 'btn ' + cls; a.href = href; a.setAttribute('data-magnetic', '');
  a.innerHTML = `<span class="roll"><span data-t="${label}">${label}</span></span><span class="btn__ic">${ARROW}${ARROW}</span>`;
  return a;
}
function copyText(text, btn, node) {
  const done = msg => { btn.textContent = msg; clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = 'Copiază'; }, 1600); };
  const fallback = () => {
    try { const r = document.createRange(); r.selectNodeContents(node); const s = getSelection(); s.removeAllRanges(); s.addRange(r); done('Selectat'); } catch (e) { /* no-op */ }
  };
  try { navigator.clipboard.writeText(text).then(() => done('Copiat'), fallback); } catch (e) { fallback(); }
}
function fillFields() {
  $$('[data-field]').forEach(el => {
    const key = el.dataset.field, val = String(COMPANY[key] || '').trim();
    if (!val) return;
    el.textContent = '';
    let node;
    if (key === 'phone') { node = document.createElement('a'); node.href = 'tel:' + val.replace(/[^\d+]/g, ''); }
    else if (key === 'email') { node = document.createElement('a'); node.href = 'mailto:' + val; }
    else node = document.createElement('span');
    node.textContent = val;
    el.appendChild(node);
    if (key === 'phone' || key === 'email') {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'copy'; b.textContent = 'Copiază';
      b.addEventListener('click', () => copyText(val, b, node));
      el.appendChild(b);
    }
  });
  const acts = $('[data-actions]');
  if (acts && (COMPANY.phone || COMPANY.email)) {
    if (COMPANY.phone) acts.appendChild(makeBtn('tel:' + COMPANY.phone.replace(/[^\d+]/g, ''), 'Sună acum', 'btn--signal'));
    if (COMPANY.email) acts.appendChild(makeBtn('mailto:' + COMPANY.email.trim(), 'Scrie-ne', 'btn--night'));
    acts.hidden = false;
  }
}

/* ------------------------------------------------------------------ text splitting */
function splitChars(el) {
  const nodes = Array.from(el.childNodes);
  el.textContent = '';
  nodes.forEach(n => {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w';
        for (const ch of part) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); }
        el.appendChild(w);
      });
    } else if (n.nodeType === 1) {
      n.classList.add('c');
      const last = el.lastElementChild;
      if (last && last.classList.contains('w')) last.appendChild(n); else el.appendChild(n);
    }
  });
}
function splitWords(el) {
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  el.textContent = '';
  text.split(' ').forEach((word, i, arr) => {
    const m = document.createElement('span'); m.className = 'wm'; m.setAttribute('aria-hidden', 'true');
    const inn = document.createElement('span'); inn.className = 'wi'; inn.style.setProperty('--i', i); inn.textContent = word;
    m.appendChild(inn); el.appendChild(m);
    if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
  });
}

/* ------------------------------------------------------------------ smooth scroll (desktop wheel only) */
const Smooth = (() => {
  const enabled = !reduced && fine;
  let cur = scrollY, tgt = cur, lastSet = cur, prev = cur, vel = 0, locked = false;
  const maxY = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);
  if (enabled) {
    addEventListener('wheel', e => {
      if (e.ctrlKey || locked) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 32; else if (e.deltaMode === 2) d *= innerHeight;
      tgt = clamp(tgt + d, 0, maxY());
    }, { passive: false });
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - lastSet) > 3) { cur = tgt = lastSet = scrollY; }
    }, { passive: true });
  }
  return {
    update(dt) {
      prev = cur;
      if (enabled) {
        cur += (tgt - cur) * (1 - Math.exp(-dt * 9.5));
        if (Math.abs(tgt - cur) < 0.08) cur = tgt;
        if (Math.abs(cur - scrollY) > 0.5) { lastSet = cur; window.scrollTo(0, cur); }
      } else cur = scrollY;
      vel += ((cur - prev) / dt - vel) * Math.min(1, dt * 10);
    },
    to(y) {
      y = clamp(y, 0, maxY());
      if (enabled) tgt = y; else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
    },
    lock(v) { locked = v; },
    get y() { return cur; },
    get vel() { return vel; }
  };
})();

/* ------------------------------------------------------------------ WebGL helper */
function makeGL(canvas, frag) {
  if (!canvas) return null;
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  } catch (e) { gl = null; }
  if (!gl) return null;
  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}');
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const pr = gl.createProgram();
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(pr, i); U[info.name] = gl.getUniformLocation(pr, info.name); }
  const api = {
    w: 2, h: 2, dpr: 1, lost: false, maxDpr: 2,
    resize(scale) {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, api.maxDpr) * scale;
      const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      api.w = w; api.h = h; api.dpr = dpr;
    },
    u1(k, a) { if (U[k]) gl.uniform1f(U[k], a); },
    u2(k, a, b) { if (U[k]) gl.uniform2f(U[k], a, b); },
    u3(k, v) { if (U[k]) gl.uniform3f(U[k], v[0], v[1], v[2]); },
    draw() { if (!api.lost) gl.drawArrays(gl.TRIANGLES, 0, 3); },
    /* offscreen target at a fraction of the canvas size (for low-frequency passes) */
    makeTarget() {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      const t = { tex, fb, w: 0, h: 0 };
      t.resize = (w, h) => {
        if (t.w === w && t.h === h) return;
        t.w = w; t.h = h;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        t.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      };
      return t;
    },
    drawTo(t) {
      if (api.lost) return;
      if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null);
      gl.viewport(0, 0, t ? t.w : api.w, t ? t.h : api.h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (t) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    bindTex(t, unit, name) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      if (U[name]) gl.uniform1i(U[name], unit);
    }
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost = true; });
  return api;
}

/* The hero object: a single gas pipe, painted yellow, tied into a trefoil knot.
   Ray-marched with soft self-shadowing and a soft shadow cast on the stone backdrop. */
const HERO_FS = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseOn;
uniform float uScroll;
uniform float uIntro;
uniform float uShadow;
uniform vec2 uCenter;
uniform float uScale;
uniform vec3 uBg;
uniform vec3 uPaint;
uniform float uPass;
uniform vec2 uShScale;
uniform sampler2D uShTex;

const float TAU = 6.28318531;
const float LIP = 0.8;
const float FL = 1.9;

mat3 R;
float S;
float RB;

mat3 rotX(float a){ float c = cos(a); float s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rotY(float a){ float c = cos(a); float s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rotZ(float a){ float c = cos(a); float s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 toSrgb(vec3 c){ return pow(clamp(c, 0.0, 1.0), vec3(1.0/2.2)); }
float hash21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x*p.y); }

/* Two interlocking diamond frames made of straight pipe: 90-degree socket elbows at the corners,
   a bolted flange pair mid-span and one handwheel valve per frame. mat: 0 paint, 1 dark steel, 2 brass */
const float AF = 0.95;   /* corner distance from frame centre */
const float DF = 0.48;   /* frame centre offset along x */
const float RP = 0.105;  /* pipe radius */
const float RF = 0.19;   /* flange radius */
const float SQ2 = 0.70710678;

void pick(inout float d, inout float m, float dn, float mn){ if (dn < d){ d = dn; m = mn; } }
float sdCylX(float along, float rho, float h, float r){ vec2 w = vec2(rho - r, abs(along) - h); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }

/* bolts: n studs around the pipe axis, in the (a1, a2) cross-section plane */
float bolts(float tl, float a1, float a2, float rb, float len, float n){
  float sec = TAU/n;
  float an = atan(a2, a1);
  an = mod(an + 0.5*sec, sec) - 0.5*sec;
  float rho = length(vec2(a1, a2));
  vec2 q = vec2(rho*cos(an) - rb, rho*sin(an));
  return sdCylX(tl, length(q), len, 0.016);
}
float nuts(float tl, float a1, float a2, float rb, float c0, float c1, float n){
  float sec = TAU/n;
  float an = atan(a2, a1);
  an = mod(an + 0.5*sec, sec) - 0.5*sec;
  float rho = length(vec2(a1, a2));
  vec2 q = vec2(rho*cos(an) - rb, rho*sin(an));
  vec2 hq = abs(q);
  float hex = length(q) - 0.027;
  float tm = abs(tl) - 0.5*(c0 + c1);
  return max(hex, abs(tm) - 0.5*(c1 - c0));
}

/* one frame in its own coords: in-plane xy, normal z. vs: which x side carries the valve */
float frame(vec3 q, float vs, out float m){
  vec3 f = vec3(abs(q.x), abs(q.y), q.z);
  vec2 u = vec2(-SQ2, SQ2);
  float L = AF*1.41421356;
  vec3 w = f - vec3(AF, 0.0, 0.0);
  float t = dot(w.xy, u);
  float tc = clamp(t, 0.0, L);
  vec3 rv = w - vec3(u*tc, 0.0);
  float rho = length(rv);
  float te = min(tc, L - tc);
  /* elbow: thicker socket near each corner, with a weld bead where it meets the pipe */
  float sock = 1.0 - smoothstep(0.19, 0.225, te);
  float bead = 1.0 - smoothstep(0.0, 0.03, abs(te - 0.245));
  float d = rho - (RP + 0.024*sock + 0.008*bead);
  m = 0.0;

  float tl = t - 0.5*L;
  float a1 = rv.z;
  float a2 = dot(rv.xy, vec2(SQ2, SQ2));
  float rr = length(vec2(a1, a2));
  bool valve = q.x*vs > 0.0 && q.y > 0.0;
  if (abs(tl) < 0.5){
    if (!valve){
      /* flange pair with weld necks */
      float fl = sdCylX(tl, rr, 0.05, RF);
      float groove = max(abs(tl) - 0.004, RF - 0.012 - rr);
      fl = max(fl, -groove);
      float neck = sdCylX(tl, rr, 0.1, RP + 0.03 - 0.25*max(abs(tl) - 0.05, 0.0));
      pick(d, m, min(fl, neck), 0.0);
      pick(d, m, bolts(tl, a1, a2, 0.148, 0.082, 6.0), 1.0);
      pick(d, m, nuts(tl, a1, a2, 0.148, 0.05, 0.072, 6.0), 1.0);
    } else {
      /* globe valve: dark body between two flanges, bonnet + stem + brass handwheel along the frame normal */
      float body = length(vec3(tl/1.25, a1, a2)) - RP*1.7;
      float fl = min(sdCylX(tl - 0.15, rr, 0.028, RF), sdCylX(tl + 0.15, rr, 0.028, RF));
      pick(d, m, fl, 0.0);
      pick(d, m, body, 1.0);
      float bon = sdCylX(a1 - 0.2, length(vec2(tl, a2)), 0.075, 0.068 - 0.12*max(a1 - 0.2, 0.0));
      float stem = sdCylX(a1 - 0.33, length(vec2(tl, a2)), 0.11, 0.02);
      pick(d, m, min(bon, stem), 1.0);
      vec2 wp = vec2(tl, a2);
      float wr = length(wp);
      float hz = a1 - 0.42;
      float rim = length(vec2(wr - 0.17, hz)) - 0.021;
      float sec = TAU/5.0;
      float an = mod(atan(wp.y, wp.x) + 0.5*sec, sec) - 0.5*sec;
      vec2 sp = vec2(wr*cos(an), wr*sin(an));
      float spoke = length(vec3(sp.x - clamp(sp.x, 0.0, 0.17), sp.y, hz)) - 0.012;
      float hub = length(vec3(wp, hz)) - 0.034;
      pick(d, m, min(min(rim, spoke), hub), 2.0);
      float bt = min(bolts(tl - 0.15, a1, a2, 0.148, 0.045, 6.0), bolts(tl + 0.15, a1, a2, 0.148, 0.045, 6.0));
      pick(d, m, bt, 1.0);
    }
  }
  return d;
}
float map(vec3 pw, out float m){
  vec3 p = R*pw/S;
  float ma, mb;
  float da = frame(vec3(p.x + DF, p.y, p.z), -1.0, ma);
  float db = frame(vec3(p.x - DF, p.z, p.y), 1.0, mb);
  float d = da;
  m = ma;
  if (db < da){ d = db; m = mb; }
  return d*S*LIP;
}
vec3 calcNormal(vec3 p){
  vec2 e = vec2(1.0, -1.0)*0.5773;
  float eps = 0.0015*S;
  float a;
  return normalize(e.xyy*map(p + e.xyy*eps, a) + e.yyx*map(p + e.yyx*eps, a) + e.yxy*map(p + e.yxy*eps, a) + e.xxx*map(p + e.xxx*eps, a));
}
float softShadow(vec3 ro, vec3 rd, float k, float rb, float jit){
  float b = dot(ro, rd);
  float c = dot(ro, ro) - rb*rb;
  float h = b*b - c;
  if (h < 0.0) return 1.0;
  h = sqrt(h);
  float t1 = -b + h;
  if (t1 <= 0.0) return 1.0;
  float t = max(-b - h, 0.0) + (0.01 + 0.004*jit)*S;
  float res = 1.0;
  float ph = 1e10;
  float a;
  for (int i = 0; i < 48; i++){
    float d = map(ro + rd*t, a);
    float y = d*d/(2.0*ph);
    float e = sqrt(max(d*d - y*y, 0.0));
    res = min(res, k*e/max(0.0001, t - y));
    ph = d;
    t += clamp(d, 0.01*S, 0.2*S);
    if (res < 0.002 || t > t1) break;
  }
  res = clamp(res, 0.0, 1.0);
  return res*res*(3.0 - 2.0*res);
}
float calcAO(vec3 p, vec3 n){
  float occ = 0.0;
  float sca = 1.0;
  float a;
  for (int i = 0; i < 5; i++){
    float hr = (0.015 + 0.11*float(i)/4.0)*S;
    float d = map(p + n*hr, a)/LIP;
    occ += (hr - d)*sca;
    sca *= 0.85;
  }
  return clamp(1.0 - 2.4*occ/S, 0.0, 1.0);
}
vec3 shade(vec3 p, vec3 rd, float ang, vec3 L, vec3 bgL, float jit){
  vec3 n = calcNormal(p);
  float dif = clamp(dot(n, L), 0.0, 1.0);
  float sh = softShadow(p + n*0.03*S, L, 6.0, RB, jit);
  float ao = calcAO(p, n);
  float mat = ang;
  vec3 paint = toLin(uPaint);
  vec3 alb = paint;
  float shin = 26.0;
  float ks = 0.16;
  vec3 sc = vec3(1.0, 0.96, 0.88);
  if (mat > 1.5){ alb = toLin(vec3(0.70, 0.52, 0.24)); shin = 48.0; ks = 0.75; sc = toLin(vec3(1.0, 0.86, 0.55)); }
  else if (mat > 0.5){ alb = vec3(0.045, 0.045, 0.05); shin = 60.0; ks = 0.55; }
  vec3 hal = normalize(L - rd);
  float spe = pow(clamp(dot(n, hal), 0.0, 1.0), shin);
  float fre = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 4.0);
  float sky = 0.5 + 0.5*n.y;
  vec3 col = alb*dif*sh*vec3(1.0, 0.97, 0.92)*1.12;
  col += alb*(sky*0.48*bgL + (1.0 - sky)*0.16*vec3(0.70, 0.55, 0.36))*ao;
  col += sc*spe*ks*sh;
  if (mat > 0.5) col += bgL*sky*0.10*ao*(mat > 1.5 ? alb : vec3(1.0));
  col += bgL*fre*0.20*ao;
  return col;
}
void main(){
  vec2 fc = uPass < 0.5 ? gl_FragCoord.xy*uShScale : gl_FragCoord.xy;
  vec2 uv = (fc - 0.5*uRes)/uRes.y;
  float t = uTime;
  float intro = uIntro;
  S = uScale*1.12*mix(0.86, 1.0, intro);
  RB = 1.68*S;
  float ry = t*0.10 + uScroll*2.3 + uMouse.x*0.6*uMouseOn - (1.0 - intro)*0.9;
  float rx = 1.12 - uScroll*0.55 - uMouse.y*0.45*uMouseOn;
  float rz = 0.32 + 0.07*sin(t*0.09);
  R = rotZ(rz)*rotX(rx)*rotY(ry);
  vec3 ro = vec3(0.0, 0.0, 4.4);
  vec3 rd = normalize(vec3(uv - uCenter, -FL));
  vec3 bgL = toLin(uBg);
  vec3 L = normalize(vec3(-0.34, 0.56, 0.76));
  float jit = 0.5;

  /* pass 0: the soft shadow on the backdrop, at half resolution (it has no sharp detail) */
  if (uPass < 0.5){
    float zb0 = -1.25*S;
    vec3 P0 = ro + rd*((zb0 - ro.z)/rd.z);
    gl_FragColor = vec4(softShadow(P0, L, 6.0, RB*1.9, jit), 0.0, 0.0, 1.0);
    return;
  }

  vec3 col = bgL;
  float cover = 0.0;
  vec3 obj = bgL;
  float b = dot(ro, rd);
  float c = dot(ro, ro) - RB*RB;
  float h = b*b - c;
  if (h > 0.0){
    h = sqrt(h);
    float tt = max(-b - h, 0.0);
    float tmax = -b + h;
    float hit = -1.0;
    float ang = 0.0;
    float minD = 1e9;
    float tMin = tt;
    float angMin = 0.0;
    float pxa = 1.0/(uRes.y*FL);
    for (int i = 0; i < 180; i++){
      float a;
      float d = map(ro + rd*tt, a);
      if (d < minD){ minD = d; tMin = tt; angMin = a; }
      if (d < 0.25*pxa*tt){ hit = tt; ang = a; break; }
      tt += max(d, 0.08*pxa*tt);
      if (tt > tmax) break;
    }
    if (hit > 0.0){
      obj = shade(ro + rd*hit, rd, ang, L, bgL, jit);
      cover = 1.0;
    } else {
      float px = 1.2*tMin*pxa;
      float realD = minD/LIP;
      if (realD < px){
        obj = shade(ro + rd*tMin, rd, angMin, L, bgL, jit);
        cover = 1.0 - smoothstep(0.0, px, realD);
      }
    }
  }
  if (cover < 1.0){
    float shw;
    if (uPass > 1.5){
      float zb = -1.25*S;
      vec3 P = ro + rd*((zb - ro.z)/rd.z);
      shw = softShadow(P, L, 6.0, RB*1.9, jit);
    } else shw = texture2D(uShTex, gl_FragCoord.xy/uRes).r;
    col = bgL*mix(1.0, mix(0.86, 1.0, shw), uShadow);
  }
  col = mix(col, obj, cover);
  col = mix(bgL, col, smoothstep(0.0, 0.55, intro));
  col = toSrgb(col);
  col += (hash21(gl_FragCoord.xy) - 0.5)/255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

/* Contact band: fine lines that bend and turn yellow around the pointer. */
const LINES_FS = `precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseOn;
uniform float uHeat;
uniform float uDpr;
uniform vec3 uBg;
uniform vec3 uLine;
uniform vec3 uHot;
float hash21(vec2 p){ p = fract(p*vec2(233.34, 851.73)); p += dot(p, p + 23.45); return fract(p.x*p.y); }
float noise2(vec2 x){
  vec2 i = floor(x); vec2 f = fract(x); f = f*f*(3.0 - 2.0*f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  float aspect = uRes.x/uRes.y;
  float N = max(18.0, floor(uRes.y/(15.0*uDpr)));
  float y = uv.y*N;
  float base = floor(y);
  vec3 col = uBg;
  for (int k = -3; k <= 3; k++){
    float id = base + float(k);
    float yn = (id + 0.5)/N;
    vec2 dm = vec2((uv.x - uMouse.x)*aspect, yn - uMouse.y);
    float inf = exp(-dot(dm, dm)*9.0)*uMouseOn;
    float n1 = noise2(vec2(uv.x*aspect*1.3 + uTime*0.07 + id*0.31, id*0.17 + uTime*0.04));
    float n2 = noise2(vec2(uv.x*aspect*4.0 - uTime*0.22 + id*1.7, id*0.53));
    float env = smoothstep(0.0, 0.3, yn)*(1.0 - smoothstep(0.7, 1.0, yn));
    float amp = (0.35 + 0.6*uHeat)*mix(0.25, 1.0, env) + inf*1.3;
    float disp = (n1 - 0.5)*2.0*amp + (n2 - 0.5)*0.35*amp;
    float dpx = abs(y - (id + 0.5 + disp))*uRes.y/N;
    float a = 1.0 - smoothstep(0.45*uDpr, 1.4*uDpr, dpx);
    float warm = clamp(inf*0.9 + abs(disp)*0.12*uHeat, 0.0, 1.0);
    vec3 lc = mix(uLine, uHot, smoothstep(0.12, 0.6, warm));
    col = mix(col, lc, a*(0.55 + 0.45*warm));
  }
  float edge = smoothstep(0.0, 0.18, uv.y)*(1.0 - smoothstep(0.82, 1.0, uv.y));
  col = mix(uBg, col, edge);
  col += (hash21(gl_FragCoord.xy + fract(uTime*3.7)*97.0) - 0.5)/255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

/* ------------------------------------------------------------------ hero */
const Hero = (() => {
  const sec = $('.hero'), canvas = $('.hero__gl'), title = $('.hero__title');
  if (!sec || !canvas || !title) return { layout() {}, update() {}, start() {} };
  const fades = $$('[data-hero-fade]');
  const stage = $('.hero__stage') || sec;
  let stageH = stage.offsetHeight || vh;
  const g = makeGL(canvas, HERO_FS);
  if (!g) doc.classList.add('no-gl'); else g.maxDpr = 2;
  /* the shadow on the backdrop is very soft: a quarter-resolution pass, refreshed every other frame, looks the same */
  const SH_DIV = 4;
  const shT = g ? g.makeTarget() : null;
  const sizeShadow = () => { if (shT) shT.resize(Math.max(2, Math.ceil(g.w / SH_DIV)), Math.max(2, Math.ceil(g.h / SH_DIV))); };
  let intro = reduced ? 1 : 0, introT = reduced ? 1 : 0;
  let geo = { cx: 0, cy: 0, pr: 0.3 };
  const m = { x: 0, y: 0, on: 0 };
  const last = { wd: '', tf: '', op: '', fo: '' };

  /* resolution governor.
     base: what the device gets when it keeps up; it only steps down when frames are really slow,
     checks that the step helped (a 30 fps refresh cap in low-power mode is not helped by fewer pixels),
     and steps back up when there is headroom again. While the page scrolls fast the object is in motion
     and a slightly lower resolution is not visible, so scrolling gets a lighter frame. */
  const BASE = vw < 760 ? 0.9 : 1, FLOOR = 0.7;
  let q = BASE, applied = 0;
  let acc = 0, cnt = 0, pending = null, capped = 0, good = 0;
  let lastTop = null, moving = 0, still = 0;
  let shFrame = 0, shDirty = true;
  const sig = { k: '' };
  const apply = s => {
    if (!g || Math.abs(s - applied) < 0.01) return;
    applied = s; g.resize(s); sizeShadow(); shDirty = true;
  };
  let tPrev = 0;
  function govern() {
    /* real frame interval: the loop's dt is clamped, which would hide how slow a slow device really is */
    const now = performance.now(), dt = tPrev ? Math.min((now - tPrev) / 1000, 0.5) : 0;
    tPrev = now;
    if (!dt) return;
    acc += dt; cnt++;
    if (cnt < 40) return;
    const avg = acc / cnt; acc = 0; cnt = 0;
    if (pending) {
      /* did the last step down help? if not, the frame rate is capped elsewhere: go back and leave it */
      if (avg > pending.avg * 0.9) { q = pending.q; capped = 3000; }
      pending = null; return;
    }
    if (capped > 0) { capped -= 40; return; }
    if (avg > 1 / 45 && q > FLOOR + 0.001) { pending = { q, avg }; q = Math.max(FLOOR, q - 0.1); good = 0; }
    else if (avg < 1 / 56 && q < BASE - 0.001) { if (++good >= 3) { q = Math.min(BASE, q + 0.1); good = 0; } }
    else good = 0;
  }

  function layout() {
    stageH = stage.offsetHeight || vh;
    applied = 0;
    if (g) apply(q);
    const r = canvas.getBoundingClientRect();
    const aspect = r.width / Math.max(1, r.height);
    if (vw < 760) geo = { cx: 0, cy: 0.16, pr: Math.min(0.28, aspect * 0.52) };
    else if (vw < 1100) geo = aspect < 1.15 ? { cx: 0.1 * aspect, cy: 0.13, pr: Math.min(0.29, aspect * 0.36) } : { cx: 0.19 * aspect, cy: 0.06, pr: Math.min(0.33, aspect * 0.22) };
    else geo = { cx: 0.2 * aspect, cy: 0.05, pr: Math.min(0.36, aspect * 0.215) };
  }

  function update(dt, t) {
    /* read layout first, then write styles: no forced reflow inside the frame */
    const r = sec.getBoundingClientRect();
    const cr = g ? canvas.getBoundingClientRect() : null;
    /* progress over the distance the sticky stage travels, measured with the stage's own height, so a phone's
       address bar showing or hiding does not shorten or jump the animation */
    const p = clamp(-r.top / Math.max(1, r.height - stageH));
    const wd = (100 - 22 * sstep(0, 0.85, p)).toFixed(1);
    if (wd !== last.wd) { title.style.setProperty('--wd', wd); last.wd = wd; }
    const tf = `translate3d(0,${(-p * 9).toFixed(2)}vh,0)`;
    if (tf !== last.tf) { title.style.transform = tf; last.tf = tf; }
    const op = (1 - sstep(0.6, 0.92, p)).toFixed(3);
    if (op !== last.op) { title.style.opacity = op; last.op = op; }
    const fo = (1 - sstep(0.03, 0.28, p)).toFixed(3);
    if (fo !== last.fo) {
      last.fo = fo;
      const ty = `translate3d(0,${(-p * 40).toFixed(1)}px,0)`;
      fades.forEach(el => { el.style.opacity = fo; el.style.transform = ty; });
    }
    const speed = lastTop === null ? 0 : Math.abs(r.top - lastTop) / Math.max(dt, 0.001);
    lastTop = r.top;
    if (!g || r.bottom <= 0) { tPrev = 0; return; }

    intro = damp(intro, introT, 1.6, dt);
    const H = Math.max(1, cr.height);
    const on = pointer.active && fine ? 1 : 0;
    const mx = (pointer.x - cr.left - cr.width / 2) / H;
    const my = (H / 2 - (pointer.y - cr.top)) / H;
    m.x = damp(m.x, on ? mx : 0, 2.6, dt);
    m.y = damp(m.y, on ? my : 0, 2.6, dt);
    m.on = damp(m.on, on, 2.2, dt);

    const e = sstep(0, 1, p);
    const pr = geo.pr * (1 + (vw < 760 ? 0.95 : 1.7) * e * e);
    const cx = geo.cx * (1 - e), cy = geo.cy * (1 - e);
    const time = reduced ? 6 : t;

    /* reduced motion: the picture only changes when something moves, so draw only then */
    if (reduced) {
      const k = [g.w, g.h, e.toFixed(4), m.x.toFixed(4), m.y.toFixed(4), m.on.toFixed(3)].join();
      if (k === sig.k) return;
      sig.k = k;
    }

    /* fast scroll: lighter frame while moving, full resolution again ~0.3 s after it stops */
    if (fine && speed > 900) { moving = 1; still = 0; } else if (moving && (still += dt) > 0.3) moving = 0;
    apply(moving ? Math.max(FLOOR, q - 0.2) : q);

    g.u2('uRes', g.w, g.h);
    g.u1('uTime', time);
    g.u2('uMouse', m.x, m.y);
    g.u1('uMouseOn', m.on);
    g.u1('uScroll', e);
    g.u1('uIntro', intro);
    g.u1('uShadow', (vw < 760 ? 0.55 : 1) * (1 - sstep(0, 0.7, p)));
    g.u2('uCenter', cx, cy);
    g.u1('uScale', pr * 4.4 / (1.66 * 1.9));
    g.u3('uBg', C.paper);
    g.u3('uPaint', C.signal);
    if (shT && shT.ok) {
      g.u2('uShScale', g.w / shT.w, g.h / shT.h);
      if (shDirty || moving || reduced || (++shFrame & 1)) { g.u1('uPass', 0); g.drawTo(shT); shDirty = false; }
      g.u1('uPass', 1); g.bindTex(shT, 0, 'uShTex');
      g.drawTo(null);
    } else g.u1('uPass', 2), g.draw();

    if (!moving && !reduced) govern(); else { acc = 0; cnt = 0; tPrev = 0; }
  }

  function start() {
    introT = 1;
    if (reduced) return;
    $$('.hero__title .c').forEach((c, i) => c.animate([
      { transform: 'translate3d(0,105%,0)', fontVariationSettings: "'wdth' 75" },
      { transform: 'translate3d(0,0,0)', fontVariationSettings: "'wdth' 100" }
    ], { duration: 1500, delay: 120 + i * 38, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    $$('[data-hero-in]').forEach((el, i) => el.animate([
      { opacity: 0, transform: 'translate3d(0,16px,0)' },
      { opacity: 1, transform: 'translate3d(0,0,0)' }
    ], { duration: 1100, delay: 600 + i * 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  }

  return { layout, update, start };
})();

/* ------------------------------------------------------------------ manifesto words light up */
const Words = (() => {
  const els = $$('[data-words]');
  if (!els.length || reduced) return { update() {} };
  const items = els.map(el => {
    const text = el.textContent.trim().replace(/\s+/g, ' ');
    el.textContent = '';
    const words = text.split(' ').map((w, i, a) => {
      const s = document.createElement('span'); s.textContent = w; el.appendChild(s);
      if (i < a.length - 1) el.appendChild(document.createTextNode(' '));
      return s;
    });
    return { el, words, last: -99 };
  });
  return {
    update() {
      items.forEach(it => {
        const r = it.el.getBoundingClientRect();
        if (r.bottom < -40 || r.top > vh + 40) return;
        const p = clamp((vh * 0.9 - r.top) / (r.height + vh * 0.5));
        const k = p * (it.words.length + 3) - 1.5;
        if (Math.abs(k - it.last) < 0.02) return;
        it.last = k;
        for (let i = 0; i < it.words.length; i++) it.words[i].style.opacity = (0.18 + 0.82 * clamp(k - i)).toFixed(3);
      });
    }
  };
})();

/* ------------------------------------------------------------------ odometer: each digit rolls on its own drum */
function initCounters() {
  $$('[data-odo]').forEach(el => {
    const val = String(el.dataset.odo);
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    const drums = [...val].map((ch, i) => {
      const col = document.createElement('span'); col.className = 'odo__c';
      const strip = document.createElement('span'); strip.className = 'odo__s';
      strip.style.setProperty('--k', i);
      const turns = 1 + (val.length - 1 - i);
      for (let r = 0; r < turns; r++) for (let d = 0; d < 10; d++) { const s = document.createElement('span'); s.textContent = d; strip.appendChild(s); }
      for (let d = 0; d <= +ch; d++) { const s = document.createElement('span'); s.textContent = d; strip.appendChild(s); }
      strip.dataset.to = turns * 10 + +ch;
      col.appendChild(strip); el.appendChild(col);
      return strip;
    });
    const go = () => drums.forEach(s => { s.style.transform = `translate3d(0,${-s.dataset.to * 0.9}em,0)`; });
    if (reduced || !hasIO) { drums.forEach(s => { s.style.transition = 'none'; }); go(); return; }
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { io.disconnect(); go(); } }), { threshold: 0.4 });
    io.observe(el);
  });
}

/* ------------------------------------------------------------------ marquee */
const Marquee = (() => {
  const box = $('.marquee'), track = $('.marquee__track'), set = $('.marquee__set');
  if (!box) return { layout() {}, update() {} };
  for (let i = 0; i < 2; i++) track.appendChild(set.cloneNode(true));
  let w = 0, x = 0, speed = 60, dir = -1, skew = 0, vis = true;
  if (hasIO) new IntersectionObserver(es => es.forEach(en => { vis = en.isIntersecting; })).observe(box);
  return {
    layout() { w = set.getBoundingClientRect().width; },
    update(dt, vel) {
      if (!vis || reduced || !w) return;
      if (Math.abs(vel) > 40) dir = vel > 0 ? -1 : 1;
      speed = damp(speed, 60 + Math.min(1400, Math.abs(vel) * 0.35), 5, dt);
      x += dir * speed * dt;
      if (x <= -w) x += w; else if (x > 0) x -= w;
      skew = damp(skew, clamp(vel * 0.0025, -6, 6), 7, dt);
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${(-skew).toFixed(2)}deg)`;
    }
  };
})();

/* ------------------------------------------------------------------ segments: pipe draws across, branches drop into each column */
const Segs = (() => {
  const grid = $('.segs__grid');
  if (!grid) return { update() {} };
  const segs = $$('.seg', grid);
  if (reduced) { grid.style.setProperty('--pm', 1); segs.forEach(s => s.style.setProperty('--pd', 1)); return { update() {} }; }
  let last = -1;
  return {
    update() {
      const r = grid.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = clamp((vh * 0.6 - r.top) / (vh * 0.45));
      if (Math.abs(p - last) < 0.001) return;
      last = p;
      grid.style.setProperty('--pm', clamp(p / 0.7).toFixed(4));
      segs.forEach((s, i) => s.style.setProperty('--pd', clamp((p - 0.15 - i * 0.22) / 0.2).toFixed(4)));
    }
  };
})();

/* ------------------------------------------------------------------ services: pinned horizontal track */
const Services = (() => {
  const sec = $('.services');
  if (!sec) return { layout() {}, update() {} };
  const track = $('.services__track', sec), cards = $$('.svc', sec);
  const bar = $('.services__bar span', sec), idx = $$('.services__idx span', sec);
  let horiz = false, dist = 0, active = -2, offs = [], lastX = null;

  function layout() {
    horiz = vw >= 960;
    sec.classList.toggle('is-h', horiz);
    track.style.transform = ''; lastX = null;
    cards.forEach(c => { const s = c.querySelector('.svc__art svg'); if (s) s.style.removeProperty('--tx'); });
    if (horiz) {
      dist = Math.max(0, track.scrollWidth - vw);
      sec.style.height = (dist + vh) + 'px';
      offs = cards.map(c => c.offsetLeft + c.offsetWidth / 2);
    } else sec.style.height = '';
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, j) => c.classList.toggle('is-active', j === i));
    idx.forEach((s, j) => s.classList.toggle('is-on', j === i));
    if (i >= 0) cards[i].classList.add('is-drawn');
  }
  cards.forEach(c => {
    const art = c.querySelector('.svc__art svg');
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if (!art || !fine || reduced) return;
      const ar = art.getBoundingClientRect();
      const nx = clamp((e.clientX - ar.left) / ar.width) - 0.5, ny = clamp((e.clientY - ar.top) / ar.height) - 0.5;
      art.style.setProperty('--ry', (nx * 12).toFixed(2) + 'deg');
      art.style.setProperty('--rx', (-ny * 9).toFixed(2) + 'deg');
    });
    c.addEventListener('pointerleave', () => { if (art) { art.style.setProperty('--rx', '0deg'); art.style.setProperty('--ry', '0deg'); } });
  });
  if (hasIO) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-drawn'); io.unobserve(en.target); }
    }), { threshold: 0.45 });
    cards.forEach(c => io.observe(c));
  } else cards.forEach(c => c.classList.add('is-drawn'));

  function update() {
    if (!horiz) return;
    const r = sec.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const x = -p * dist;
    if (x === lastX) return;
    lastX = x;
    track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    let best = -1, bd = 1e9;
    for (let i = 0; i < cards.length; i++) {
      const c = offs[i] + x, d = Math.abs(c - vw / 2);
      if (d < bd) { bd = d; best = i; }
      const off = (c - vw / 2) / vw;
      if (Math.abs(off) < 1.5) {
        const art = cards[i].querySelector('.svc__art svg');
        if (art) art.style.setProperty('--tx', (off * -46).toFixed(1) + 'px');
      }
    }
    setActive(bd < vw * 0.3 ? best : -1);
  }
  return { layout, update };
})();

/* ------------------------------------------------------------------ process: the gas line */
const Process = (() => {
  const wrap = $('.pipeline');
  if (!wrap) return { layout() {}, update() {} };
  const svg = $('.pipeline__svg', wrap), steps = $$('.step', wrap);
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  };
  const dash = (el, len, off) => { el.style.strokeDasharray = `${len} ${len}`; el.style.strokeDashoffset = String(off); };
  let G = null, last = -1e9;

  function layout() {
    svg.textContent = '';
    const wr = wrap.getBoundingClientRect();
    const W = wr.width, H = wr.height;
    svg.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${H.toFixed(1)}`);
    const narrow = vw < 860;
    const cards = steps.map(s => $('.step__card', s).getBoundingClientRect());
    const tx = narrow ? Math.max(12, cards[0].left - wr.left - 26) : W / 2;
    const pts = cards.map((c, i) => {
      const y = c.top - wr.top + 9;
      if (narrow) return { x: tx, y };
      return { x: i % 2 === 0 ? c.right - wr.left + 36 : c.left - wr.left - 36, y };
    });
    const y0 = Math.max(0, pts[0].y - 80), y1 = pts[pts.length - 1].y, L = y1 - y0;

    const defs = mk('defs', {});
    const clip = mk('clipPath', { id: 'plclip' }, defs);
    const clipRect = mk('rect', { x: 0, y: y0, width: W, height: 0 }, clip);

    const d = `M${tx} ${y0} V${y1}`;
    const bd = pts.map(p => `M${tx} ${p.y} H${p.x}`);
    mk('path', { d, class: 'pl-base' });
    if (!narrow) bd.forEach(b => mk('path', { d: b, class: 'pl-base' }));

    const trunkO = mk('path', { d, class: 'pl-o' });
    const brO = narrow ? [] : bd.map(b => mk('path', { d: b, class: 'pl-o' }));
    const trunk = mk('path', { d, class: 'pl-gas' });
    const br = narrow ? [] : bd.map(b => mk('path', { d: b, class: 'pl-gas' }));
    mk('path', { d, class: 'pl-flow', 'clip-path': 'url(#plclip)' });
    dash(trunkO, L, L); dash(trunk, L, L);
    const branches = narrow ? pts.map(() => null) : pts.map((p, i) => {
      const len = Math.abs(p.x - tx);
      dash(brO[i], len, len); dash(br[i], len, len);
      return { els: [brO[i], br[i]], len };
    });
    const nodes = pts.map(p => {
      const gEl = mk('g', { class: 'pl-node', transform: `translate(${p.x} ${p.y})${narrow ? ' rotate(90)' : ''}` });
      mk('path', { d: 'M-10 -6.5 L0 0 L-10 6.5 Z M10 -6.5 L0 0 L10 6.5 Z', class: 'pl-valve' }, gEl);
      return gEl;
    });
    const head = mk('g', { class: 'pl-head' });
    mk('circle', { r: 5.5 }, head);

    const pt = wr.top + scrollY, pl = wr.left + scrollX;
    G = { tx, y0, L, pts, lines: [trunkO, trunk], clipRect, branches, nodes, head, page: { x: pl + tx, top: pt + y0, y1: pt + y1, bottom: pt + H } };
    last = -1e9;
    update();
  }

  function update() {
    if (!G) return;
    const wr = wrap.getBoundingClientRect();
    if (wr.bottom < -300 || wr.top > vh + 300) return;
    const front = vh * 0.6 - wr.top;
    if (Math.abs(front - last) < 0.25) return;
    last = front;
    const drawn = clamp(front - G.y0, 0, G.L);
    const off = String(G.L - drawn);
    G.lines.forEach(l => { l.style.strokeDashoffset = off; });
    G.clipRect.setAttribute('height', drawn.toFixed(1));
    G.head.setAttribute('transform', `translate(${G.tx} ${(G.y0 + drawn).toFixed(1)})`);
    G.head.style.opacity = drawn > 2 && drawn < G.L - 2 ? '1' : '0';
    G.pts.forEach((pt, i) => {
      const over = front - pt.y;
      const b = G.branches[i];
      let on;
      if (b) {
        const bp = clamp(over / 40);
        const o = String(b.len * (1 - bp));
        b.els.forEach(el => { el.style.strokeDashoffset = o; });
        on = bp >= 1;
      } else on = over >= 0;
      G.nodes[i].classList.toggle('is-on', on);
      steps[i].classList.toggle('is-on', on);
    });
  }
  return { layout, update, geom: () => (G ? G.page : null) };
})();

/* ------------------------------------------------------------------ checks: calculator + timeline + widening numerals */
const Calc = (() => {
  const box = $('#calc');
  const nums = $$('.big2__num');
  if (reduced) nums.forEach(n => n.style.setProperty('--bw', '100'));
  if (!box) return { update() {} };
  const MON = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
  const MS = ['ian.', 'feb.', 'mar.', 'apr.', 'mai', 'iun.', 'iul.', 'aug.', 'sep.', 'oct.', 'nov.', 'dec.'];
  const rm = $('#r-m'), ry = $('#r-y'), vm = $('#v-m'), vy = $('#v-y');
  const track = $('.tl__track', box), fill = $('.tl__fill', box), today = $('.tl__today', box);
  const mksBox = $('.tl__mks', box), axis = $('.tl__axis', box);
  const genMks = mksBox.innerHTML, genAxis = axis.innerHTML;
  const resV = $('[data-res="v"]', box), resR = $('[data-res="r"]', box);
  const now = new Date(), T = now.getFullYear() * 12 + now.getMonth();
  const Y = now.getFullYear();
  [rm, vm].forEach(s => MON.forEach((m, i) => s.add(new Option(m[0].toUpperCase() + m.slice(1), i))));
  [ry, vy].forEach(s => { for (let y = Y; y >= Y - 30; y--) s.add(new Option(y, y)); });

  const fmt = t => `${MON[t % 12]} ${Math.floor(t / 12)}`;
  const fmtS = t => `${MS[t % 12]} ${Math.floor(t / 12)}`;
  const dur = n => {
    const y = Math.floor(n / 12), m = n % 12, out = [];
    if (y) out.push(y === 1 ? '1 an' : `${y} ${y < 20 ? 'ani' : 'de ani'}`);
    if (m) out.push(m === 1 ? 'o lună' : `${m} luni`);
    return out.join(' și ') || '0 luni';
  };
  const when = d => (d < 0 ? `Termen depășit de ${dur(-d)}` : d === 0 ? 'Chiar luna aceasta' : d <= 3 ? `Peste ${dur(d)}. E momentul să programezi.` : `Peste ${dur(d)}`);
  const setRes = (el, val, note, state) => {
    $('.res__v', el).textContent = val;
    $('.res__n', el).textContent = note || ' ';
    el.classList.remove('is-ok', 'is-soon', 'is-over', 'is-pop');
    if (state) el.classList.add(state);
    void el.offsetWidth; el.classList.add('is-pop');
  };
  const stateOf = d => (d < 0 ? 'is-over' : d <= 3 ? 'is-soon' : 'is-ok');

  let live = false, msg = '';
  const book = () => {
    const phone = String(COMPANY.phone || '').trim(), email = String(COMPANY.email || '').trim();
    let wa = String(COMPANY.whatsapp || COMPANY.phone || '').replace(/\D/g, '');
    if (wa.startsWith('0')) wa = '4' + wa;
    const text = msg || 'Bună ziua! Aș vrea să programez o verificare a instalației de gaze.';
    const set = (k, href, ext) => { const a = $(`[data-book="${k}"]`, box); a.href = href; if (ext && href !== '#contact') a.target = '_blank'; else a.removeAttribute('target'); };
    set('phone', phone ? 'tel:' + phone.replace(/[^\d+]/g, '') : '#contact');
    set('wa', wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : '#contact', true);
    set('email', email ? `mailto:${email}?subject=${encodeURIComponent('Programare verificare instalație gaze')}&body=${encodeURIComponent(text)}` : '#contact');
  };

  function reset() {
    live = false; msg = '';
    box.classList.remove('is-live', 'has-over');
    mksBox.innerHTML = genMks; axis.innerHTML = genAxis; today.hidden = true;
    fill.style.transform = 'scaleX(0)'; lastP = -1;
    setRes(resV, '—', 'Alege luna și anul ultimei revizii.', null);
    setRes(resR, '—', '', null);
    book();
  }

  function compute() {
    if (rm.value === '' || ry.value === '') { reset(); return; }
    const R = +ry.value * 12 + +rm.value;
    if (R > T) { reset(); setRes(resV, '—', 'Data reviziei nu poate fi în viitor.', 'is-over'); return; }
    let V = null, vNote = '';
    if (vm.value !== '' && vy.value !== '') {
      const t = +vy.value * 12 + +vm.value;
      if (t > T) vNote = 'Data verificării e în viitor, n-am luat-o în calcul.';
      else if (t < R) vNote = 'Verificarea e dinaintea reviziei, n-am luat-o în calcul.';
      else V = t;
    }
    const revT = R + 120;
    const base = V !== null ? V : R;
    let nextV = base + 24;
    const coincide = nextV >= revT;
    if (coincide) nextV = revT;

    if (revT < T) {
      setRes(resV, 'Prin revizie', vNote || 'Revizia ține loc și de verificare.', 'is-over');
      setRes(resR, fmt(revT), when(revT - T), 'is-over');
    } else {
      const d = nextV - T;
      setRes(resV, fmt(nextV), vNote || (when(d) + (coincide ? ' · coincide cu revizia' : '')), stateOf(d));
      const dr = revT - T;
      setRes(resR, fmt(revT), when(dr), stateOf(dr));
    }

    /* timeline: real dates on a 10-year axis starting at the revision */
    const ev = [];
    for (let e = R + 24; e < revT && e <= base - 12; e += 24) ev.push({ e, st: 'done' });
    if (V !== null) ev.push({ e: V, st: 'done' });
    for (let e = base + 24; e < revT; e += 24) ev.push({ e, st: e < T ? 'over' : 'up' });
    ev.push({ e: revT, st: revT < T ? 'over' : 'up', rev: true });
    const nx = ev.find(x => x.st !== 'done');
    mksBox.innerHTML = ev.map((x, k) => {
      const cls = ['tl__mk', 'is-in', x.rev ? 'tl__mk--rev' : '', x.st === 'done' ? 'is-done' : x.st === 'over' ? 'is-over' : 'is-on', x === nx ? 'is-next' : ''].join(' ');
      return `<i class="${cls}" style="--y:${((x.e - R) / 12).toFixed(3)};--k:${k}"></i>`;
    }).join('');
    const lab = y => (y === 0 ? fmtS(R) : y === 10 ? fmtS(revT) : String(Math.floor((R + y * 12) / 12)));
    axis.innerHTML = [0, 2, 4, 6, 8, 10].map(y => `<span style="--y:${y}" class="${R + y * 12 <= T ? 'is-on' : ''}">${lab(y)}</span>`).join('');
    const f = clamp((T - R) / 120);
    box.classList.add('is-live');
    box.classList.toggle('has-over', ev.some(x => x.st === 'over'));
    requestAnimationFrame(() => {
      fill.style.transform = `scaleX(${f.toFixed(4)})`;
      today.hidden = false;
      today.style.left = (f * 100).toFixed(2) + '%';
    });
    live = true;
    msg = `Bună ziua! Aș vrea să programez verificarea instalației de gaze. Ultima revizie: ${fmt(R)}.` +
      (V !== null ? ` Ultima verificare: ${fmt(V)}.` : '') +
      (revT < T ? ` Revizia era scadentă în ${fmt(revT)}.` : ` Următorul termen: ${fmt(nextV)}.`);
    book();
  }
  [rm, ry, vm, vy].forEach(s => s.addEventListener('change', compute));
  book();

  let lastP = -1;
  return {
    update() {
      if (!live) {
        const r = track.getBoundingClientRect();
        if (r.bottom > -100 && r.top < vh + 100) {
          const p = reduced ? 1 : clamp((vh * 0.6 - r.top) / (vh * 0.4));
          if (Math.abs(p - lastP) > 0.0005) {
            lastP = p;
            const yr = p * 10;
            fill.style.transform = `scaleX(${p.toFixed(4)})`;
            $$('.tl__mk', mksBox).forEach(mk => mk.classList.toggle('is-on', yr >= +mk.dataset.y - 0.02));
            $$('span', axis).forEach(tk => tk.classList.toggle('is-on', yr >= +tk.dataset.y - 0.02));
          }
        }
      }
      if (reduced) return;
      nums.forEach(n => {
        const nr = n.getBoundingClientRect();
        if (nr.bottom < 0 || nr.top > vh) return;
        const q = clamp((vh - nr.top) / (vh * 0.75));
        const w = (75 + 25 * easeOut3(q)).toFixed(1);
        if (n._w !== w) { n._w = w; n.style.setProperty('--bw', w); }
      });
    }
  };
})();

/* ------------------------------------------------------------------ gallery: masked reveal + gentle parallax */
const Gallery = (() => {
  const shots = $$('[data-shot]');
  if (!shots.length) return { update() {} };
  if (!hasIO || reduced) shots.forEach(s => s.classList.add('is-in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: 0.2 });
    shots.forEach(s => io.observe(s));
  }
  const imgs = shots.map(s => $('img', s));
  return {
    update() {
      if (reduced) return;
      shots.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const c = (r.top + r.height / 2 - vh / 2) / vh;
        const v = (c * -r.height * 0.09).toFixed(1);
        if (imgs[i]._v !== v) { imgs[i]._v = v; imgs[i].style.setProperty('--py', v + 'px'); }
      });
    }
  };
})();

/* ------------------------------------------------------------------ flow: one gas line from the hero down to the calculator */
const Flow = (() => {
  const svg = $('.flow');
  if (!svg) return { layout() {}, update() {} };
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); (parent || root || svg).appendChild(e); return e; };
  const pr = el => { const r = el.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY, w: r.width, h: r.height }; };
  let lines = [], last = -1, cap = null, valve = null, root = null, lastY = null;

  function line(pts, id) {
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const segs = [], tr = [pts[0][1]], cum = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      const len = Math.hypot(dx, dy);
      total += len; cum.push(total); segs.push(len);
      /* vertical runs follow the page exactly; horizontal runs fill in over a short scroll window */
      tr.push(Math.abs(dy) > Math.abs(dx) ? Math.max(tr[i - 1] + 1, pts[i][1]) : tr[i - 1] + 70);
    }
    const o = mk('path', { d, class: 'fl-o' });
    const g = mk('path', { d, class: 'fl-g' });
    [o, g].forEach(el => { el.style.strokeDasharray = `${total} ${total}`; el.style.strokeDashoffset = total; });
    return { els: [o, g], tr, cum, segs, total, drawn: 0 };
  }

  function layout() {
    svg.textContent = ''; lines = []; last = -1; root = null;
    const aboutEl = $('.about'), trackEl = $('.calc .tl__track'), calcEl = $('.calc'), wrapEl = $('.about__grid');
    if (!aboutEl || !trackEl || !calcEl || !wrapEl) return;
    const W = document.documentElement.clientWidth;
    svg.setAttribute('viewBox', `0 0 ${W} ${innerHeight}`);
    root = mk('g', {}); lastY = null;
    const wr = pr(wrapEl), cl = wr.l + parseFloat(getComputedStyle(wrapEl).paddingLeft || '20');
    const gx = Math.max(10, cl / 2);
    const about = pr(aboutEl), tk = pr(trackEl), ca = pr(calcEl);
    const y0 = about.t + 36, ty = tk.t + tk.h / 2;
    lines = [line([[gx, y0], [gx, ty], [ca.l + 1, ty]], 1)];
    cap = mk('circle', { cx: gx, cy: y0, r: 6.5, class: 'fl-cap' });
    const vg = mk('g', { transform: `translate(${(gx + ca.l) / 2} ${ty})`, opacity: ca.l - gx > 30 ? 1 : 0 });
    valve = mk('path', { d: 'M-10 -6.5 L0 0 L-10 6.5 Z M10 -6.5 L0 0 L10 6.5 Z', class: 'fl-v' }, vg);
    update(true);
  }

  function update(force) {
    if (!lines.length) return;
    if (root && scrollY !== lastY) { lastY = scrollY; root.setAttribute('transform', `translate(0 ${-scrollY})`); }
    const front = reduced ? 1e9 : scrollY + vh * 0.6;
    if (!force && Math.abs(front - last) < 0.5) return;
    last = front;
    lines.forEach(L => {
      let drawn;
      if (front <= L.tr[0]) drawn = 0;
      else if (front >= L.tr[L.tr.length - 1]) drawn = L.total;
      else {
        let k = 0;
        while (k < L.segs.length - 1 && front >= L.tr[k + 1]) k++;
        drawn = L.cum[k] + L.segs[k] * clamp((front - L.tr[k]) / (L.tr[k + 1] - L.tr[k]));
      }
      if (Math.abs(drawn - L.drawn) < 0.3 && !force) return;
      L.drawn = drawn;
      const off = String(L.total - drawn);
      L.els.forEach(el => { el.style.strokeDashoffset = off; });
    });
    if (cap) cap.style.opacity = lines[0].drawn > 0 ? '1' : '0';
    if (valve) valve.classList.toggle('is-on', lines[0].drawn > lines[0].total * 0.97);
  }
  return { layout, update };
})();

/* ------------------------------------------------------------------ contact: lines */
const Contact = (() => {
  const sec = $('.contact'), canvas = $('.contact__gl');
  const g = makeGL(canvas, LINES_FS);
  let vis = !hasIO, heat = 0, mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, on = 0, boost = 0;
  if (sec && hasIO) new IntersectionObserver(es => es.forEach(en => { vis = en.isIntersecting; }), { rootMargin: '120px 0px' }).observe(sec);
  if (sec) {
    sec.addEventListener('pointerover', e => { boost = e.target.closest && e.target.closest('a,button') ? 0.3 : 0; });
    sec.addEventListener('pointerleave', () => { boost = 0; });
  }
  return {
    layout() { if (g) g.resize(Math.min(1, 1.5 / Math.min(window.devicePixelRatio || 1, 2))); },
    update(dt, t) {
      if (sec && !reduced) {
        const rc = sec.getBoundingClientRect();
        if (rc.top < vh * 1.2) {
          const cv = (1 - easeOut3(clamp((vh - rc.top) / (vh * 0.85)))).toFixed(4);
          if (cv !== sec._cv) { sec._cv = cv; sec.style.setProperty('--cv', cv); }
        }
      }
      if (!g || !vis) return;
      const r = sec.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh * 0.9));
      heat = damp(heat, 0.15 + 0.85 * p + boost, 2.2, dt);
      const inside = pointer.active && pointer.y >= r.top && pointer.y <= r.bottom;
      if (inside) { tx = (pointer.x - r.left) / r.width; ty = 1 - (pointer.y - r.top) / r.height; }
      mx = damp(mx, tx, 6, dt); my = damp(my, ty, 6, dt);
      on = damp(on, inside ? 1 : 0, 3, dt);
      g.u2('uRes', g.w, g.h);
      g.u1('uTime', reduced ? 4 : t);
      g.u2('uMouse', mx, my);
      g.u1('uMouseOn', on);
      g.u1('uHeat', Math.min(1.2, heat));
      g.u1('uDpr', g.dpr);
      g.u3('uBg', C.night);
      g.u3('uLine', C.nightLine);
      g.u3('uHot', C.signal);
      g.draw();
    }
  };
})();

/* ------------------------------------------------------------------ footer wordmark: letters narrow near the pointer */
const Mark = (() => {
  const mark = $('.foot__mark');
  if (!mark || reduced) return { update() {} };
  const L = $$('span', mark), cur = L.map(() => 0), last = L.map(() => '');
  let vis = !hasIO;
  if (hasIO) new IntersectionObserver(es => es.forEach(en => { vis = en.isIntersecting; })).observe(mark);
  return {
    update(dt, t) {
      if (!vis) return;
      const r = mark.getBoundingClientRect();
      for (let i = 0; i < L.length; i++) {
        let target;
        if (fine) {
          const cx = r.left + r.width * (i + 0.5) / L.length, cy = r.top + r.height / 2;
          const d = Math.hypot(pointer.x - cx, (pointer.y - cy) * 1.2);
          target = pointer.active ? clamp(1 - d / (r.width * 0.3)) : 0;
        } else target = 0.3 + 0.3 * Math.sin(t * 1.3 - i * 0.8);
        cur[i] = damp(cur[i], target, 7, dt);
        const w = (100 - 25 * cur[i]).toFixed(1), gw = (700 - 260 * cur[i]).toFixed(0), key = w + '/' + gw;
        if (key !== last[i]) { last[i] = key; L[i].style.setProperty('--w', w); L[i].style.setProperty('--g', gw); }
      }
    }
  };
})();

/* ------------------------------------------------------------------ nav + menu */
const Nav = (() => {
  const nav = $('[data-nav]'), links = $$('[data-link]');
  let last = 0, hidden = false, solid = false;
  if (hasIO) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) links.forEach(l => l.classList.toggle('is-active', l.dataset.link === en.target.id));
    }), { rootMargin: '-48% 0px -51% 0px' });
    $$('main > section').forEach(s => io.observe(s));
  }
  return {
    update(y) {
      const dy = y - last; last = y;
      if (!menuOpen) {
        if (!hidden && y > vh * 0.9 && dy > 1.5) { hidden = true; nav.classList.add('is-hidden'); }
        else if (hidden && (dy < -1.5 || y < vh * 0.5)) { hidden = false; nav.classList.remove('is-hidden'); }
      }
      const s = y > vh * 0.8;
      if (s !== solid) { solid = s; nav.classList.toggle('is-solid', s); }
    },
    show() { hidden = false; nav.classList.remove('is-hidden'); }
  };
})();

const burger = $('.nav__burger'), menu = $('#menu');
function setMenu(open) {
  menuOpen = open;
  doc.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  $('.nav__burger-t', burger).textContent = open ? 'Închide' : 'Meniu';
  menu.setAttribute('aria-hidden', String(!open));
  if (open) { menu.removeAttribute('inert'); Nav.show(); } else menu.setAttribute('inert', '');
  Smooth.lock(open);
}
if (burger && menu) burger.addEventListener('click', () => setMenu(!menuOpen));
$$('[data-dd]').forEach(dd => {
  const b = $('.dd__btn', dd);
  b.addEventListener('click', e => { e.stopPropagation(); const o = !dd.classList.contains('is-open'); dd.classList.toggle('is-open', o); b.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('click', e => { if (!dd.contains(e.target)) { dd.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') { dd.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
});
addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) { setMenu(false); burger.focus(); } });

document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute('href').slice(1));
  const target = id ? document.getElementById(id) : null;
  if (!target) return;
  e.preventDefault();
  if (menuOpen) setMenu(false);
  Smooth.to(id === 'top' || id === 'main' ? 0 : target.getBoundingClientRect().top + window.scrollY);
  if (id === 'main') { target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
});

/* ------------------------------------------------------------------ magnetic buttons */
const Magnet = (() => {
  const items = [];
  function bind(el) {
    if (!fine || reduced || el._mag) return;
    el._mag = true;
    const s = { el, x: 0, y: 0, tx: 0, ty: 0 };
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      s.tx = (e.clientX - (r.left + r.width / 2)) * 0.25;
      s.ty = (e.clientY - (r.top + r.height / 2)) * 0.35;
    });
    el.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; });
    items.push(s);
  }
  return {
    scan() { $$('[data-magnetic]').forEach(bind); },
    update(dt) {
      for (const s of items) {
        if (s.tx === 0 && s.ty === 0 && Math.abs(s.x) < 0.05 && Math.abs(s.y) < 0.05) {
          if (s.x !== 0 || s.y !== 0) { s.x = 0; s.y = 0; s.el.style.transform = ''; }
          continue;
        }
        s.x = damp(s.x, s.tx, 9, dt); s.y = damp(s.y, s.ty, 9, dt);
        s.el.style.transform = `translate3d(${s.x.toFixed(2)}px,${s.y.toFixed(2)}px,0)`;
      }
    }
  };
})();

/* ------------------------------------------------------------------ reveals */
function initReveals() {
  $$('.split').forEach(splitWords);
  const els = $$('[data-reveal], .split');
  if (!hasIO || reduced) { els.forEach(el => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach(el => io.observe(el));
}

/* ------------------------------------------------------------------ layout + loop */
function layoutAll() {
  Hero.layout();
  Services.layout();
  Marquee.layout();
  Process.layout();
  Contact.layout();
  Flow.layout();
}
let rT = 0;
addEventListener('resize', () => {
  clearTimeout(rT);
  rT = setTimeout(() => {
    const widthChanged = innerWidth !== vw;
    vw = innerWidth; vh = innerHeight;
    /* touch, height-only resize = the address bar; the hero stage is sized in svh and does not change */
    if (widthChanged || fine) layoutAll(); else Contact.layout();
  }, 140);
});

let prev = 0, time = 0;
function frame(now) {
  const dt = clamp((now - prev) / 1000, 0.001, 0.05);
  prev = now; time += dt;
  try {
    Smooth.update(dt);
    const y = Smooth.y, vel = Smooth.vel;
    Nav.update(y);
    Hero.update(dt, time);
    Words.update();
    Segs.update();
    Services.update();
    Process.update();
    Calc.update();
    Gallery.update();
    Flow.update();
    Contact.update(dt, time);
    Mark.update(dt, time);
    Magnet.update(dt);
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ boot */
$$('[data-chars]').forEach(splitChars);
fillFields();
initCounters();
initReveals();
Magnet.scan();

function boot() {
  if (window.__ancosBoot) return;
  window.__ancosBoot = true;
  layoutAll();
  requestAnimationFrame(t => { prev = t; requestAnimationFrame(frame); });
  Hero.start();
  doc.classList.remove('is-intro');
  if ('ResizeObserver' in window) {
    let t = 0, lastH = 0;
    new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => { const h = document.documentElement.scrollHeight; if (h === lastH) return; lastH = h; Process.layout(); Flow.layout(); }, 160);
    }).observe(document.body);
  }
}
const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
Promise.race([fontsReady, new Promise(r => setTimeout(r, 1200))]).then(boot, boot);
})();
