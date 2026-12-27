// The agent run, told with paper. The river photograph turns out to be 175 sheets;
// they turn over into the annual report, and one row of page 141 becomes the answer.
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const mix = (a, b, t) => a + (b - a) * t;
const N = 175, HIT = 140, R = 1.294;                    // letter-size sheets; page 141
const INK = '21,36,31', ACC = '#1d5a62', SANS = 'Geist, system-ui, sans-serif', COND = '"League Gothic", "Arial Narrow", sans-serif';
export const T0 = 5.15, END = 10.35;

// Assets side of the consolidated balance sheet, page 141, in millions of dollars (Form 10-K, fiscal 2026)
const ROWS = [['Current assets:'], ['Cash and cash equivalents', '10,605', '8,589', 1], ['Marketable securities', '51,951', '34,621', 1], ['Accounts receivable, net', '38,466', '23,065', 1], ['Inventories', '21,403', '10,080', 1], ['Prepaid expenses and other current assets', '3,180', '3,771', 1], ['Total current assets', '125,605', '80,126', 2], ['Property and equipment, net', '10,383', '6,283'], ['Operating lease assets', '2,867', '1,793'], ['Goodwill', '20,832', '5,188'], ['Intangible assets, net', '3,306', '807'], ['Deferred income tax assets', '13,258', '10,979'], ['Non-marketable equity securities', '22,251', '3,387'], ['Other assets', '8,301', '3,038'], ['Total assets', '206,803', '111,601', 3]];
const Y0 = 330, DY = 56, TOT = Y0 + 14 * DY + 14, C1 = 728, C2 = 908;

let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const J = Array.from({ length: 260 }, () => [rnd(), rnd(), rnd(), rnd()]);

// Small sheets, drawn once: running text, tables and charts at a size where only the layout reads
function thumb(k) {
  const c = document.createElement('canvas'); c.width = 200; c.height = 259; const g = c.getContext('2d');
  g.fillStyle = '#fdfefd'; g.fillRect(0, 0, 200, 259); let y = 20; const line = (x, w, a = .34, h = 2) => { g.fillStyle = `rgba(${INK},${a})`; g.fillRect(x, y, w, h); };
  const para = n => { for (let i = 0; i < n && y < 238; i++) { line(20, i === n - 1 ? 60 + rnd() * 70 : 152 + rnd() * 8); y += 5.4; } y += 6; };
  const table = n => { for (let i = 0; i < n && y < 238; i++) { const b = i === n - 1; line(20, 44 + rnd() * 42, b ? .6 : .34); line(128, 18, b ? .6 : .34); line(160, 20, b ? .6 : .34); y += 7.4; } y += 7; };
  const bars = () => { const h = 54; for (let i = 0; i < 7; i++) { const v = 10 + (i / 6) ** 2 * 36 + rnd() * 6; g.fillStyle = i === 6 ? 'rgba(29,90,98,.75)' : 'rgba(29,90,98,.32)'; g.fillRect(26 + i * 22, y + h - v, 13, v); } y += h + 3; line(20, 160, .4, 1); y += 12; };
  if (k % 3 === 0) { line(20, 78, .72, 4); y += 13; }
  [[para, 7, para, 9, para, 8, para, 9], [para, 5, table, 13, para, 8], [para, 4, bars, 0, para, 9, para, 8], [table, 9, para, 5, table, 11], [para, 11, para, 10, para, 12], [para, 3, table, 22, para, 3]][k % 6].reduce((f, x) => typeof f === 'function' ? (f(x), 0) : x, 0);
  return c;
}

export function createPages(canvas, reed, snapshot) {
  const g = canvas.getContext('2d'); let W = 0, H = 0, D = 1, A = null, B = null, snap = null, thumbs = null, tone = null;
  const sh = document.createElement('canvas'); sh.width = 160; sh.height = 200; { const s = sh.getContext('2d'); s.shadowColor = 'rgba(28,56,50,1)'; s.shadowBlur = 26; s.shadowOffsetX = 400; s.fillRect(30 - 400, 30, 100, 140); }
  const shadow = (x, y, w, h, a, off) => { g.globalAlpha *= a; g.drawImage(sh, x - w * .3 + off * .4, y - h * .2143 + off, w * 1.6, h * 1.4286); };
  function grid(w, h, x0, y0, n) { const cols = Math.max(4, Math.round(Math.sqrt(n * w / h / .80))), rows = Math.ceil(n / cols); return { cols, rows, cw: w / cols, ch: h / rows, x0, y0 }; }
  function size(w, h) {
    W = w; H = h; D = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(w * D); canvas.height = Math.round(h * D); snap = null;
    A = grid(W, H, 0, 0, N); const wide = W / H > 1.1;
    const r = wide ? { x: W * .43, y: H * .13, w: W * .53, h: H * .79 } : { x: W * .05, y: 74, w: W * .9, h: H * .50 }; B = grid(r.w, r.h, r.x, r.y, N); B.pw = Math.min(B.cw * .80, B.ch * .86 / R);
    // where page 141 comes to rest, then where it leans in for the row
    const ph = wide ? Math.min(H * .84, W * .47 * R) : Math.min(H * .53, W * .9 * R), pw = ph / R; B.page = { w: pw, x: wide ? W * .695 - pw / 2 : (W - pw) / 2, y: wide ? (H - ph) / 2 + 22 : 70 };
  }
  const text = (s, x, y, px, a, wgt = 400, al = 'left', col) => { g.font = `${wgt} ${px}px ${SANS}`; g.textAlign = al; g.fillStyle = col || `rgba(${INK},${a})`; if (col) g.globalAlpha = a; g.fillText(s, x, y); g.globalAlpha = 1; };

  // page 141, in a 1000 x 1294 space
  function sheet(p, w) {
    const q = w < 480 ? 1.38 : 1, keep = ss(7.95, 8.35, p), work = io(cl((p - 8.42) / .55)), only = 1 - keep, head = 1 - ss(8.35, 8.65, p);
    if (head > 0) { text('Consolidated Balance Sheets', 92, 152, 44, .95 * head, 600); text('In millions of dollars', 92, 196, 26, .6 * head); text('Jan 25, 2026', C1, 264, 25, .8 * head, 500, 'right'); text('Jan 26, 2025', C2, 264, 25, .8 * head, 500, 'right'); g.fillStyle = `rgba(${INK},${.5 * head})`; g.fillRect(92, 284, C2 - 92, 1.6); }
    if (only > .01) ROWS.forEach((r, i) => { if (i === 14) return; const y = Y0 + i * DY, k = cl(only * 2.2 - (14 - i) * .085), b = r[3] === 2; if (k <= 0) return; if (b) { g.fillStyle = `rgba(${INK},${.4 * k})`; g.fillRect(620, y - 34, C2 - 620, 1.4); }
      text(r[0], 92 + (r[3] === 1 ? 26 : 0), y, 25, .82 * k, b ? 600 : 400); if (r[1]) { text(r[1], C1, y, 27, .9 * k, b ? 600 : 400, 'right'); text(r[2], C2, y, 27, .9 * k, b ? 600 : 400, 'right'); } });
    // the row that matters, marked by hand
    const mk = ss(7.72, 8.0, p) * (1 - ss(8.42, 8.7, p)); if (mk > 0) { g.globalAlpha = Math.min(1, mk * 3) * .8; g.fillStyle = '#bfe0da'; g.beginPath(); const x1 = mix(74, 930, ss(7.72, 8.0, p)); g.moveTo(74, TOT - 39); g.lineTo(x1, TOT - 43); g.lineTo(x1 + 5, TOT + 15); g.lineTo(77, TOT + 18); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = `rgba(${INK},${.6 * head})`; g.fillRect(620, TOT - 46, C2 - 620, 1.6);
    text('Total assets', 92, TOT, 29, .96 * (1 - ss(8.4, 8.6, p)), 600);
    // the two figures walk out of the table and become a sum
    const fx = (x, y, X, Y, d) => { const k = io(cl((work - d) / (1 - d))); return [mix(x, X, k), mix(y, Y, k) - Math.sin(k * Math.PI) * 40, mix(29, 118, k)]; };
    const a = fx(C1, TOT, 905, 300, 0), b = fx(C2, TOT, 905, 452, .16); text('206,803', a[0], a[1], a[2], .97, 600, 'right'); text('111,601', b[0], b[1], b[2], .97, 600, 'right');
    const l = ss(8.82, 8.98, p), res = ss(8.96, 9.14, p), pc = ss(9.12, 9.36, p);
    if (l > 0) { text('Jan 2026', 95, 286, 30 * q, .72 * l); text('Jan 2025', 95, 438, 30 * q, .72 * l); text('\u2212', 408, 446, 92, .8 * l, 400); g.fillStyle = `rgba(${INK},${.75 * l})`; g.fillRect(905 - 810 * l, 506, 810 * l, 3); }
    if (res > 0) { g.save(); g.beginPath(); g.rect(90, 530, 830 * res, 150); g.clip(); text('Increase', 95, 634, 30 * q, .72); text('95,202', 905, 650, 118, .97, 600, 'right'); g.restore(); }
    if (pc > 0) { text('95,202 \u00f7 111,601', 95, 778, 30 * q, .72 * pc); g.globalAlpha = pc; g.fillStyle = ACC; g.textAlign = 'left'; g.font = `400 372px ${COND}`; g.save(); g.beginPath(); g.rect(40, 800, 940, 400); g.clip(); g.fillText('+85.3%', 90, 1118 + (1 - pc) * 130); g.restore(); g.globalAlpha = 1; }
    // each figure is held against its source again before it is said out loud
    [[300, 9.42], [452, 9.52], [650, 9.62]].forEach(([y, t], i) => { const k = ss(t, t + .14, p); if (k <= 0) return; g.strokeStyle = ACC; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const cx = 932, cy = y - 36; g.moveTo(cx, cy); const z = Math.min(1, k * 2.4); g.lineTo(cx + 13 * z, cy + 15 * z); if (k > .42) { const s = (k - .42) / .58; g.lineTo(cx + 13 + 27 * s, cy + 15 - 38 * s); } g.stroke(); });
    const src = ss(9.42, 9.6, p); if (src > 0) { text('page 141, total assets', 95, 328, 24 * q, .66 * src); text('page 141, total assets', 95, 480, 24 * q, .66 * src); text('matches the calculator', 95, 676, 24 * q, .66 * src); }
    const n = cl(1 - ss(8.35, 8.6, p)); if (n > 0) text('141', 500, 1240, 24, .6 * n, 400, 'center');
  }

  function draw(p, tm) {
    if (!snap) { snap = document.createElement('canvas'); snap.width = canvas.width; snap.height = canvas.height; snapshot(snap); thumbs = thumbs || Array.from({ length: 18 }, (_, i) => thumb(i)); }
    g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; const leave = ss(9.98, END, p);
    if (!tone) { tone = g.createLinearGradient(0, 0, W * .8, H); tone.addColorStop(0, '#edf4f0'); tone.addColorStop(1, '#dbe7e1'); }
    g.fillStyle = '#f4f8f6'; g.fillRect(0, 0, W, H); g.globalAlpha = 1 - leave; g.fillStyle = tone; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    const gather = p => io(cl((p - 5.42) / .72)), go = gather(p), scan = cl((p - 6.62) / .5) * 1.35, dive = io(cl((p - 7.02) / .62)), px = B.page;
    const hc = [B.x0 + (HIT % B.cols + .5) * B.cw, B.y0 + (Math.floor(HIT / B.cols) + .5) * B.ch], total = A.cols * A.rows;
    if (dive < .995) for (let i = 0; i < total; i++) {
      if (i === HIT) continue; const c = i % A.cols, r = Math.floor(i / A.cols), j = J[i % 260], real = i < N;
      const wave = ((c + .5) / A.cols * .62 + (1 - (r + .5) / A.rows) * .38) * .30 + j[0] * .05, k = cl((p - T0 - .02 - wave) / .26), open = ss(T0, T0 + .30, p), e = real ? io(cl((go * 1.25 - j[1] * .25))) : 0;
      const pwA = Math.min(A.cw, A.ch / R) * .84, w0 = mix(A.cw, mix(A.cw * .965, pwA, ss(.3, 1, k)), open), h0 = mix(A.ch, mix(A.ch * .965, pwA * R, ss(.3, 1, k)), open);
      let x = mix((c + .5) * A.cw, B.x0 + (i % B.cols + .5) * B.cw, e), y = mix((r + .5) * A.ch, B.y0 + (Math.floor(i / B.cols) + .5) * B.ch, e), w = mix(w0, B.pw, e), h = mix(h0, B.pw * R, e), al = real ? 1 : 1 - ss(.2, .8, k), rot = Math.sin(e * Math.PI) * (j[2] - .5) * .5;
      y -= Math.sin(e * Math.PI) * 26 * j[3];
      const s = ss(0, .22, scan - (i % B.cols / B.cols * .8 + j[2] * .25)); if (real) { al *= 1 - s * .70; w *= 1 - s * .05; h *= 1 - s * .05; }
      if (dive > 0) { const dx = x - hc[0], dy = y - hc[1], q = 1 + dive * 2.6; x = hc[0] + dx * q; y = hc[1] + dy * q; w *= 1 + dive * 1.2; h *= 1 + dive * 1.2; al *= 1 - ss(.0, .34, dive); }
      if (al < .01) continue; const f = Math.cos(k * Math.PI), sx = Math.max(.015, Math.abs(f)), front = f > 0, lift = Math.sin(k * Math.PI);
      g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.globalAlpha = al; if (open > .05) { g.save(); g.globalAlpha = al; shadow(-w * sx / 2, -h / 2, w * sx, h, .30 * open * (1 - .3 * s), 2 + lift * 7 + Math.sin(e * Math.PI) * 8); g.restore(); }
      g.scale(sx, 1); if (front) g.drawImage(snap, c * A.cw * D, r * A.ch * D, A.cw * D, A.ch * D, -w / 2 - (open ? 0 : .3), -h / 2 - (open ? 0 : .3), w + (open ? 0 : .6), h + (open ? 0 : .6)); else g.drawImage(thumbs[(i * 7 + (i >> 3)) % 18], -w / 2, -h / 2, w, h);
      if (lift > .02) { g.globalAlpha = al * lift * .28; g.fillStyle = front ? '#0f2420' : '#7f9a92'; g.fillRect(-w / 2, -h / 2, w, h); } g.restore();
    }
    { // page 141 makes the same journey, then keeps coming
      const c = HIT % A.cols, r = Math.floor(HIT / A.cols), wave = ((c + .5) / A.cols * .62 + (1 - (r + .5) / A.rows) * .38) * .30 + .02, k = cl((p - T0 - .02 - wave) / .26), open = ss(T0, T0 + .30, p), pwA = Math.min(A.cw, A.ch / R) * .84, f = Math.cos(k * Math.PI), sx = Math.max(.015, Math.abs(f)), rise = ss(6.7, 7.05, p);
      let w = mix(mix(A.cw, mix(A.cw * .965, pwA, ss(.3, 1, k)), open), B.pw * (1 + rise * .55), go), h = mix(mix(A.ch, mix(A.ch * .965, pwA * R, ss(.3, 1, k)), open), B.pw * R * (1 + rise * .55), go), x = mix((c + .5) * A.cw, hc[0], go), y = mix((r + .5) * A.ch, hc[1], go);
      w = mix(w, px.w, dive); h = mix(h, px.w * R, dive); x = mix(x, px.x + px.w / 2, dive); y = mix(y, px.y + px.w * R / 2, dive) - leave * H * 1.15;
      g.save(); g.translate(x, y); g.rotate(Math.sin(dive * Math.PI) * -.035); g.save(); shadow(-w * sx / 2, -h / 2, w * sx, h, .34 * open, 2 + rise * 5 + dive * 14); g.restore(); g.scale(sx, 1);
      if (f > 0) g.drawImage(snap, c * A.cw * D, r * A.ch * D, A.cw * D, A.ch * D, -w / 2, -h / 2, w, h);
      else { const gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f7faf8'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h); { g.translate(-w / 2, -h / 2); g.scale(w / 1000, h / 1294); sheet(p, w); } }
      g.restore();
    }
    // reeds from the last photograph of the day, as a shadow across the desk
    const rs = ss(5.7, 6.5, p) * (1 - leave); if (rs > 0 && reed) { g.globalCompositeOperation = 'multiply'; for (const [x, y, s, r, ph, a] of [[.985, 1.04, .98, .10, 0, .17], [.60, 1.10, .70, -.02, 1.7, .13], [1.10, .78, .62, .20, 3.1, .12]]) { const hh = H * s, ww = hh * reed.width / reed.height; g.save(); g.globalAlpha = a * rs; g.translate(W * x, H * y); g.rotate(r + Math.sin(tm * .55 + ph) * .014 + Math.sin(tm * .23 + ph * 2) * .012); g.drawImage(reed, -ww, -hh, ww, hh); g.restore(); } g.globalCompositeOperation = 'source-over'; }
  }
  return { size, draw };
}
