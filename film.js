// The opening film: one continuous camera move, driven by scroll.
// Photos become 2.5D scenes through depth maps; pages.js then turns the river into a report.
import * as T from './lib/three.module.min.js';
import { createPages, T0, END } from './pages.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const film = $('#film'), stage = $('#stage'), canvas = $('#gl'), paper = $('#paper'), shade = $('.shade'), nav = $('#nav'), root = document.documentElement;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
/* ---------- chapters (plain DOM, so they stay readable and selectable) ---------- */
const chapters = $$('.ch').map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, on: null }));
function drawText(p) {
  for (const c of chapters) {
    const i = c.a <= 0 ? 1 : ss(c.a, c.a + .28, p), o = ss(c.b - .26, c.b, p), v = i * (1 - o);
    c.el.style.opacity = v.toFixed(3);
    c.el.style.transform = `translate3d(0,${((1 - i) * 46 - o * 46).toFixed(1)}px,0)`;
    const on = v > .02; if (on !== c.on) { c.on = on; c.el.style.visibility = on ? 'visible' : 'hidden'; }
  }
}

export async function start() {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!gl.capabilities.isWebGL2) throw Error('webgl2');
  gl.autoClear = false;

  const L = new T.TextureLoader(), load = (u, o = {}) => L.loadAsync('media/' + u).then(t => {
    t.flipY = false; t.generateMipmaps = !!o.mip; t.minFilter = o.mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
    if (o.rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (o.srgb) t.colorSpace = T.SRGBColorSpace; return t;
  });
  const names = ['p6861', 'p6556', 'p8678', 'p8673'];
  const [noise, a, ad, reed] = await Promise.all([
    load('noise.png', { rep: 1, mip: 1 }), load('p6861.jpg', { mip: 1 }), load('p6861_d.jpg'),
    new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'media/reeds.png'; }),
    ...['80px "League Gothic"', '400 20px Geist', '600 20px Geist'].map(x => document.fonts.load(x))]);
  const img = [a, a, a, a], dep = [ad, ad, ad, ad];
  names.slice(1).forEach((n, i) => {   // the rest arrive while the hero is on screen
    load(n + '.jpg', { mip: 1 }).then(t => { img[i + 1] = t; dirty = true; });
    load(n + '_d.jpg').then(t => { dep[i + 1] = t; dirty = true; });
  });

  /* ---------- photo scenes ---------- */
  // horizon (yh) and focus (fx) of each photo, measured from its top left
  const S = [{ yh: .50, fx: .46 }, { yh: .40, fx: .50 }, { yh: .565, fx: .47 }, { yh: .435, fx: .52 }];
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.PlaneGeometry(2, 2);
  const vs = 'varying vec2 s;void main(){s=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}';
  const full = (fs, u, o = {}) => { const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o }); const sc = new T.Scene(); const q = new T.Mesh(quad, m); q.frustumCulled = false; sc.add(q); return { sc, u }; };
  const v2 = () => ({ value: new T.Vector2() }), v3 = (...c) => ({ value: new T.Vector3(...c) }), v4 = () => ({ value: new T.Vector4() }), f = (x = 0) => ({ value: x });

  const bg = full(`
    varying vec2 s; uniform sampler2D iA,dA,iB,dB,nz; uniform vec4 rA,rB; uniform vec2 cA,cB,sh; uniform float tA,tB,m,asp,blur,dawn,dk; uniform vec3 gA,gB;
    vec3 shot(sampler2D im,sampler2D dp,vec4 r,vec2 c,float t,out float dd){
      vec2 p=r.xy+s*r.zw,q=p; float st=1./26.,l=1.;
      for(int i=0;i<=26;i++){ l=1.-float(i)*st; q=c+(p-c)*(1.-t*l)+sh*l; if(textureLod(dp,q,0.).r>=l) break; }
      float a=l,b=min(1.,l+st);
      for(int i=0;i<4;i++){ float h=(a+b)*.5; q=c+(p-c)*(1.-t*h)+sh*h; if(textureLod(dp,q,0.).r>=h) a=h; else b=h; }
      q=c+(p-c)*(1.-t*a)+sh*a; dd=a;
      vec3 k=textureLod(im,q,0.).rgb;
      if(blur>.01){ vec3 o=vec3(0.); float ro=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283; for(int i=0;i<26;i++){ float fi=float(i),rr=sqrt((fi+.5)/26.)*.021*blur,an=fi*2.39996+ro*.35; o+=textureLod(im,q+vec2(cos(an),sin(an)*1.33)*rr,2.2*blur).rgb; } k=mix(k,o/26.*1.06,min(1.,blur*3.)); }
      else { vec2 e=vec2(1./1600.,1./1200.)*.9; vec3 o=textureLod(im,q+vec2(e.x,0.),0.).rgb+textureLod(im,q-vec2(e.x,0.),0.).rgb+textureLod(im,q+vec2(0.,e.y),0.).rgb+textureLod(im,q-vec2(0.,e.y),0.).rgb; k=clamp(k+(k-o*.25)*.75,0.,1.); }
      return k; }
    void main(){
      float da=0.,db=0.; vec3 k=vec3(0.);
      if(m<1.){ k=shot(iA,dA,rA,cA,tA,da)*gA;
        if(dawn>0.){ float g=dot(k,vec3(.3,.55,.15)); vec3 w=mix(vec3(g),k,.42);
          vec3 tint=mix(vec3(.74,.60,.72),vec3(1.30,.88,.66),smoothstep(-.05,.62,s.y)*(1.-.45*smoothstep(.55,1.,s.y)));
          w=w*tint*.92+vec3(.05,.022,.04); vec2 su=(s-vec2(.66,.30))*vec2(asp,1.); float r=length(su);
          w+=vec3(1.,.62,.30)*(.55*exp(-r*r*9.)+.20*exp(-r*1.9))*(1.-da*.8);
          k=mix(k,w,dawn);} }
      if(m>0.){ vec3 j=shot(iB,dB,rB,cB,tB,db)*gB; vec2 z=(s-vec2(.5,.45))*vec2(asp,1.);
        float n=texture2D(nz,z*.45).r*.55+texture2D(nz,z*1.3+.3).b*.45, r=length(z)*.8+(n-.5)*.75+da*.25;
        float w=smoothstep(0.,.34,m*1.75-r-.12); k=mix(k,j,w); float hz=w*(1.-w)*4.; k=mix(k,vec3(.95,.96,.95),hz*.55); }
      k*=1.-dk*smoothstep(.42,1.,s.y)*.62; float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); k+=(gr-.5)*.018;
      gl_FragColor=vec4(k,1.); }`,
    { iA: { value: a }, dA: { value: ad }, iB: { value: a }, dB: { value: ad }, nz: { value: noise }, rA: v4(), rB: v4(), cA: v2(), cB: v2(), sh: v2(), tA: f(), tB: f(), m: f(), asp: f(1), blur: f(), dawn: f(1), dk: f(), gA: v3(1, 1, 1), gB: v3(1, 1, 1) });

  /* ---------- cloud layers we fly through ---------- */
  const cloudU = () => ({ nz: { value: noise }, asp: f(1), trav: f(), cov: f(), low: f(), lo: f(0), hi: f(1), lit: v3(1, 1, 1), shd: v3(1, 1, 1), drift: f(), veil: f(), dk: f(), veilC: v3(1, 1, 1) });
  const cloudFS = `
    varying vec2 s; uniform sampler2D nz; uniform float asp,trav,cov,low,lo,hi,drift,veil,dk; uniform vec3 lit,shd,veilC;
    float den(vec2 u){ return texture2D(nz,u).b*.80+texture2D(nz,u*1.7+.17).g*.20; }
    void main(){ vec2 p=(s-vec2(.5,.42))*vec2(asp,1.); vec3 c=vec3(0.); float A=0.; const float N=8.; float fr=fract(trav),fl=floor(trav);
      for(float j=0.;j<N;j++){ float z=(N-j-fr)/N; if(z<=0.||z>1.) continue; float rk=1.-z; if(rk<lo||rk>=hi) continue;
        float id=fl+(N-j); vec2 off=fract(vec2(id*.3719,id*.6173))*7.; vec2 u=p*(z*.40+.11)+off+vec2(drift*(.3+z),0.);
        float yb=mix(0.,(s.y-.5)*1.15,low); float d=den(u); float e=1.-(cov+yb*.8)*.95; float al=smoothstep(e,e+.30,d);
        float d2=den(u+vec2(.016,-.034)); float li=clamp(.56+(d-d2)*4.2-(d-.55)*.45,0.,1.);
        al*=smoothstep(1.,.86,z)*smoothstep(.02,.22,z)*.95; vec3 k=mix(shd,lit,li); k=mix(k,mix(shd,lit,.6),z*.35);
        c=mix(c,k,al/(al+A*(1.-al)+1e-4)); A=al+A*(1.-al); }
      c*=1.-dk*smoothstep(.42,1.,s.y)*.62; float v=clamp(veil,0.,1.); c=mix(c,veilC,v/(v+A*(1.-v)+1e-4)); A=v+A*(1.-v); gl_FragColor=vec4(c,A); }`;
  const back = full(cloudFS, cloudU(), { transparent: true }), front = full(cloudFS, cloudU(), { transparent: true });

  /* ---------- the headline, hung between the cloud layers ---------- */
  const tc = document.createElement('canvas'), tt = new T.CanvasTexture(tc); tt.flipY = false; tt.generateMipmaps = false; tt.minFilter = T.LinearFilter;
  const title = full(`varying vec2 s;uniform sampler2D t;uniform float z,o;uniform vec2 c;void main(){vec2 q=c+(s-c)/z;float a=(q.x<0.||q.y<0.||q.x>1.||q.y>1.)?0.:texture2D(t,q).a;gl_FragColor=vec4(1.,.985,.96,a*o);}`, { t: { value: tt }, z: f(1), o: f(1), c: { value: new T.Vector2(.5, .5) } }, { transparent: true });
  function paintTitle(w, h, d) {
    tc.width = w * d; tc.height = h * d; const g = tc.getContext('2d'), b = stage.getBoundingClientRect(); g.scale(d, d);
    let y0 = 1e9, y1 = 0; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    for (const l of $$('#title span')) { const cs = getComputedStyle(l), fs = parseFloat(cs.fontSize), host = l.closest('.ch'), tr = host.style.transform; host.style.transform = 'none'; const r = l.getBoundingClientRect(); host.style.transform = tr;
      g.font = `${fs}px "League Gothic"`; if ('letterSpacing' in g) g.letterSpacing = cs.letterSpacing; const mt = g.measureText('H'); const base = r.top - b.top + (r.height + mt.actualBoundingBoxAscent) / 2; g.fillText(l.textContent.toUpperCase(), r.left - b.left, base); y0 = Math.min(y0, base - fs * .7); y1 = Math.max(y1, base); }
    title.u.c.value.set(.5, (y0 + y1) / 2 / h); tt.dispose(); tt.needsUpdate = true;
  }

  /* ---------- sizes ---------- */
  let w = 0, h = 0, dpr = 1, quality = 1, dirty = true, lastW = 0;
  function size() { const r = stage.getBoundingClientRect(); w = r.width; h = r.height; dpr = Math.min(devicePixelRatio || 1, 1.75) * quality; gl.setPixelRatio(dpr); gl.setSize(w, h, false); for (const o of [bg, back, front]) o.u.asp.value = w / h; paintTitle(w, h, Math.min(devicePixelRatio || 1, 2)); pages.size(w, h); dirty = true; }
  const view = (i, hs, zoom, r, c, xs = .5) => { const o = S[i], A = 4 / 3, asp = w / h; const v = Math.min(1, A / asp, o.yh / hs, (1 - o.yh) / (1 - hs)) / zoom, u = v * asp / A; r.value.set(cl(o.fx - u * xs, 0, 1 - u), o.yh - hs * v, u, v); c.value.set(o.fx, o.yh); };

  /* ---------- one frame of the film at progress p ---------- */
  const mx = { x: 0, y: 0, tx: 0, ty: 0 };
  function landscape(p, tm, still) {
    const B = bg.u, asp = w / h;
    // which two photographs are in play
    const m1 = ss(1.25, 1.62, p), m2 = ss(2.72, 3.12, p), m3 = ss(4.12, 4.52, p);
    const i = p < 2.4 ? 0 : p < 3.7 ? 1 : 2, m = [m1, m2, m3][i];
    const push = [mix(0, .30, cl(p / 1.6)), mix(.02, .50, cl((p - 1.2) / 1.95)), mix(.0, .62, cl((p - 2.7) / 1.85)), mix(0, .16, cl((p - 4.1) / (T0 - 4.1)))];
    const hs = [.56, .36, .47, .40], hand = still ? 0 : 1 - ss(T0 - .35, T0 - .05, p);
    const sets = [[i, 'A'], [Math.min(3, i + 1), 'B']];
    for (const [n, k] of sets) { B['i' + k].value = img[n]; B['d' + k].value = dep[n]; B['t' + k].value = push[n]; view(n, hs[n], n === 3 ? 1.03 : 1.05, B['r' + k], B['c' + k]); }
    B.m.value = m; B.sh.value.set(mx.x * .010 * hand, mx.y * .006 * hand); B.dawn.value = i === 0 ? 1 : 0;
    B.gA.value.set(...[[1, 1, 1], [1.10, 1.02, .90], [1.05, 1.01, .95]][i]); B.gB.value.set(...[[1.10, 1.02, .90], [1.05, 1.01, .95], [1.04, 1.01, .97]][i]);
    B.dk.value = back.u.dk.value = front.u.dk.value = 1 - ss(.85, 1.2, p);
    gl.clear(); gl.render(bg.sc, cam2);

    // clouds: thick at dawn, and a white-out on the way down
    const c1 = p < 1.9 ? 1 - ss(1.42, 1.88, p) : 0;
    if (c1 > 0) {
      const cov = mix(.44, .86, ss(.25, 1.15, p)) * mix(.55, 1, c1), warm = 1 - ss(.9, 1.7, p);
      for (const o of [back, front]) { const u = o.u; u.trav.value = 3.35 + p * 4.2 + tm * .012; u.drift.value = tm * .0035; u.cov.value = cov; u.low.value = 1 - ss(.35, 1.1, p);
        u.lit.value.set(mix(1, 1, warm), mix(.99, .84, warm), mix(.97, .72, warm)); u.shd.value.set(mix(.80, .66, warm), mix(.85, .47, warm), mix(.88, .52, warm)); u.veilC.value.set(mix(.957, .93, warm), mix(.972, .70, warm), mix(.965, .62, warm)); }
      front.u.cov.value = mix(.27, .86, ss(.22, 1.1, p)) * mix(.55, 1, c1);
      back.u.lo.value = 0; back.u.hi.value = .56; front.u.lo.value = .56; front.u.hi.value = 1.01;
      back.u.veil.value = 0; front.u.veil.value = ss(1.0, 1.36, p) * (1 - ss(1.40, 1.70, p)) * .86;
    }
    if (c1 > 0) gl.render(back.sc, cam2);
    if (p < 1.25) { const z = ss(.12, 1.25, p); title.u.z.value = 1 + z * z * 7; title.u.o.value = 1 - ss(.72, 1.12, p); gl.render(title.sc, cam2); }
    if (c1 > 0) gl.render(front.sc, cam2);
  }
  // the river, exactly as it stands when the paper takes over
  const pages = createPages(paper, reed, c => { landscape(T0, 0, true); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); });
  let onPaper = null;
  function frame(p, tm) {
    const now = p > T0; if (now) pages.draw(p, tm); else landscape(p, tm);
    if (now !== onPaper) { paper.style.visibility = now ? 'visible' : 'hidden'; onPaper = now; }
    shade.style.opacity = ss(1.6, 1.95, p) * (1 - ss(T0 - .32, T0 - .04, p));
    nav.classList.toggle('mist', (p > 1.2 && p < 1.78) || p > 5.24); nav.classList.toggle('desk', (p > 5.24 && p < 6.15) || p > 9.96);
    drawText(p);
  }

  /* ---------- loop: only while the film is on screen ---------- */
  let cur = null, live = true, raf = 0, slow = 0, n = 0, pt = 0;
  const target = () => cl(-film.getBoundingClientRect().top / stage.offsetHeight, 0, END);
  function tick(t) {
    raf = 0; if (!live) return; const goal = target(); cur = cur === null ? goal : cur + (goal - cur) * .11; if (Math.abs(goal - cur) < .0004) cur = goal;
    mx.x += (mx.tx - mx.x) * .05; mx.y += (mx.ty - mx.y) * .05;
    const moving = cur !== goal || Math.abs(mx.tx - mx.x) > .002, ambient = cur < 1.9 || (cur > 5.7 && cur < END);
    if (moving || ambient || dirty) { dirty = false; frame(cur, t / 1000);
      const dt = t - pt; if (pt && dt < 250) { slow = slow * .94 + dt * .06; if (++n > 50 && slow > 26 && quality > .5) { quality *= .8; n = 0; slow = 16; size(); } } }
    pt = t; raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (live && !raf) { pt = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { live = e.isIntersecting; kick(); }).observe(film);
  new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (Math.abs(r.width - w) > 1 || Math.abs(r.height - h) > 1) size(); }).observe(stage);
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx.tx = e.clientX / innerWidth * 2 - 1; mx.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  size(); root.classList.add('gl'); frame(target(), 0); kick();
  window.__film = { shot(p, t = 0) { live = false; cancelAnimationFrame(raf); raf = 0; mx.x = mx.y = 0; frame(p, t); }, ready: () => img[3] !== a && dep[3] !== ad && img[1] !== a && img[2] !== a && dep[1] !== ad && dep[2] !== ad };
}
