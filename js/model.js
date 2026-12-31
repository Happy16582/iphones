/*
 * 程序化 iPhone 建模
 * 机身 = 圆角矩形（超椭圆角）轮廓 × 边缘截面(profile) 扫掠；前后盖板为平面填充。
 * 所有几何单位为毫米，整机 group 缩放 0.01 放入场景。
 */
(function () {
  const T = THREE;
  const APPLE_PATH = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';
  window.APPLE_PATH = APPLE_PATH;

  // ---------- 几何工具 ----------
  // r 可为数组：[右上, 左上, 左下, 右下]
  function outline(w, h, r, n, seg) {
    const pts = [], e = 2 / n, rs = Array.isArray(r) ? r : [r, r, r, r];
    const sx = [1, -1, -1, 1], sy = [1, 1, -1, -1];
    for (let ci = 0; ci < 4; ci++) {
      const r = rs[ci], ox = sx[ci] * (w / 2 - r), oy = sy[ci] * (h / 2 - r), a0 = ci * 90;
      for (let i = 0; i <= seg; i++) {
        const a = (a0 + 90 * i / seg) * Math.PI / 180;
        const c = Math.cos(a), s = Math.sin(a);
        const px = ox + r * Math.sign(c) * Math.pow(Math.abs(c), e);
        const py = oy + r * Math.sign(s) * Math.pow(Math.abs(s), e);
        const gx = Math.sign(c) * Math.pow(Math.abs(c), 2 - e), gy = Math.sign(s) * Math.pow(Math.abs(s), 2 - e);
        const l = Math.hypot(gx, gy) || 1;
        pts.push({ x: px, y: py, nx: gx / l, ny: gy / l });
      }
    }
    return pts;
  }
  const inset = (ol, d) => ol.map(p => new T.Vector2(p.x - p.nx * d, p.y - p.ny * d));

  // 四角独立半径的矩形（cx 为中心 x 偏移）：[右上, 左上, 左下, 右下]
  function rrShape4(w, h, rs, cx) {
    const s = new T.Shape(), x = (cx || 0) - w / 2, y = -h / 2, [tr, tl, bl, br] = rs;
    s.moveTo(x + bl, y);
    s.lineTo(x + w - br, y); s.quadraticCurveTo(x + w, y, x + w, y + br);
    s.lineTo(x + w, y + h - tr); s.quadraticCurveTo(x + w, y + h, x + w - tr, y + h);
    s.lineTo(x + tl, y + h); s.quadraticCurveTo(x, y + h, x, y + h - tl);
    s.lineTo(x, y + bl); s.quadraticCurveTo(x, y, x + bl, y);
    return s;
  }

  function rrShape(w, h, rt, rb) {
    rb = rb === undefined ? rt : rb;
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + rb, y);
    s.lineTo(x + w - rb, y); s.quadraticCurveTo(x + w, y, x + w, y + rb);
    s.lineTo(x + w, y + h - rt); s.quadraticCurveTo(x + w, y + h, x + w - rt, y + h);
    s.lineTo(x + rt, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rt);
    s.lineTo(x, y + rb); s.quadraticCurveTo(x, y, x + rb, y);
    return s;
  }

  function planarUV(geo, W, H, oy) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, (p.getY(i) - (oy || 0) + H / 2) / H);
    uv.needsUpdate = true;
  }

  // 截面扫掠：profile 从正面(z=+d/2)走到背面(z=-d/2)
  function sweep(ol, profile, matKeys) {
    const rows = [];
    let prevM = profile[0].m;
    for (const p of profile) {
      if (p.crease) rows.push({ i: p.i, z: p.z, m: prevM });
      rows.push({ i: p.i, z: p.z, m: p.m });
      prevM = p.m;
    }
    const N = ol.length, P = rows.length, pos = [];
    for (const r of rows) for (const p of ol) pos.push(p.x - p.nx * r.i, p.y - p.ny * r.i, r.z);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const idx = [];
    let gStart = 0, gMat = -1;
    for (let j = 0; j < P - 1; j++) {
      const mi = matKeys.indexOf(rows[j].m);
      if (mi !== gMat) { if (gMat >= 0) geo.addGroup(gStart, idx.length - gStart, gMat); gStart = idx.length; gMat = mi; }
      for (let k = 0; k < N; k++) {
        const a = j * N + k, b = j * N + (k + 1) % N, c = (j + 1) * N + (k + 1) % N, d = (j + 1) * N + k;
        idx.push(a, c, b, a, d, c);
      }
    }
    geo.addGroup(gStart, idx.length - gStart, gMat);
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function superQuarter(out, from, to, n, steps, mFn) {
    // from/to: {i,z}; 生成从 from 到 to 的四分之一超椭圆，from 处切线水平，to 处切线竖直（或相反）
    const e = 2 / n;
    for (let s = 1; s <= steps; s++) {
      const a = (s / steps) * Math.PI / 2;
      const ca = Math.pow(Math.cos(a), e), sa = Math.pow(Math.sin(a), e);
      let i, z;
      if (from.i > to.i) { i = from.i - (from.i - to.i) * sa; z = to.z + (from.z - to.z) * ca; }
      else { i = from.i + (to.i - from.i) * (1 - ca); z = from.z - (from.z - to.z) * sa; }
      out.push({ i, z, m: mFn(z) });
    }
  }

  function makeProfile(d, D) {
    const d2 = D / 2;
    const P = [];
    switch (d.profile) {
      case 'pillow': {
        const zc = d2 - d.pillow.z, B = d.pillow.back;
        P.push({ i: 1.3, z: d2, m: 'chrome' }, { i: 0.72, z: d2 - 0.12, m: 'chrome' }, { i: 0.28, z: d2 - 0.42, m: 'chrome' }, { i: 0.05, z: d2 - 0.9, m: 'chrome' }, { i: 0, z: zc, m: 'back', crease: true });
        superQuarter(P, { i: 0, z: zc }, { i: B, z: -d2 }, d.id === 'iphone' ? 2.8 : 2.2, 18, () => 'back');
        return { P, zBtn: zc - 1.2 };
      }
      case 'flat4':
        P.push({ i: 0.3, z: d2, m: 'front' }, { i: 0.08, z: d2 - 0.12, m: 'front' }, { i: 0, z: d2 - 0.35, m: 'front' },
          { i: 0.1, z: d2 - 0.75, m: 'frame', crease: true }, { i: 0, z: d2 - 1.05, m: 'frame' }, { i: 0, z: -d2 + 1.05, m: 'frame' }, { i: 0.1, z: -d2 + 0.75, m: 'back', crease: true },
          { i: 0, z: -d2 + 0.35, m: 'back' }, { i: 0.08, z: -d2 + 0.12, m: 'back' }, { i: 0.3, z: -d2, m: 'back' });
        return { P, zBtn: 0 };
      case 'chamfer':
        P.push({ i: 0.62, z: d2, m: 'chamfer' }, { i: 0, z: d2 - 0.62, m: 'frame', crease: true }, { i: 0, z: -d2 + 0.62, m: 'chamfer', crease: true }, { i: 0.62, z: -d2, m: 'chamfer' });
        return { P, zBtn: 0 };
      case 'plastic': {
        const zm = d2 * 0.12;
        P.push({ i: 1.0, z: d2, m: 'frame' });
        superQuarter(P, { i: 1.0, z: d2 }, { i: 0, z: zm }, 2.5, 10, () => 'frame');
        superQuarter(P, { i: 0, z: zm }, { i: 2.8, z: -d2 }, 2.3, 14, () => 'frame');
        return { P, zBtn: zm };
      }
      case 'round': {
        const o = d.round, zf = d2 - Math.min(1.0, D * 0.13), zb = -d2 + 0.9;
        const mFn = z => z > zf ? 'front' : (o.glassBack && z < zb ? 'back' : 'frame');
        P.push({ i: o.f, z: d2, m: 'front' });
        superQuarter(P, { i: o.f, z: d2 }, { i: 0, z: 0 }, o.n, 14, mFn);
        superQuarter(P, { i: 0, z: 0 }, { i: o.b, z: -d2 }, o.n, 14, mFn);
        return { P, zBtn: 0 };
      }
      case 'flat': {
        const o = d.flat || {};
        P.push({ i: 0.55, z: d2, m: 'front' }, { i: 0.2, z: d2 - 0.08, m: 'front' }, { i: 0.05, z: d2 - 0.22, m: 'front' });
        if (o.round) {
          P.push({ i: 0.04, z: d2 - 0.32, m: 'frame', crease: true }, { i: 0.01, z: d2 - 0.7, m: 'frame' }, { i: 0, z: d2 - 1.2, m: 'frame' },
            { i: 0, z: -d2 + 1.2, m: 'frame' }, { i: 0.01, z: -d2 + 0.7, m: 'frame' }, { i: 0.04, z: -d2 + 0.32, m: 'back', crease: true });
        } else {
          P.push({ i: 0, z: d2 - 0.4, m: 'frame', crease: true }, { i: 0, z: -d2 + 0.4, m: 'back', crease: true });
        }
        P.push({ i: 0.05, z: -d2 + 0.22, m: 'back' }, { i: 0.2, z: -d2 + 0.08, m: 'back' }, { i: 0.55, z: -d2, m: 'back' });
        return { P, zBtn: 0 };
      }
      case 'unibody': {
        P.push({ i: 0.55, z: d2, m: 'front' }, { i: 0.2, z: d2 - 0.08, m: 'front' }, { i: 0.05, z: d2 - 0.22, m: 'front' }, { i: 0, z: d2 - 0.4, m: 'frame', crease: true }, { i: 0, z: -d2 + 2.0, m: 'frame' });
        superQuarter(P, { i: 0, z: -d2 + 2.0 }, { i: 1.7, z: -d2 }, 2.4, 12, () => 'frame');
        return { P, zBtn: 0.6 };
      }
    }
  }

  // ---------- 材质 ----------
  const C = c => new T.Color(c);
  function lum(hex) { const c = new T.Color(hex); return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b; }
  function shade(hex, f) { const c = new T.Color(hex); return f > 0 ? c.lerp(new T.Color('#ffffff'), f) : c.lerp(new T.Color('#000000'), -f); }

  function material(type, color, extra) {
    const m = (o) => new T.MeshPhysicalMaterial(Object.assign({ color: C(color) }, o, extra || {}));
    switch (type) {
      case 'aluminum': return m({ metalness: 0.88, roughness: 0.36 });
      case 'aluminumMatte': return m({ metalness: 0.75, roughness: 0.45 });
      case 'aluminumUni': return m({ metalness: 0.8, roughness: 0.42 });
      case 'steel': return m({ metalness: 1, roughness: 0.12 });
      case 'ceramic': return m({ metalness: 0.08, roughness: 0.16, clearcoat: 0.85, clearcoatRoughness: 0.06 });
      case 'titanium': return m({ metalness: 0.95, roughness: 0.42 });
      case 'titaniumPolish': return m({ metalness: 1, roughness: 0.1 });
      case 'chrome': return m({ metalness: 1, roughness: 0.05 });
      case 'plasticGloss': return m({ metalness: 0, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04 });
      case 'glass': return m({ metalness: 0.05, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 });
      case 'glassMatte': return m({ metalness: 0.05, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.45 });
      case 'jet': return m({ metalness: 0.6, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.01 });
      case 'frontGlass': return m({ metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 0.45 });
      case 'dark': return new T.MeshStandardMaterial({ color: C(color), roughness: 0.6, metalness: 0.1 });
      default: return m({ metalness: 0.5, roughness: 0.4 });
    }
  }

  // ---------- 背面贴图 ----------
  function drawApple(ctx, cx, cy, s, fill) {
    ctx.save(); ctx.translate(cx - s / 2, cy - s / 2); ctx.scale(s / 24, s / 24);
    ctx.fillStyle = fill; ctx.fill(new Path2D(APPLE_PATH)); ctx.restore();
  }
  window.drawApple = drawApple;

  function backTexture(d, col, W, H) {
    const k = 6, cv = document.createElement('canvas');
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const g = cv.getContext('2d');
    g.scale(k, k);
    const b = d.back, base = col.back;
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const light = lum(base) > 0.5;
    let logoFill = b.logoColor || '#' + shade(base, light ? -0.16 : 0.2).getHexString();
    let textFill = '#' + shade(base, light ? -0.28 : 0.3).getHexString();
    let logoS = 13, logoY = H * b.logoY;

    if (b.style === 'google') {
      const grad=g.createLinearGradient(W*.36,logoY-8,W*.64,logoY+8);grad.addColorStop(0,'#4285f4');grad.addColorStop(.28,'#34a853');grad.addColorStop(.52,'#fbbc05');grad.addColorStop(.76,'#ea4335');grad.addColorStop(1,'#4285f4');
      g.fillStyle=grad;g.font='700 18px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('G',W/2,logoY);txt(g,'Google',W/2,H*.66,4.2,'#'+shade(base,light?-0.28:0.3).getHexString(),600);txt(g,'Model '+(d.modelNumber||''),W/2,H*.92,1.15,'#'+shade(base,light?-0.24:0.28).getHexString(),400);return tex(cv);
    }
    if (b.style === 'ipad') {
      drawApple(g, W / 2, logoY, 17, logoFill);
      txt(g, 'iPad', W / 2, H * 0.64, 5.2, textFill, 500);
      txt(g, 'Designed by Apple in California', W / 2, H * 0.91, 1.05, textFill, 400);
      txt(g, 'Model ' + (d.modelNumber || ''), W / 2, H * 0.94, 0.95, textFill, 400);
      return tex(cv);
    }
    if (b.style === 'ipod-touch') {
      drawApple(g, W / 2, logoY, 13, logoFill);
      txt(g, 'iPod', W / 2, H * 0.57, 5.2, textFill, 500);
      txt(g, 'touch', W / 2, H * 0.615, 2.1, textFill, 400);
      txt(g, 'Designed by Apple in California', W / 2, H * 0.91, 1.05, textFill, 400);
      txt(g, 'Model ' + (d.modelNumber || ''), W / 2, H * 0.94, 0.95, textFill, 400);
      return tex(cv);
    }
    if (b.style === '2007') {
      g.fillStyle = '#1b1b1d'; g.fillRect(0, H - 19, W, 19);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, H - 19, W, 0.3);
      logoFill = '#e9eaec'; textFill = '#8c8e92';
      // 拉丝纹理
      g.globalAlpha = 0.05;
      for (let y = 0; y < H - 19; y += 0.35) { g.fillStyle = Math.random() > 0.5 ? '#fff' : '#000'; g.fillRect(0, y, W, 0.18); }
      g.globalAlpha = 1;
      drawApple(g, W / 2, logoY, 14, logoFill);
      txt(g, 'iPhone', W / 2, H * 0.56, 4.4, textFill, 500);
      txt(g, '8GB', W / 2, H * 0.62, 2.2, textFill, 400);
      return tex(cv);
    }
    if (b.style === 'two-tone') {
      g.fillStyle = col.strip; g.fillRect(0, 0, W, b.strips[0]); g.fillRect(0, H - b.strips[1], W, b.strips[1]);
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, b.strips[0], W, 0.12); g.fillRect(0, H - b.strips[1] - 0.12, W, 0.12);
    }
    if (b.style === 'alu6') {
      g.fillStyle = col.strip;
      if (b.antenna === 'band') { g.fillRect(0, 15.4, W, 1.2); g.fillRect(0, H - 16.6, W, 1.2); }
      else {
        g.strokeStyle = col.strip; g.lineWidth = 0.75;
        const r = d.corner - 2.6, o = 2.9;
        g.beginPath(); g.moveTo(o, 13); g.lineTo(o, o + r); g.arcTo(o, o, o + r, o, r); g.lineTo(W - o - r, o); g.arcTo(W - o, o, W - o, o + r, r); g.lineTo(W - o, 13); g.stroke();
        g.beginPath(); g.moveTo(o, H - 13); g.lineTo(o, H - o - r); g.arcTo(o, H - o, o + r, H - o, r); g.lineTo(W - o - r, H - o); g.arcTo(W - o, H - o, W - o, H - o - r, r); g.lineTo(W - o, H - 13); g.stroke();
      }
    }
    if (b.style === 'unibody') {
      const [top, bot] = b.cutout || [0, 0], m = 4.2;
      g.fillStyle = col.glass; rr(g, m, top, W - 2 * m, H - top - bot, 5); g.fill();
      if (!b.matched) { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.15; g.stroke(); }
      logoFill = '#' + shade(col.glass, light ? -0.12 : 0.16).getHexString();
    }
    if (b.style === 'plastic' && b.matchText) textFill = '#' + shade(base, light ? -0.2 : 0.25).getHexString();
    if (b.shinyText) textFill = '#cfcfcf';
    if (b.style === 'plastic' && !b.matchText) textFill = light ? '#9a9a9a' : '#8a8a8a';

    drawApple(g, W / 2, logoY, logoS, logoFill);
    if (b.text) {
      const ty = b.style === 'two-tone' ? H * 0.78 : (b.style === 'alu6' || b.style === 'glass') ? H * 0.82 : H * 0.7;
      txt(g, 'iPhone', W / 2, ty, 4.1, textFill, 500);
      if (b.mark) { g.fillStyle = textFill; rr(g, W / 2 - 2.6, ty + 3.4, 5.2, 4.2, 0.9); g.fill(); txt(g, 'S', W / 2, ty + 5.55, 3.2, base, 700); }
      const fine = b.style === 'plastic' || b.style === 'glass4' ? ['Designed by Apple in California  Assembled in China', 'Model A1241  FCC ID: BCG-E2' + (d.year % 10) + '41A  IC: 579C-E' + d.year] : ['Designed by Apple in California  Assembled in China'];
      fine.forEach((s, i) => txt(g, s, W / 2, ty + (b.mark ? 10 : 4.5) + i * 1.6, 1.05, textFill, 400));
    }
    return tex(cv);
  }
  function txt(g, s, x, y, size, fill, w) {
    g.fillStyle = fill; g.font = `${w || 400} ${size}px "Helvetica Neue", Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y);
  }
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  window.rrPath = rr;
  function tex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }

  let homeIconTex = null;
  function homeSquareTex() {
    if (homeIconTex) return homeIconTex;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    g.strokeStyle = '#9a9a9c'; g.lineWidth = 5; rr(g, 40, 40, 48, 48, 9); g.stroke();
    homeIconTex = tex(cv); return homeIconTex;
  }

  // ---------- 主构建 ----------
  function displaySize(d) {
    const [pw, ph] = d.display.pts, dg = d.display.inch * 25.4, hyp = Math.hypot(pw, ph);
    return { sw: dg * pw / hyp, sh: dg * ph / hyp, mmPerPt: dg / hyp };
  }

  class PhoneModel {
    constructor(data, colorIdx, os) {
      this.data = data; this.colorIdx = colorIdx; this.os = os;
      this.group = new T.Group();
      this.root = new T.Group(); this.root.scale.setScalar(0.01); this.group.add(this.root);
      this.parts = []; this.pressAnims = [];
      this.disposables = [];
      this.build();
    }
    add(mesh, parent) { (parent || this.root).add(mesh); if (mesh.geometry) this.disposables.push(mesh.geometry); return mesh; }

    build() {
      const d = this.data, col = d.colors[this.colorIdx];
      const [H, W, D] = d.dims, d2 = D / 2;
      this.H = H; this.W = W; this.D = D;
      const ol = outline(W, H, d.corner, d.exp, 18);
      const { P, zBtn } = makeProfile(d, D);
      this.zBtn = zBtn;

      // 材质
      const frameType = col.jet ? 'jet' : (col.matte ? 'aluminumMatte' : d.frameMat);
      const frontCol = col.front === 'white' ? '#f3f3f1' : '#060607';
      const M = this.M = {
        frame: material(frameType, col.frame),
        front: material('frontGlass', frontCol),
        chrome: material('chrome', '#e9eaec'),
        chamfer: material('chrome', col.chamfer || shade(col.frame, 0.35).getStyle(), d.matteChamfer ? { roughness: 0.35 } : null),
        dark: material('dark', '#0d0d0e'),
        darkGlass: new T.MeshPhysicalMaterial({ color: '#08090b', roughness: 0.1, metalness: 0.2, clearcoat: 1 }),
        ringDark: new T.MeshStandardMaterial({ color: '#141416', roughness: 0.35, metalness: 0.8 }),
        lensGlass: new T.MeshPhysicalMaterial({ color: '#06080c', roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.8, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520] }),
        iris: new T.MeshPhysicalMaterial({ color: '#1b2238', roughness: 0.1, metalness: 0.6, clearcoat: 1 }),
        ringPolish: material('steel', shade(col.frame, -0.05).getStyle()),
        flash: new T.MeshStandardMaterial({ color: '#efe7cc', roughness: 0.3, metalness: 0, emissive: '#000000' }),
        orange: new T.MeshStandardMaterial({ color: '#ff6a00', roughness: 0.5 }),
        btn: material(frameType === 'chrome' ? 'chrome' : frameType, d.profile === 'pillow' ? '#d9d9db' : col.frame)
      };
      if (d.profile === 'pillow' && d.id === 'iphone') M.btn = material('plasticGloss', '#1a1a1a');
      const backType = col.jet ? 'jet' : (col.matte ? 'aluminumMatte' : d.backMat);
      const backMap = backTexture(d, col, W, H);
      M.back = material(backType, '#ffffff', { map: backMap });
      M.backSolid = material(backType, col.back);
      M.sweepBack = d.backMat === 'glass' || d.backMat === 'glassMatte' ? material(backType, col.back) : (d.profile === 'pillow' ? material(d.backMat, col.back) : M.frame);
      if (d.id === 'iphone') M.sweepBack = material('aluminum', col.back);
      this.disposables.push(backMap);
      Object.values(M).forEach(m => this.disposables.push(m));

      // 机身扫掠
      const keys = ['front', 'frame', 'back', 'chrome', 'chamfer'];
      const body = this.add(new T.Mesh(sweep(ol, P, keys), [M.front, M.frame, M.sweepBack, M.chrome, M.chamfer]));
      body.userData.part = 'body'; this.shellMesh = body;
      // 2007 初代：底部黑色塑料延伸到侧面 —— 用一圈薄壳覆盖
      if (d.id === 'iphone') {
        const clip = new T.Mesh(sweep(ol, P.slice(4).map(p => Object.assign({}, p, { i: p.i - 0.03, crease: false, m: 'back' })), ['back']), new T.MeshPhysicalMaterial({ color: '#1b1b1d', roughness: 0.45, clippingPlanes: [new T.Plane(new T.Vector3(0, -1, 0), 0)] }));
        clip.userData.clipY = -H / 2 + 19;
        this.add(clip); this.clipMesh = clip;
      }

      // 前盖
      const fIn = P[0].i, bIn = P[P.length - 1].i;
      const fGeo = new T.ShapeGeometry(new T.Shape(inset(ol, fIn)));
      const front = this.add(new T.Mesh(fGeo, M.front)); front.position.z = d2; this.frontPlate = front;
      // 后盖
      const bGeo = new T.ShapeGeometry(new T.Shape(inset(ol, bIn)));
      planarUV(bGeo, W, H); bGeo.rotateY(Math.PI);
      const back = this.add(new T.Mesh(bGeo, M.back)); back.position.z = -d2;
      back.userData.part = 'body'; this.backPlate = back;

      // 屏幕
      const { sw, sh, mmPerPt } = displaySize(d);
      this.sw = sw; this.sh = sh; this.mmPerPt = mmPerPt;
      const sr = Math.max(0.01, d.display.r * mmPerPt);
      if (!d.noScreen) {
        const sGeo = new T.ShapeGeometry(rrShape(sw, sh, sr), 12);
        planarUV(sGeo, sw, sh);
        this.screenMat = new T.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: null, roughness: 0.06, metalness: 0, toneMapped: false, envMapIntensity: 0.4 });
        this.screenMat.emissiveIntensity = 0;
        const screen = this.add(new T.Mesh(sGeo, this.screenMat));
        screen.position.set(0, d.display.y, d2 + 0.03);
        screen.userData.part = 'screen';
        this.screen = screen; this.parts.push(screen);
      }
      this.disposables.push(this.screenMat);
      // Generation-aware wheel geometry: early full-size iPods have separate touch buttons;
      // later Classic/mini/nano use the integrated Click Wheel.
      if (d.ipodWheel) {
        const radius=Math.min(W,H)*(d.wheelStyle==='mechanical'?0.34:0.31), cy=-H*0.22;
        const wheelMat=new T.MeshStandardMaterial({color:d.wheelStyle==='mechanical'?'#dedede':'#d9dadd',roughness:0.72,metalness:0.08});
        const ringMat=new T.MeshStandardMaterial({color:'#aeb2b8',roughness:0.38,metalness:0.45});
        const wheel=new T.Mesh(new T.CylinderGeometry(radius,radius,0.72,80),wheelMat);wheel.rotation.x=Math.PI/2;wheel.position.set(0,cy,d2+0.04);wheel.userData.part='ipod-wheel';this.add(wheel);
        const center=new T.Mesh(new T.CylinderGeometry(radius*0.27,radius*0.27,0.9,56),ringMat);center.rotation.x=Math.PI/2;center.position.set(0,cy,d2+0.08);center.userData.part='ipod-select';this.add(center);
        if(d.wheelStyle==='mechanical'||d.wheelStyle==='touch-buttons'){
          const labels=d.wheelStyle==='mechanical'?['MENU','⏮','▶Ⅱ','⏭']:[];
          labels.forEach((label,i)=>{const a=[Math.PI/2,Math.PI,Math.PI*1.5,0][i],x=Math.cos(a)*radius*.73,y=cy+Math.sin(a)*radius*.73;
            const t=new T.Mesh(new T.CircleGeometry(radius*.12,24),new T.MeshStandardMaterial({color:'#55565a',roughness:.7}));t.position.set(x,y,d2+.09);t.userData.part='ipod-wheel';this.add(t);
          });
        }
        this.disposables.push(wheelMat,ringMat);
      }

      const sTop = d.display.y + sh / 2, sBot = d.display.y - sh / 2;
      const f = d.front || {};
      // 听筒、前摄
      if (f.ear) {
        const ey = (H / 2 + sTop) / 2 + (d.profile === 'pillow' ? 0.4 : 0);
        const e = this.add(new T.Mesh(new T.ShapeGeometry(rrShape(f.ear[0], f.ear[1], f.ear[1] / 2)), new T.MeshStandardMaterial({ color: col.front === 'white' ? '#5a5a5c' : '#1e1e20', roughness: 0.8 })));
        e.position.set(0, ey, d2 + 0.02);
        if (f.cam) {
          const c = this.add(new T.Mesh(new T.CircleGeometry(1.15, 32), M.darkGlass));
          c.position.set(f.cam.x, ey + f.cam.y, d2 + 0.02);
          const ring = this.add(new T.Mesh(new T.RingGeometry(1.15, 1.55, 32), new T.MeshStandardMaterial({ color: col.front === 'white' ? '#bdbdbd' : '#121214', roughness: 0.4 })));
          ring.position.copy(c.position);
        }
      }
      if (f.cam && !f.ear) {
        const cy = sTop + Math.max(2.2, f.cam.y || 0);
        const c = this.add(new T.Mesh(new T.CircleGeometry(0.85, 28), M.darkGlass));
        c.position.set(f.cam.x || 0, cy, d2 + 0.02);
        const ring = this.add(new T.Mesh(new T.RingGeometry(0.85, 1.12, 28), new T.MeshStandardMaterial({ color: col.front === 'white' ? '#bdbdbd' : '#121214', roughness: 0.4 })));
        ring.position.copy(c.position);
      }
      // 主屏幕按钮
      if (f.home) {
        const hy = (-H / 2 + sBot) / 2, r = f.homeD / 2;
        const hg = new T.CylinderGeometry(r, r, 0.3, 64); hg.rotateX(Math.PI / 2);
        const hm = f.home === 'square' ? new T.MeshPhysicalMaterial({ color: col.front === 'white' ? '#f2f2f2' : '#101011', roughness: 0.2, clearcoat: 1, map: null }) : new T.MeshPhysicalMaterial({ color: col.front === 'white' ? '#f2f2f2' : '#0c0c0d', roughness: 0.08, clearcoat: 1 });
        const home = this.add(new T.Mesh(hg, hm)); home.position.set(0, hy, d2 - 0.05);
        home.userData.part = 'home'; home.userData.press = { axis: new T.Vector3(0, 0, -1), depth: f.solidHome ? 0.04 : 0.35 };
        this.parts.push(home);
        const rim = this.add(new T.Mesh(new T.TorusGeometry(r + 0.05, 0.12, 8, 64), new T.MeshStandardMaterial({ color: col.front === 'white' ? '#cfcfcf' : '#000', roughness: 0.6 })));
        rim.position.set(0, hy, d2 - 0.02);
        if (f.home === 'square') {
          const ig = new T.CircleGeometry(r * 0.98, 48);
          const icon = new T.Mesh(ig, new T.MeshBasicMaterial({ map: homeSquareTex(), transparent: true, depthWrite: false }));
          icon.position.z = 0.16; home.add(icon); this.disposables.push(ig);
        } else if (f.home === 'ring') {
          const tr = new T.Mesh(new T.TorusGeometry(r - 0.25, 0.22, 10, 72), material('steel', col.front === 'white' ? shade(col.frame, -0.05).getStyle() : '#55565a'));
          tr.position.z = 0.16; home.add(tr); this.disposables.push(tr.geometry);
        }
      }

      if (d.family === 'apple-watch') {
        this.buildAppleWatch(d, col, M, W, H, D, d2);
        return;
      }
      this.buildButtons(d, col, M, W, H, D, zBtn);
      this.buildPorts(d, M, W, H, D, zBtn);
      this.buildRear(d, col, M, W, H, D);
      if (d.bandGaps) {
        const gm = material('plasticGloss', '#18181a');
        for (const [edge, at] of d.bandGaps) {
          const vert = edge === 'left' || edge === 'right';
          const gb = this.add(new T.Mesh(new T.BoxGeometry(vert ? 0.6 : 0.9, vert ? 0.9 : 0.6, D - 1.6), gm));
          gb.position.set(vert ? (edge === 'left' ? -W / 2 : W / 2) : at, vert ? at : (edge === 'top' ? H / 2 : -H / 2), 0);
        }
      }
    }

    buildAppleWatch(d,col,M,W,H,D,d2) {
      // Case construction is generation-aware: the original/Series 1-3 use the
      // earlier, thicker case silhouette; Series 4+ have the larger curved display;
      // Ultra has a raised titanium guard and a flat sapphire crystal.
      const ultra=!!d.watchUltra, gen=Number((d.id.match(/(?:s|se)(\d+)/)||[])[1]||0);
      const old=gen===0 || /watch-[123]-/.test(d.id);
      const caseMat=material(col.material||(ultra?'titanium':'aluminum'),col.frame);
      const glassMat=material('frontGlass','#08090b');
      const darkMat=material('dark','#090b0e');
      const backMat=material(col.material==='ceramic'?'ceramic':'glassMatte',col.material==='ceramic'?col.frame:'#171a1e');
      const bandColor=d.watchBandColor||'#25282d';
      const bandStyle=d.watchBandStyle||'sport';
      const metalBand=['milanese','link'].includes(bandStyle);
      const bandMat=metalBand?material('steel',bandStyle==='milanese'?'#9fa4aa':'#b7bbc0'):new T.MeshPhysicalMaterial({color:bandStyle==='leather'?'#5b3828':bandColor,roughness:bandStyle==='leather'?.72:.82,metalness:0,clearcoat:ultra?.12:.04});
      const edgeR=Math.min(W*.22,H*.19);
      // Raised perimeter and the front crystal lip.
      const ringShape=(outerW,outerH,outerR,innerW,innerH,innerR)=>{
        const sh=rrShape(outerW,outerH,outerR);
        const hole=rrShape(innerW,innerH,innerR);
        sh.holes.push(hole);
        return new T.ShapeGeometry(sh,12);
      };
      // Only the narrow perimeter lip is modeled here: the live screen canvas
      // remains unobstructed and is not painted over by a solid crystal mesh.
      const rim=this.add(new T.Mesh(ringShape(W+.18,H+.18,edgeR+.12,W-.35,H-.35,edgeR-.12),caseMat));
      rim.position.z=d2+.042;
      const crystalEdge=this.add(new T.Mesh(ringShape(W-.15,H-.15,edgeR-.05,W-1.15,H-1.15,edgeR*.9),glassMat));
      crystalEdge.position.z=d2+.047;
      // Strap channels and release buttons on the case back.
      const slotMat=material('dark','#08090b');
      for(const sign of [-1,1]){
        const channel=this.add(new T.Mesh(new T.BoxGeometry(W*.68,1.9,D*.42),slotMat));
        channel.position.set(0,sign*(H/2-.35),-.05);
        const release=this.add(new T.Mesh(new T.BoxGeometry(W*.23,1.15,.45),material('steel','#777b80')));
        release.position.set(0,sign*(H/2-1.55),-d2-.34);
        release.userData.part='watch-band-release';
        // Sport band halves: tapered rounded strips with an actual connector tongue.
        const strapW=W*.69, strapL=Math.max(27,H*.72), strapT=ultra?2.7:2.15;
        const shape=new T.Shape(); shape.moveTo(-strapW*.42,0);shape.quadraticCurveTo(-strapW*.5,0,-strapW*.5,strapW*.12);
        shape.lineTo(-strapW*.5,strapL-strapW*.12);shape.quadraticCurveTo(-strapW*.5,strapL,0,strapL);
        shape.quadraticCurveTo(strapW*.5,strapL,strapW*.5,strapL-strapW*.12);shape.lineTo(strapW*.5,strapW*.12);
        shape.quadraticCurveTo(strapW*.5,0,strapW*.42,0);shape.closePath();
        const sg=new T.ExtrudeGeometry(shape,{depth:strapT,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.35,bevelThickness:.35});
        const strap=this.add(new T.Mesh(sg,bandMat));
        strap.rotation.x=sign>0?0:Math.PI;
        strap.position.set(0,sign*(H/2+.1),-strapT/2);
        const bandY=offset=>sign*(H/2+.1+offset),topZ=strapT/2+.16;
        if(bandStyle==='link'){
          const linkMat=material('steel',col.frame||'#b8bbc0');
          for(let j=0;j<Math.floor(strapL/3.2);j++){
            const link=this.add(new T.Mesh(new T.BoxGeometry(strapW*.92,2.55,strapT*.72),linkMat));
            link.position.set(0,bandY(1.5+j*3.2),topZ);link.userData.part='watch-band-link';
          }
          this.disposables.push(linkMat);
        } else if(bandStyle==='milanese'){
          const meshMat=material('steel',col.frame||'#aeb3b8');
          for(let j=0;j<Math.floor(strapL/.9);j++){
            const wire=this.add(new T.Mesh(new T.BoxGeometry(strapW*.94,.10,.12),meshMat));
            wire.position.set(0,bandY(.45+j*.9),topZ);wire.userData.part='watch-band-mesh-wire';
          }
          for(const x of [-strapW*.43,-strapW*.22,0,strapW*.22,strapW*.43]){
            const wire=this.add(new T.Mesh(new T.BoxGeometry(.10,strapL*.92,.12),meshMat));
            wire.position.set(x,bandY(strapL*.46),topZ);wire.userData.part='watch-band-mesh-wire';
          }
          this.disposables.push(meshMat);
        } else if(['woven','sport-loop','braided','trail','alpine'].includes(bandStyle)){
          const stitchMat=material('dark',bandStyle==='alpine'?'#777b80':'#15171a');
          for(const x of [-strapW*.39,strapW*.39]){
            const seam=this.add(new T.Mesh(new T.BoxGeometry(.28,strapL*.92,.16),stitchMat));
            seam.position.set(x,bandY(strapL*.46),topZ);seam.userData.part='watch-band-fabric-stitch';
          }
          for(let j=0;j<Math.floor(strapL/2.8);j++){
            const stitch=this.add(new T.Mesh(new T.BoxGeometry(strapW*.72,.18,.12),stitchMat));
            stitch.position.set(0,bandY(1.2+j*2.8),topZ+.02);stitch.userData.part='watch-band-fabric-stitch';
          }
          this.disposables.push(stitchMat);
        } else if(['leather','classic'].includes(bandStyle)){
          const stitchMat=material('chrome','#d5b18a');
          for(const x of [-strapW*.39,strapW*.39]){
            const seam=this.add(new T.Mesh(new T.BoxGeometry(.22,strapL*.9,.12),stitchMat));
            seam.position.set(x,bandY(strapL*.45),topZ);seam.userData.part='watch-band-leather-stitch';
          }
          this.disposables.push(stitchMat);
        } else if(bandStyle==='ocean'){
          const ribMat=material('dark','#20252b');
          for(let j=0;j<Math.floor(strapL/2.6);j++){
            const rib=this.add(new T.Mesh(new T.BoxGeometry(strapW*.9,.55,.28),ribMat));
            rib.position.set(0,bandY(1.1+j*2.6),topZ);rib.userData.part='watch-band-ocean-rib';
          }
          this.disposables.push(ribMat);
        }
        // Sport-band perforations and pin/buckle hardware.
        if(sign<0 && !ultra && bandStyle==='sport'){
          for(let i=0;i<8;i++) for(const x of [-1,1]){
            const hole=this.add(new T.Mesh(new T.CylinderGeometry(.62,.62,.22,16),darkMat));
            hole.rotation.x=Math.PI/2;hole.position.set(x*strapW*.19,-H/2-strapL*.23-i*2.25,d2*.0);
          }
        }
        if(sign>0&&!['solo','braided','sport-loop','trail'].includes(bandStyle)){
          const pinMat=material('steel','#aeb2b7');
          const pin=this.add(new T.Mesh(new T.CylinderGeometry(.55,.55,strapW*.7,20),pinMat));
          pin.rotation.z=Math.PI/2;pin.position.set(0,H/2+strapL*.7,0);
          if(bandStyle==='alpine'){
            const hook=this.add(new T.Mesh(new T.TorusGeometry(2.0,.55,8,20),pinMat));
            hook.position.set(0,H/2+strapL*.78,.5);
          }
          this.disposables.push(pinMat);
        }
      }
      // Digital Crown: knurled wheel, recessed stem and generation-appropriate ring.
      const crownX=W/2+.85,crownY=H*.14,crownZ=D*.12;
      const crownMetal=material('steel',ultra?'#aeb2b6':(col.frame||'#b8bbc0'));
      const stem=this.add(new T.Mesh(new T.CylinderGeometry(2.05,2.05,2.0,32),caseMat));
      stem.rotation.z=Math.PI/2;stem.position.set(W/2+.15,crownY,crownZ);
      const crown=this.add(new T.Mesh(new T.CylinderGeometry(2.55,2.55,2.55,48),crownMetal));
      crown.rotation.z=Math.PI/2;crown.position.set(crownX,crownY,crownZ);
      crown.userData.part='watch-crown';crown.userData.press={axis:new T.Vector3(1,0,0),depth:.55};this.add(crown);this.parts.push(crown);
      for(let i=0;i<28;i++){
        const a=i*Math.PI*2/28;
        const tooth=this.add(new T.Mesh(new T.BoxGeometry(.58,.52,1.45),crownMetal));
        tooth.position.set(crownX+Math.cos(a)*2.48,crownY+Math.sin(a)*2.48,crownZ);tooth.userData.part='watch-crown';
      }
      const crownFace=this.add(new T.Mesh(new T.CircleGeometry(1.9,40),material('chrome',ultra?'#ff6a18':(d.watchCellular?(col.frame||'#777b80'):'#777b80'))));
      crownFace.position.set(W/2+2.18,crownY,crownZ);crownFace.rotation.y=Math.PI/2;crownFace.userData.part='watch-crown';
      // Side button below the crown. Newer Digital Crown orientation is retained.
      const side=this.add(new T.Mesh(new T.CapsuleGeometry(2.5,4.4,5,16),caseMat));
      side.rotation.z=Math.PI/2;side.position.set(W/2+.65,-H*.12,D*.1);
      side.userData.part='watch-side';side.userData.press={axis:new T.Vector3(1,0,0),depth:.45};this.add(side);this.parts.push(side);
      if(ultra){
        for(const gy of [-H*.12-5.1,-H*.12+5.1]){
          const guard=this.add(new T.Mesh(new T.BoxGeometry(3.0,2.4,D*.8),caseMat));
          guard.position.set(W/2+.25,gy,0);
        }
        const action=this.add(new T.Mesh(new T.CapsuleGeometry(2.3,7.5,5,16),new T.MeshStandardMaterial({color:'#ff6a00',metalness:.35,roughness:.35})));
        action.rotation.z=Math.PI/2;action.position.set(-W/2-.8,-H*.1,D*.1);
        action.userData.part='watch-action';action.userData.press={axis:new T.Vector3(-1,0,0),depth:.45};this.add(action);this.parts.push(action);
        // Ultra speaker apertures and microphone openings.
        for(let i=0;i<6;i++){const hole=this.add(new T.Mesh(new T.CylinderGeometry(.42,.42,1.2,12),darkMat));hole.rotation.z=Math.PI/2;hole.position.set(-W/2-.08,H*.18-i*1.75,D*.2);}
      } else {
        for(let i=0;i<2;i++){const mic=this.add(new T.Mesh(new T.CylinderGeometry(.38,.38,1.1,12),darkMat));mic.rotation.z=Math.PI/2;mic.position.set(-W/2-.04,H*.18-i*1.65,D*.18);}
        for(let i=0;i<2;i++){
          const speakerSlot=this.add(new T.Mesh(new T.BoxGeometry(1.0,5.2,1.0),darkMat));
          speakerSlot.position.set(-W/2-.04,-H*.12-i*6,D*.18);
        }
      }
      // Rear sensor assembly: ceramic/sapphire back, optical LEDs and electrical
      // sensor contacts differ by generation; all remain visible from the rear.
      const rear=this.add(new T.Mesh(new T.CylinderGeometry(Math.min(W*.29,10),Math.min(W*.29,10),.9,64),backMat));
      rear.rotation.x=Math.PI/2;rear.position.set(0,0,-d2-.18);
      const sensorRing=this.add(new T.Mesh(new T.TorusGeometry(W*.205,.42,12,72),material('steel','#8c9298')));
      sensorRing.position.set(0,0,-d2-.68);
      const sensorDisc=this.add(new T.Mesh(new T.CircleGeometry(W*.185,64),material('glass','#11171b')));
      sensorDisc.position.set(0,0,-d2-.70);
      const hasECG=(gen>=4&&!d.id.includes('-se'))||ultra;
      const hasBloodOxygen=(gen>=6&&!d.id.includes('-se'))||ultra;
      const sensorCount=d.id.includes('ultra4')?12:(ultra?8:(gen>=6&&!d.id.includes('-se')?8:(gen>=2?6:4)));
      for(let i=0;i<sensorCount;i++){
        const a=i*Math.PI*2/sensorCount,r=W*.125;
        const isRed=hasBloodOxygen&&i%4===0,isGreen=i%3!==0;
        const led=this.add(new T.Mesh(new T.CircleGeometry(d.id.includes('ultra4')?1.18:(isGreen?1.0:.72),24),new T.MeshBasicMaterial({color:isRed?'#ed4038':(isGreen?'#25a77a':'#a9d6d2')})));
        led.position.set(Math.cos(a)*r,Math.sin(a)*r,-d2-.73);
      }
      // Electrical heart-rate electrodes exist only on ECG-capable models.
      if(hasECG){
        for(const [x,y] of [[-W*.18,0],[W*.18,0],[0,-H*.16]]){
          const electrode=this.add(new T.Mesh(new T.CircleGeometry(.78,28),material('chrome','#c6cbd0')));
          electrode.position.set(x,y,-d2-.74);
        }
      }
      if(gen>=8||d.id.includes('se3')){
        const temp=this.add(new T.Mesh(new T.CircleGeometry(.62,24),material('chrome','#b8c0c8')));
        temp.position.set(0,H*.19,-d2-.74);
      }
      // Tiny rear text/marking and sensor glass are not a generic phone camera.
      const logo=this.add(new T.Mesh(new T.CircleGeometry(1.15,40),material('chrome','#7d8389')));
      logo.position.set(0,H*.27,-d2-.72);
      this.disposables.push(bandMat,crownMetal);
    }

    buildButtons(d, col, M, W, H, D, z) {
      const b = d.buttons, bt = Math.min(2.6, D * 0.33), prot = d.profile === 'flat' || d.profile === 'unibody' ? 0.55 : 0.6;
      const capsule = (len, thick, pr, along) => {
        const r = thick / 2, g = new T.CapsuleGeometry(r, Math.max(0.01, len - thick), 6, 20);
        g.scale(pr / r, 1, 1);
        if (along === 'x') g.rotateZ(Math.PI / 2);
        return g;
      };
      const mk = (geo, mat, part, pos, axis, depth) => {
        const m = this.add(new T.Mesh(geo, mat)); m.position.copy(pos);
        if (part) { m.userData.part = part; m.userData.press = { axis, depth }; this.parts.push(m); }
        return m;
      };
      const L = new T.Vector3(1, 0, 0), R = new T.Vector3(-1, 0, 0), DN = new T.Vector3(0, -1, 0);
      // 电源键
      if (b.power === 'top') {
        const maxX = W / 2 - d.corner - b.powerLen / 2 + 1;
        const px = Math.min(W / 2 - b.powerX, maxX);
        mk(capsule(b.powerLen, bt * 0.9, prot, 'x'), M.btn, 'power', new T.Vector3(px, H / 2, z), DN, 0.35);
      } else {
        mk(capsule(b.powerLen, bt, prot, 'y'), M.btn, 'power', new T.Vector3(W / 2, H / 2 - b.powerY, z), R, 0.35);
      }
      // 音量
      if (b.vol) {
      if (b.vol === 'top') {
        b.volX.forEach((vx, i) => mk(capsule(b.volLen, bt * 0.9, prot, 'x'), M.btn, i ? 'volDown' : 'volUp', new T.Vector3(W / 2 - vx, H / 2, z), DN, 0.3));
      } else if (b.vol === 'pill' || b.vol === 'rocker') {
        const len = b.vol === 'rocker' ? (b.volY[1] - b.volY[0]) : b.volLen;
        mk(capsule(len, bt, prot, 'y'), M.btn, 'volUp', new T.Vector3(-W / 2, H / 2 - b.volY[0] + (b.vol === 'rocker' ? -len / 2 + len / 2 - 0.1 : 0), z), L, 0.3);
        mk(capsule(len, bt, prot, 'y'), M.btn, 'volDown', new T.Vector3(-W / 2, H / 2 - b.volY[1] + (b.vol === 'rocker' ? 0.1 : 0), z), L, 0.3);
      } else {
        const r = b.vol === 'round2' ? 2.5 : 2.9;
        const g = () => { const c = new T.CylinderGeometry(r, r, prot * 2, 40); c.rotateZ(Math.PI / 2); return c; };
        mk(g(), M.btn, 'volUp', new T.Vector3(-W / 2, H / 2 - b.volY[0], z), L, 0.3);
        mk(g(), M.btn, 'volDown', new T.Vector3(-W / 2, H / 2 - b.volY[1], z), L, 0.3);
      } 
      }
      // 静音拨片 / 操作按钮
      if (b.mute === 'switch') {
        const slot = this.add(new T.Mesh(new T.BoxGeometry(0.5, 5.2, Math.min(2.6, D * 0.38)), M.dark));
        slot.position.set(-W / 2 - 0.05, H / 2 - b.muteY, z);
        const or = this.add(new T.Mesh(new T.BoxGeometry(0.55, 3.6, 0.5), M.orange));
        or.position.set(-W / 2 - 0.05, H / 2 - b.muteY, z + Math.min(2.6, D * 0.38) / 4);
        const nub = mk(capsule(3.6, Math.min(1.5, D * 0.18), 0.65, 'y'), M.btn, 'mute', new T.Vector3(-W / 2, H / 2 - b.muteY, z), L, 0);
        nub.userData.baseZ = z; nub.userData.travel = Math.min(2.6, D * 0.38) / 4;
        this.muteNub = nub; this.setMute(this.os.muted, true);
      } else if (b.mute === 'action') {
        mk(capsule(7, bt * 0.95, prot, 'y'), M.btn, 'action', new T.Vector3(-W / 2, H / 2 - b.muteY, z), L, 0.3);
      }
      // 相机控制
      if (b.camCtrl) {
        const cm = new T.MeshPhysicalMaterial({ color: shade(col.frame, -0.35), roughness: 0.08, metalness: 0.3, clearcoat: 1 });
        this.disposables.push(cm);
        const recess = this.add(new T.Mesh(capsule(19, bt * 0.95, 0.15, 'y'), M.ringPolish)); recess.position.set(W / 2 - 0.05, H / 2 - b.camCtrl, z);
        mk(capsule(18, bt * 0.82, 0.18, 'y'), cm, 'camCtrl', new T.Vector3(W / 2 + 0.02, H / 2 - b.camCtrl, z), R, 0.1);
      }
    }

    buildPorts(d, M, W, H, D, z) {
      const y0 = -H / 2;
      const hole = (x, r) => { const g = new T.CylinderGeometry(r, r, 0.6, 16); const m = this.add(new T.Mesh(g, M.dark)); m.position.set(x, y0 + 0.12, z); return m; };
      if (d.port === 'usb-a-male') {
        const shell=this.add(new T.Mesh(new T.BoxGeometry(Math.min(W*.52,13),10,Math.min(D*.72,5.5)),M.ringPolish));shell.position.set(0,H/2+4.5,z);
        const tongue=this.add(new T.Mesh(new T.BoxGeometry(Math.min(W*.34,8.5),7.2,.35),M.dark));tongue.position.set(0,H/2+4.5,z+Math.min(D*.72,5.5)/2+.18);
        for(let n=0;n<4;n++){const pin=this.add(new T.Mesh(new T.BoxGeometry(.65,1.6,.25),M.ringPolish));pin.position.set(-2.4+n*1.6,H/2+4.5,z+Math.min(D*.72,5.5)/2+.4);}
      } else if (d.port === 'shuffle-dock') {
        for(let n=0;n<4;n++){const pad=this.add(new T.Mesh(new T.BoxGeometry(1.4,.35,.8),M.ringPolish));pad.position.set(-3.6+n*2.4,y0+.12,z);}
      } else if (d.port === '30pin') {
        const s = this.add(new T.Mesh(new T.BoxGeometry(21, 0.5, Math.min(2.6, D * 0.25)), M.dark)); s.position.set(0, y0 + 0.1, z);
        if (d.profile === 'pillow') for (let i = 0; i < 7; i++) { hole(-17 + i * 0.9, 0.35); hole(12 + i * 0.9, 0.35); }
      } else if (d.port !== 'none' && d.port !== 'shuffle-audio') {
        const t = d.port === 'usbc' ? [8.9, Math.min(3.1, D * 0.4)] : [7.8, Math.min(1.9, D * 0.27)];
        const g = new T.CapsuleGeometry(t[1] / 2, t[0] - t[1], 4, 20); g.rotateZ(Math.PI / 2); g.scale(1, 0.6 / t[1], 1);
        const m = this.add(new T.Mesh(g, M.dark)); m.position.set(0, y0 + 0.08, z);
        const n = d.speakerBoth || d.port === 'usbc' ? 6 : 6;
        for (let i = 0; i < n; i++) { hole(-9 - i * 2.1, 0.55); if (d.speakerBoth || i < 6) hole(9 + i * 2.1, 0.55); }
      }
      if (d.jack === 'top' || d.jack === 'top-recessed') {
        const g = new T.CylinderGeometry(1.8, 1.8, 0.6, 32); const m = this.add(new T.Mesh(g, M.dark)); m.position.set(-W / 2 + 11.5, H / 2 - 0.12, z);
      } else if (d.jack === 'bottom') {
        const g = new T.CylinderGeometry(1.8, 1.8, 0.6, 32); const m = this.add(new T.Mesh(g, M.dark)); m.position.set(-W / 2 + 10.5, y0 + 0.12, z);
      }
    }

    buildRear(d, col, M, W, H, D) {
      const r = d.rear || {}, d2 = D / 2;
      const P = (bx, by) => [W / 2 - bx, H / 2 - by];
      let moduleZ = -d2, moduleMat = M.backSolid;
      const bumpMesh = (shape, depth, mat, x, y) => {
        const bt = Math.min(0.5, depth * 0.42);
        const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.05, depth - bt), bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelSegments: 5, curveSegments: 24 });
        g.rotateY(Math.PI);
        const m = this.add(new T.Mesh(g, mat)); m.position.set(x, y, -d2 + 0.02);
        return -d2 - depth - bt + 0.02 + bt;
      };
      const sq = r.square, pill = r.pill, pl = r.plateau, ap = r.airPlateau;
      if (sq) { const [x, y] = P(sq.x, sq.y); moduleZ = bumpMesh(rrShape(sq.s - 1, sq.s - 1, sq.r), sq.bump, d.back.matte ? material('glass', col.back) : material('glassMatte', col.back), x, y); }
      if (pill) { const [x, y] = P(pill.x, pill.y); moduleZ = bumpMesh(rrShape(pill.w - 1, pill.h - 1, (pill.w - 1) / 2), pill.bump, material('glass', col.back), x, y); }
      if (pl) {
        const w = W - 3.8, y = H / 2 - pl.y0 - pl.h / 2;
        moduleZ = bumpMesh(rrShape(w - 1, pl.h - 1, d.corner - 2.6, 6.5), pl.bump, M.frame, 0, y);
      }
      if (ap) {
        const w = W - 2 * ap.x0, y = H / 2 - ap.y0 - ap.h / 2;
        moduleZ = bumpMesh(rrShape(w - 1, ap.h - 1, (ap.h - 1) / 2), ap.bump, material('glass', col.back), 0, y);
      }
      const hasModule = !!(sq || pill || pl || ap);
      for (const L of r.lenses || []) {
        const [x, y] = P(L.x, L.y);
        this.lens(L, x, y, hasModule ? moduleZ : -d2, M);
      }
      this.flashMeshes = [];
      for (const F of r.flash || []) {
        const [x, y] = P(F.x, F.y);
        const z = hasModule ? moduleZ : -d2;
        let g;
        if (F.w) { g = new T.CapsuleGeometry(F.w / 2, F.h - F.w, 4, 20); g.scale(1, 1, 0.25 / (F.w / 2)); }
        else { g = new T.CylinderGeometry(F.d / 2, F.d / 2, 0.25, 32); g.rotateX(Math.PI / 2); }
        const m = this.add(new T.Mesh(g, M.flash)); m.position.set(x, y, z - 0.08);
        const ringR = (F.w ? F.w : F.d) / 2 + 0.35;
        if (!F.w) { const rg = new T.TorusGeometry(ringR - 0.15, 0.18, 8, 40); const rm = this.add(new T.Mesh(rg, M.ringPolish)); rm.position.set(x, y, z - 0.05); }
        this.flashMeshes.push(m);
      }
      if (r.lidar) {
        const [x, y] = P(r.lidar.x, r.lidar.y);
        const g = new T.CylinderGeometry(r.lidar.d / 2, r.lidar.d / 2, 0.3, 32); g.rotateX(Math.PI / 2);
        const m = this.add(new T.Mesh(g, M.darkGlass)); m.position.set(x, y, moduleZ - 0.1);
      }
      for (const mic of r.mic || []) {
        const [x, y] = P(mic.x, mic.y);
        const g = new T.CylinderGeometry(0.45, 0.45, 0.2, 16); g.rotateX(Math.PI / 2);
        const m = this.add(new T.Mesh(g, M.dark)); m.position.set(x, y, (hasModule && !r.lenses.some(l => l.ring) ? moduleZ : -d2) - 0.06);
      }
    }

    lens(L, x, y, surf, M) {
      const grp = new T.Group(); grp.position.set(x, y, surf); this.root.add(grp);
      const cyl = (rad, h, mat, z) => { const g = new T.CylinderGeometry(rad, rad, h, 56); g.rotateX(Math.PI / 2); const m = new T.Mesh(g, mat); m.name = 'Camera lens element'; m.userData.part = 'camera-lens'; m.position.z = z; grp.add(m); this.disposables.push(g); return m; };
      const d = L.d;
      if (L.flush) {
        cyl(d / 2, 0.14, M.ringDark, -0.04); cyl(d / 2 * 0.72, 0.16, M.lensGlass, -0.06); cyl(d * 0.14, 0.17, M.iris, -0.07);
      } else if (L.ring) {
        const h = L.bump;
        const ringMat = L.bodyRing ? M.frame : M.ringPolish;
        cyl(L.ring / 2, h, ringMat, -h / 2);
        cyl(d / 2, 0.14, M.ringDark, -h - 0.02); cyl(d / 2 * 0.78, 0.16, M.lensGlass, -h - 0.04); cyl(d * 0.15, 0.17, M.iris, -h - 0.05);
      } else if (L.deep) {
        const h = 1.1;
        cyl(d / 2, h, M.ringPolish, -h / 2);
        cyl(d / 2 * 0.88, 0.14, M.ringDark, -h - 0.02); cyl(d / 2 * 0.68, 0.22, M.lensGlass, -h - 0.05); cyl(d * 0.14, 0.24, M.iris, -h - 0.07);
      } else {
        const h = 0.65;
        cyl(d / 2, h, M.ringPolish, -h / 2);
        cyl(d / 2 * 0.86, 0.12, M.ringDark, -h - 0.02); cyl(d / 2 * 0.66, 0.16, M.lensGlass, -h - 0.04); cyl(d * 0.14, 0.17, M.iris, -h - 0.05);
      }
    }

    // ---------- 交互 ----------
    press(part) {
      const m = this.parts.find(p => p.userData.part === part);
      if (!m || !m.userData.press) return;
      if (!m.userData.base) m.userData.base = m.position.clone();
      this.pressAnims.push({ m, t0: performance.now() });
    }
    setMute(muted, instant) {
      if (!this.muteNub) return;
      const n = this.muteNub;
      n.userData.target = n.userData.baseZ + (muted ? -n.userData.travel : n.userData.travel);
      if (instant) n.position.z = n.userData.target;
    }
    setFlash(on) {
      this.M.flash.emissive.set(on ? '#fff6dc' : '#000000');
      this.M.flash.emissiveIntensity = on ? 3 : 0;
    }
    isActiveScreen(obj) { return obj === this.screen; }
    viewDims() { return this.data.family === 'apple-watch' ? [this.data.dims[0] * 2.36, this.data.dims[1]] : [this.data.dims[0], this.data.dims[1]]; }
    stepPress(now) {
      this.pressAnims = this.pressAnims.filter(a => {
        const t = (now - a.t0) / 220, p = a.m.userData.press;
        const k = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.65);
        a.m.position.copy(a.m.userData.base).addScaledVector(p.axis, p.depth * k);
        if (t >= 1) { a.m.position.copy(a.m.userData.base); return false; }
        return true;
      });
    }
    update(now) {
      // 按键动画
      this.pressAnims = this.pressAnims.filter(a => {
        const t = (now - a.t0) / 220, p = a.m.userData.press;
        const k = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.65);
        a.m.position.copy(a.m.userData.base).addScaledVector(p.axis, p.depth * k);
        if (t >= 1) { a.m.position.copy(a.m.userData.base); return false; }
        return true;
      });
      if (this.muteNub && this.muteNub.userData.target !== undefined) this.muteNub.position.z += (this.muteNub.userData.target - this.muteNub.position.z) * 0.25;
      // 屏幕亮度
      if (this.screenMat) {
        const target = this.teardownDisconnected ? 0 : this.os.brightness();
        this.screenMat.emissiveIntensity += (target - this.screenMat.emissiveIntensity) * 0.2;
        const want = !this.teardownDisconnected && (target > 0 || this.screenMat.emissiveIntensity > 0.005) ? this.os.texture : null;
        if (this.screenMat.emissiveMap !== want) { this.screenMat.emissiveMap = want; this.screenMat.needsUpdate = true; }
      }
      if (this.clipMesh) {
        // 初代：底部黑色塑料（世界坐标裁剪平面跟随机身）
        const pl = this.clipMesh.material.clippingPlanes[0];
        const nrm = new T.Vector3(0, -1, 0).applyQuaternion(this.group.getWorldQuaternion(new T.Quaternion()));
        const pt = new T.Vector3(0, this.clipMesh.userData.clipY, 0); this.root.localToWorld(pt);
        pl.setFromNormalAndCoplanarPoint(nrm, pt);
      }
    }
    dispose() {
      this.disposables.forEach(x => x.dispose && x.dispose());
      if (this.group.parent) this.group.parent.remove(this.group);
    }
  }

  // ---------- 折叠屏（iPhone Duo） ----------
  // 展开时两半并排、内屏朝 +z；左半绕铰链轴（x=0, z=t/2+δ）旋转 180° 合上，外屏在左半背面。
  class FoldPhoneModel extends PhoneModel {
    build() {
      const d = this.data, f = d.fold, col = d.colors[this.colorIdx];
      const H = d.dims[0], t = f.t, hw = f.hw, g = f.gap, dl = f.delta;
      const xc = g + hw / 2, zp = t / 2 + dl;
      this.H = H; this.W = hw; this.D = t; this.xc = xc; this.zp = zp;
      const M = this.M = {
        frame: material(d.frameMat, col.frame),
        front: material('frontGlass', '#060607'),
        chrome: material('chrome', '#e9eaec'), chamfer: material('chrome', '#e9eaec'),
        dark: material('dark', '#0d0d0e'),
        darkGlass: new T.MeshPhysicalMaterial({ color: '#08090b', roughness: 0.1, metalness: 0.2, clearcoat: 1 }),
        ringDark: new T.MeshStandardMaterial({ color: '#141416', roughness: 0.35, metalness: 0.8 }),
        lensGlass: new T.MeshPhysicalMaterial({ color: '#06080c', roughness: 0.05, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 0.8, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520] }),
        iris: new T.MeshPhysicalMaterial({ color: '#1b2238', roughness: 0.1, metalness: 0.6, clearcoat: 1 }),
        ringPolish: material('steel', shade(col.frame, -0.05).getStyle()),
        flash: new T.MeshStandardMaterial({ color: '#efe7cc', roughness: 0.3, metalness: 0, emissive: '#000000' }),
        btn: material(d.frameMat, col.frame),
        backSolid: material(d.backMat, col.back)
      };
      const backMap = backTexture(d, col, hw, H);
      M.back = material(d.backMat, '#ffffff', { map: backMap });
      this.disposables.push(backMap);
      Object.values(M).forEach(m => this.disposables.push(m));

      const { P } = makeProfile({ profile: 'flat', flat: { polish: true } }, t);
      const R = d.corner, rh = f.hingeR;
      const half = (outer, backMat) => {
        const grp = new T.Group();
        const ol = outline(hw, H, outer === 'R' ? [R, rh, rh, R] : [rh, R, R, rh], d.exp, 18);
        const sw = new T.Mesh(sweep(ol, P, ['front', 'frame', 'back', 'chrome', 'chamfer']), [M.front, M.frame, backMat === M.back ? M.backSolid : M.front, M.chrome, M.chamfer]);
        sw.userData.part = 'body'; grp.add(sw); this.disposables.push(sw.geometry);
        const fc = new T.Mesh(new T.ShapeGeometry(new T.Shape(inset(ol, P[0].i))), M.front); fc.position.z = t / 2; grp.add(fc); this.disposables.push(fc.geometry);
        const bg = new T.ShapeGeometry(new T.Shape(inset(ol, P[P.length - 1].i))); planarUV(bg, hw, H); bg.rotateY(Math.PI);
        const bc = new T.Mesh(bg, backMat); bc.position.z = -t / 2; bc.userData.part = 'body'; grp.add(bc); this.disposables.push(bg);
        return grp;
      };
      // 固定的右半：背面是相机高原
      const right = half('R', M.back); right.position.x = xc; this.root.add(right);
      // 可翻转的左半：背面是外屏
      const pivot = new T.Group(); pivot.position.z = zp; this.root.add(pivot); this.pivot = pivot;
      const left = half('L', M.front); left.position.set(-xc, 0, -zp); pivot.add(left);
      // 铰链：压扁的半圆柱，合上时成为左侧圆润的书脊；两端按铰链侧圆角收成圆顶，避免方角凸出
      const hr = t + dl, L2 = H / 2 - 0.15, prof = [];
      for (let i = 0; i <= 16; i++) {
        const a = i / 16 * Math.PI / 2;
        prof.push(new T.Vector2(hr * Math.sin(a), -L2 + rh * (1 - Math.cos(a))));
      }
      for (let i = 16; i >= 0; i--) {
        const a = i / 16 * Math.PI / 2;
        prof.push(new T.Vector2(hr * Math.sin(a), L2 - rh * (1 - Math.cos(a))));
      }
      const hg = new T.LatheGeometry(prof, 48, Math.PI - 1.35, 2.7);
      const hinge = new T.Mesh(hg, M.frame); hinge.scale.x = f.spine / hr; hinge.position.z = zp; this.root.add(hinge); this.hinge = hinge; this.disposables.push(hg);

      // 内屏（左右两片，共用一张贴图；各片本地坐标 = 整块内屏坐标）
      // 屏幕圆角与机身圆角同心：半径 = 机身圆角 − 边框宽度
      const ids = displaySize({ display: f.inner }), ir = Math.max(1, R - (2 * (hw + g) - ids.sw) / 2);
      this.inner = { sw: ids.sw, sh: ids.sh };
      this.innerMat = this.screenMaterial();
      const mkPiece = (x0, x1, rs, parent, px, pz) => {
        const geo = new T.ShapeGeometry(rrShape4(x1 - x0, ids.sh, rs, (x0 + x1) / 2), 12); planarUV(geo, ids.sw, ids.sh);
        const m = new T.Mesh(geo, this.innerMat); m.position.set(px, 0, pz); m.userData.part = 'screen';
        parent.add(m); this.parts.push(m); this.disposables.push(geo); return m;
      };
      this.innerR = mkPiece(0.05, ids.sw / 2, [ir, 0.01, 0.01, ir], right, -xc, t / 2 + 0.03);
      this.innerL = mkPiece(-ids.sw / 2, -0.05, [0.01, ir, ir, 0.01], left, xc, t / 2 + 0.03);
      // 外屏：左半背面，网格旋转 180° 使其本地坐标从外侧看是正向
      const ods = displaySize({ display: f.outer }), ob = Math.min(hw - ods.sw, H - ods.sh) / 2;
      const or = Math.max(1, R - ob), orh = Math.max(0.6, rh - ob);
      this.outer = { sw: ods.sw, sh: ods.sh };
      this.outerMat = this.screenMaterial();
      // 网格旋转 180° 后本地右侧 = 机身外侧（大圆角），左侧 = 铰链侧（小圆角）
      const og = new T.ShapeGeometry(rrShape4(ods.sw, ods.sh, [or, orh, orh, or]), 12); planarUV(og, ods.sw, ods.sh);
      const os = new T.Mesh(og, this.outerMat); os.rotation.y = Math.PI; os.position.set(0, 0, -t / 2 - 0.03); os.userData.part = 'screen';
      left.add(os); this.outerScreen = os; this.parts.push(os); this.disposables.push(og);

      // 右半的按键、接口、相机：临时把 root 指向右半
      const realRoot = this.root; this.root = right;
      const dd = Object.assign({}, d, { rear: f.rear, corner: R });
      this.buildButtons(dd, col, M, hw, H, t, 0);
      this.buildPorts(dd, M, hw, H, t, 0);
      this.buildRear(dd, col, M, hw, H, t);
      this.root = realRoot;

      this.fold = this.foldTarget = this.os.disp === 'inner' ? 0 : 1;
      this.applyFold();
    }
    screenMaterial() {
      const m = new T.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: null, roughness: 0.06, metalness: 0, toneMapped: false, envMapIntensity: 0.4 });
      m.emissiveIntensity = 0; this.disposables.push(m); return m;
    }
    get folded() { return this.fold > 0.999; }
    get unfolded() { return this.fold < 0.001; }
    get screen() { return this.unfolded ? this.innerR : this.outerScreen; }
    set screen(v) { }
    get sw() { return this.unfolded ? this.inner.sw : this.outer.sw; }
    set sw(v) { }
    get sh() { return this.unfolded ? this.inner.sh : this.outer.sh; }
    set sh(v) { }
    isActiveScreen(obj) { return this.unfolded ? (obj === this.innerL || obj === this.innerR) : (this.folded && obj === this.outerScreen); }
    viewDims() { return this.foldTarget > 0.5 ? [this.data.dims[0], this.data.dims[1]] : [this.data.fold.open[0], this.data.fold.open[1]]; }
    toggleFold() {
      this.foldTarget = this.foldTarget > 0.5 ? 0 : 1;
      this.foldT0 = performance.now(); this.foldFrom = this.fold;
      this.os.foldMoving = true;
    }
    applyFold() {
      const e = this.fold < 0.5 ? 2 * this.fold * this.fold : 1 - Math.pow(-2 * this.fold + 2, 2) / 2;
      this.pivot.rotation.y = Math.PI * e;
      this.hinge.rotation.y = Math.PI / 2 * e;
      this.root.position.set(-this.xc * e * 0.01, 0, -this.zp * e * 0.01);
    }
    update(now) {
      this.stepPress(now);
      if (this.foldT0 !== undefined) {
        const k = Math.min(1, (now - this.foldT0) / 1100);
        this.fold = this.foldFrom + (this.foldTarget - this.foldFrom) * k;
        this.applyFold();
        if (k >= 1) {
          this.foldT0 = undefined; this.fold = this.foldTarget; this.applyFold();
          this.os.foldMoving = false;
          this.os.setDisplay(this.foldTarget > 0.5 ? 'outer' : 'inner');
          this.onFoldDone && this.onFoldDone(this.foldTarget > 0.5);
        }
      }
      const b = this.os.foldMoving ? 0 : this.os.brightness();
      const set = (mat, on) => {
        const tg = on && !this.teardownDisconnected ? b : 0;
        // 开合时非当前屏幕立即熄灭；其余情况平滑过渡
        mat.emissiveIntensity = on ? mat.emissiveIntensity + (tg - mat.emissiveIntensity) * 0.2 : 0;
        const want = !this.teardownDisconnected && (tg > 0 || mat.emissiveIntensity > 0.005) ? this.os.texture : null;
        if (mat.emissiveMap !== want) { mat.emissiveMap = want; mat.needsUpdate = true; }
      };
      set(this.innerMat, this.unfolded && this.os.disp === 'inner');
      set(this.outerMat, this.folded && this.os.disp === 'outer');
    }
  }


  class MacModel {
    constructor(d, ci, os) {
      this.data=d;this.colorIdx=ci;this.os=os;this.group=new T.Group();this.root=new T.Group();this.root.scale.setScalar(.01);this.group.add(this.root);this.disposables=[];this.parts=[];this.build();
    }
    box(w,h,dep,x,y,z,mat,r=0){
      let geo;
      if(r>0){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);geo=new T.ExtrudeGeometry(s,{depth:dep,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:Math.min(r*.18,dep*.2),bevelThickness:Math.min(r*.18,dep*.2)});geo.translate(0,0,-dep/2);}
      else geo=new T.BoxGeometry(w,h,dep);
      const m=new T.Mesh(geo,mat);m.position.set(x,y,z);this.root.add(m);this.disposables.push(geo);return m;
    }
    mat(color,metal=.55,rough=.32){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});this.disposables.push(m);return m;}
    build(){
      const d=this.data,col=d.colors[this.colorIdx],form=d.macForm||'laptop',W=d.dims[1],H=d.dims[0],D=d.dims[2];
      const plastic=/imacg3|ibookg3|colorclassic|compact|crt/i.test(d.id+' '+form),metalness=plastic?.12:.82;
      const aluminum=this.mat(col.frame,metalness,plastic?.38:.27),dark=this.mat('#202126',.35,.32),black=this.mat('#08090b',.15,.18),key=this.mat('#34363b',.35,.48),silver=this.mat('#d7d9dc',.8,.25);
      this.H=H;this.W=W;this.D=D;this.screen=null;
      const screenMat=new T.MeshBasicMaterial({map:this.os.texture,color:0xffffff,side:T.DoubleSide});
      this.disposables.push(screenMat);
      const makeScreen=(w,h,x,y,z,bezel=7)=>{
        this.box(w+bezel*2,h+bezel*2,5,x,y,z,dark,5);
        const geo=new T.PlaneGeometry(w,h),mesh=new T.Mesh(geo,screenMat);mesh.position.set(x,y,z+3);this.root.add(mesh);this.disposables.push(geo);this.screen=mesh;this.parts.push(mesh);
      };
      if(form==='laptop'||form==='laptop-notch'){
        const baseDepth=D,baseH=d.macBodyThickness||13,sw=W*.94,sh=sw*(d.display.pts[1]/d.display.pts[0]);
        this.box(W,baseH,baseDepth,0,baseH/2,0,aluminum,5);
        this.box(W*.88,1,baseDepth*.76,0,baseH+0.7,0,key,4);
        // Model-specific laptop keyboard deck: staggered rows, dedicated function row,
        // wide space bar, palm rest and glass trackpad instead of a generic 14x5 grid.
        const rowCounts=[14,14,13,12,10],kh=baseDepth*.082,gapy=kh*.20;
        rowCounts.forEach((count,ry)=>{
          const kw=Math.min(W*.057,W*.84/count),rowWidth=count*kw*.9+(count-1)*kw*.11;
          for(let cx=0;cx<count;cx++){
            const x=(cx-(count-1)/2)*(rowWidth/count),z=-baseDepth*.34+ry*(kh+gapy);
            const wide=(ry===4&&cx===4)?1.75:1;
            this.box(kw*.88*wide,1.35,kh*.88,x,baseH+1.85,z,key,1.25);
          }
        });
        const trackpad=this.mat('#aeb4bc',.18,.2);
        const vintagePointer=/powerbook(100|140|170|duo|520)|portable/i.test(d.id);
        if(vintagePointer){
          const ball=this.mat('#c9cbd0',.55,.22),ring=this.mat('#4b4e53',.7,.3);
          const radius=Math.max(7,baseDepth*.07),cy=baseH+1.8,cz=baseDepth*.31;
          const trackball=new T.Mesh(new T.SphereGeometry(radius,28,20),ball);trackball.position.set(0,cy,cz);this.root.add(trackball);this.disposables.push(trackball.geometry);
          this.box(W*.24,1.2,baseDepth*.12,0,baseH+1.5,baseDepth*.18,ring,3);
        }else{
          this.box(W*.34,1.15,baseDepth*.235,0,baseH+1.65,baseDepth*.29,trackpad,4);
          const padEdge=this.mat('#737a84',.45,.35);
          this.box(W*.342,.35,baseDepth*.237,0,baseH+1.25,baseDepth*.29,padEdge,4);
        }
        if(/touchbar|macbookpro-13-2019|macbookpro-16-2019/i.test(d.id)){
          const touch=this.mat('#090a0d',.12,.12),tw=W*.72,td=baseDepth*.075;
          this.box(tw,1.1,td,0,baseH+1.7,-baseDepth*.015,touch,2);
        }
        if(d.id.includes('macbookneo')){
          const accent=this.mat(col.frame,.35,.28);this.box(W*.98,.9,baseDepth*.98,0,baseH*.1,0,accent,4);
        }
        // Side I/O: USB-C / USB-A / audio apertures vary by era.
        const portMat=this.mat('#17191d',.25,.48),sideCount=d.year>=2016?2:3;
        for(let i=0;i<sideCount;i++){
          const zz=-baseDepth*.30+i*baseDepth*.25;
          this.box(5,2.4,8,-W/2-1,baseH*.58,zz,portMat,1);
          this.box(5,2.4,8,W/2+1,baseH*.58,zz,portMat,1);
        }
        if(d.year>=2021){
          this.box(4,2.2,12,-W/2-1,baseH*.62,-baseDepth*.36,portMat,1);
          this.box(4,2.2,12,W/2+1,baseH*.62,-baseDepth*.36,portMat,1);
        }
        const screenY=baseH+sh/2+4,screenZ=-baseDepth*.47;
        this.box(W,sh+12,7,0,screenY,screenZ,dark,6);
        const geo=new T.PlaneGeometry(sw,sh),mesh=new T.Mesh(geo,screenMat);mesh.position.set(0,screenY,screenZ+4);this.root.add(mesh);this.disposables.push(geo);this.screen=mesh;this.parts.push(mesh);
        const hinge=this.box(W*.82,4,8,0,baseH+2,-baseDepth*.45,aluminum,2);hinge.rotation.x=.12;
        const cameraMat=this.mat('#08090c',.05,.1);
        this.box(3.2,2,1.2,0,screenY+sh/2-2,screenZ+4.8,cameraMat,1);
        if(form==='laptop-notch'){const notch=this.mat('#050506',.1,.12);this.box(W*.16,5,1,0,screenY+sh/2-1,screenZ+4.8,notch,2);}
        // root is already scaled by 0.01; translate in scene metres, not model millimetres.
        this.root.position.y=-screenY*.01;
      }else if(form==='imac'||form==='imac-slim'){
        const sw=W*.91,sh=sw*(d.display.pts[1]/d.display.pts[0]),bezel=form==='imac-slim'?10:22;
        this.box(W,sh+bezel*2,D,0,H*.16,0,aluminum,form==='imac-slim'?9:5);
        if(d.id.includes('imacg3')){
          const shell=new T.Mesh(new T.SphereGeometry(W*.49,48,32),aluminum);shell.scale.set(1,.72,.72);shell.position.set(0,H*.16,-D*.15);this.root.add(shell);this.disposables.push(shell.geometry);
        }
        makeScreen(sw,sh,0,H*.16, D/2+1,bezel*.22);
        const stand=this.box(W*.18,H*.17,D*.18,0,-H*.28,-D*.05,aluminum,5);
        this.box(W*.34,7,D*.26,0,-H*.39,0,aluminum,4);
      }else if(form==='imac-arm'){
        const radius=W*.25;
        const dome=new T.Mesh(new T.SphereGeometry(radius,48,32),aluminum);dome.position.set(0,-H*.28,0);this.root.add(dome);this.disposables.push(dome.geometry);
        const arm=this.box(W*.14,H*.32,D*.12,0,-H*.04,-D*.22,aluminum,6);
        const sw=W*.9,sh=sw*(d.display.pts[1]/d.display.pts[0]);makeScreen(sw,sh,0,H*.29,0,18);
      }else if(form==='appletv-theater'){
        const tvW=1200,tvH=675,tvD=34,bezel=13,standW=210,standH=105;
        this.box(tvW+bezel*2,tvH+bezel*2,tvD,0,tvH/2+standH+35,0,black,12);
        const tvGeo=new T.PlaneGeometry(tvW,tvH),tvMesh=new T.Mesh(tvGeo,screenMat);tvMesh.position.set(0,tvH/2+standH+35,tvD/2+1);this.root.add(tvMesh);this.disposables.push(tvGeo);this.screen=tvMesh;this.parts.push(tvMesh);
        this.box(standW,standH,standW*.72,0,standH/2,0,aluminum,10);this.box(standW*1.8,14,standW,0,7,0,aluminum,7);
        const boxW=250,boxH=Math.max(23,d.dims[0]),boxD=250,boxY=-boxD*.72;
        this.box(boxW,boxH,boxD,-420,boxH/2,boxY,aluminum,Math.max(3,boxH*.25));
        const port=this.mat('#08090b',.1,.6);this.box(boxW*.3,3,2,-420,boxH*.52,boxD/2+1+boxY,port,1);
        const led=this.mat('#9bbcff',.2,.25);this.box(5,3,1,-420,boxH*.22,boxD/2+2+boxY,led,1);
        const remote=this.mat('#202226',.25,.22);this.box(42,12,155,420,8,-boxD*.72,remote,8);
        const pad=this.mat('#4b4e54',.2,.3);this.box(29,2,29,420,15,-boxD*.72+35,pad,14);
        for(let i=0;i<3;i++)this.box(7,1.5,7,420+(i-1)*12,15,-boxD*.72+83,this.mat('#777b82',.1,.5),3);
        this.H=tvH+standH+100;this.W=tvW+boxW+465;this.D=boxD+tvD;
      }else if(form==='compact'||form==='crt'){
        this.box(W,H,D,0,0,0,aluminum,form==='compact'?18:24);
        const sw=W*.78,sh=sw*(d.display.pts[1]/d.display.pts[0]);makeScreen(sw,sh,0,H*.02,D/2+1,16);
        const chin=this.mat('#aaa99f',.3,.55);this.box(W*.72,H*.06,3,0,-H*.39,D/2+3,chin,3);
        const slot=this.box(W*.18,3,2,0,-H*.44,D/2+3,dark,1);
        if(form==='crt'||d.display.tech?.includes('CRT')){
          const vent=this.mat('#55564f',.2,.7);for(let i=0;i<9;i++)this.box(W*.42,1.2,2,0,-H*.25+i*H*.018,D/2+3.2,vent,.4);
          this.box(7,7,2,W*.34,-H*.43,D/2+3.5,black,3);
        }else{
          const logo=this.mat('#d9dce0',.75,.25);
          this.box(W*.055,H*.035,1.2,0,-H*.39,D/2+4,logo,2);
          const camera=this.mat('#08090c',.05,.1);this.box(5,5,1,0,H*.16+sh/2-8,D/2+4, camera,2);
        }
      }else if(form==='mini'||form==='studio'||form==='desktop'){
        const lowProfile=form==='desktop';
        this.box(W,H,D,0,H/2,0,aluminum,lowProfile?6:form==='mini'?13:18);
        const port=this.mat('#22252a',.3,.5);
        if(lowProfile){
          this.box(W*.48,3,2,0,H*.58,D/2+1,port,1);
          this.box(W*.12,H*.12,2,W*.36,H*.5,D/2+1,black,2);
          for(let i=0;i<6;i++)this.box(2,4,2,-W*.35+i*W*.12,H*.2,D/2+1,port,1);
        }else{
          for(let i=0;i<4;i++)this.box(3,5,2,-W*.3+i*W*.2,H*.45,D/2+1,port,1);
          const logo=this.mat('#e5e6e8',.7,.25);this.box(W*.3,1,1,0,H*.5,D*.2,logo,2);
        }
        const mw=470,mh=265,mx=W*.5+mw*.5+35,my=H+mh/2+(lowProfile?32:60),mz=-35;this.box(mw+18,mh+18,12,mx,my,mz,aluminum,8);
        const mg=new T.PlaneGeometry(mw,mh),mm=new T.Mesh(mg,screenMat);mm.position.set(mx,my,mz+7);this.root.add(mm);this.disposables.push(mg);this.screen=mm;
        this.box(12,95,12,mx,my-mh/2-50,mz,aluminum,4);this.box(130,8,70,mx,my-mh/2-100,mz+15,aluminum,5);
      }else{
        this.box(W,H,D,0,H/2,0,aluminum,form==='tower'?12:8);
        const face=this.mat('#34373b',.65,.38);this.box(W*.86,H*.9,2,0,H/2,D/2+1,face,5);
        for(let i=0;i<6;i++)this.box(W*.7,1,1,0,H*.25+i*H*.09,D/2+3,dark,0);
        this.box(W*.12,H*.12,3,0,H*.84,D/2+3,silver,4);
        const mw=470,mh=265,mx=W*.5+mw*.5+35,my=H*.84,mz=-D*.35;this.box(mw+18,mh+18,12,mx,my,mz,aluminum,8);
        const mg=new T.PlaneGeometry(mw,mh),mm=new T.Mesh(mg,screenMat);mm.position.set(mx,my,mz+7);this.root.add(mm);this.disposables.push(mg);this.screen=mm;
        this.box(12,95,12,mx,my-mh/2-50,mz,aluminum,4);this.box(130,8,70,mx,my-mh/2-100,mz+15,aluminum,5);
      }
      if(this.screen){
        this.sw=this.screen.geometry.parameters.width;
        this.sh=this.screen.geometry.parameters.height;
        this.screen.userData.part='screen';
        this.screen.userData.macDisplay=true;
        this.screen.renderOrder=3;
        this.screen.material=screenMat;
      }
      // Real, separately clickable Mac power control. On notebooks it is the upper-right key;
      // on compact/desktop cases it is a physical front-panel switch.
      let power;
      if(form==='laptop'||form==='laptop-notch'){
        power=this.box(Math.max(8,W*.034),1.5,Math.max(8,D*.11),W*.43, (d.macBodyThickness||13)+1.8, -D*.31,silver,2);
      }else{
        power=this.box(Math.max(9,W*.055),Math.max(9,H*.055),3,W*.34,H*.84,D/2+3,silver,3);
      }
      power.userData.part='power';
      this.group.userData.macForm=form;
    }
    isActiveScreen(obj){return !!this.screen&&obj===this.screen;}
    setFlash(){}

    setMute(){}
    press(part){this.lastPressedPart=part||null;if(part==='power')this.powerDown=true;}
    viewDims(){this.group.updateMatrixWorld(true);const b=new T.Box3().setFromObject(this.group),s=b.getSize(new T.Vector3());return [Math.max(1,s.y*100),Math.max(1,s.x*100)];}
    update(){}
    stepPress(){}
    dispose(){if(this.group.parent)this.group.parent.remove(this.group);this.disposables.forEach(x=>x.dispose&&x.dispose());}
  }

  class VisionProModel {
    constructor(d,ci,os){
      this.data=d;this.colorIdx=ci;this.os=os;this.group=new T.Group();this.root=new T.Group();this.root.scale.setScalar(.01);this.group.add(this.root);this.disposables=[];this.parts=[];this.H=95;this.W=150;this.D=105;this.screen=null;this.build();
    }
    mat(color,metal=.35,rough=.28,extra={}){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:rough,...extra});this.disposables.push(m);return m;}
    box(w,h,dep,x,y,z,mat,r=2){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const g=new T.ExtrudeGeometry(s,{depth:dep,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:Math.min(r*.22,dep*.18),bevelThickness:Math.min(r*.22,dep*.18)});g.translate(0,0,-dep/2);const m=new T.Mesh(g,mat);m.position.set(x,y,z);this.root.add(m);this.disposables.push(g);return m;}
    tube(points,radius,mat){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const geo=new T.TubeGeometry(curve,64,radius,12,false);const mesh=new T.Mesh(geo,mat);this.root.add(mesh);this.disposables.push(geo);return mesh;}
    build(){
      const col=this.data.colors[this.colorIdx],frame=this.mat(col.frame,.82,.24),glass=this.mat('#050609',.32,.12, {metalness:.25,roughness:.12}),dark=this.mat('#17191d',.22,.42),foam=this.mat('#202329',.05,.9),fabric=this.mat('#363a42',.08,.88),silver=this.mat('#c4c9d0',.8,.2),lens=this.mat('#111b29',.55,.12);
      // Curved visor frame and laminated black front glass.
      this.box(148,78,12,0,7,0,frame,23);
      this.box(144,73,3,0,8,7.4,glass,22);
      const glint=this.mat('#26313c',.3,.18,{transparent:true,opacity:.18});this.box(130,4,0.4,0,40,9.2,glint,2);
      // Outer-facing cover display: the powered-on visionOS canvas remains visible and touchable while the headset is not worn.
      this.sw=116;this.sh=58;
      this.screenMat=new T.MeshBasicMaterial({map:this.os.texture,color:0xffffff,side:T.DoubleSide,toneMapped:false});
      const displayGeo=new T.PlaneGeometry(this.sw,this.sh),display=new T.Mesh(displayGeo,this.screenMat);
      display.position.set(0,8,9.45);display.userData.part='screen';display.userData.visionOuterDisplay=true;this.root.add(display);this.screen=display;this.disposables.push(displayGeo,this.screenMat);
      this.powerButton=this.box(10,5,9,66,40,-1,silver,2);this.powerButton.userData.part='power';this.powerButton.userData.press={axis:new T.Vector3(0,0,-1),depth:1.2};this.powerButton.userData.base=this.powerButton.position.clone();
      // Lower optical bridge and symmetric outward-facing sensor apertures.
      this.box(91,16,7,0,-34,1,frame,7);
      const sensorPositions=[[-61,-22,10],[-43,-27,10],[-24,-30,10],[24,-30,10],[43,-27,10],[61,-22,10],[-67,5,10],[67,5,10]];
      sensorPositions.forEach((p,i)=>{const g=new T.CircleGeometry(i===0||i===7?3.5:2.4,32);const m=new T.Mesh(g,lens);m.position.set(p[0],p[1],p[2]);this.root.add(m);this.disposables.push(g);});
      // Light seal / face gasket behind the visor.
      this.box(139,70,13,0,8,-11,foam,22);
      this.box(126,58,5,0,8,-19,dark,20);
      // Side arms, speaker pods, crown and top button.
      for(const side of [-1,1]){
        this.box(8,14,56,side*73,6,-27,frame,4);
        const pod=new T.Mesh(new T.CylinderGeometry(10,10,19,48),dark);pod.rotation.z=Math.PI/2;pod.position.set(side*82,1,-33);this.root.add(pod);this.disposables.push(pod.geometry);
        const grille=this.mat('#555b64',.15,.75);for(let k=0;k<5;k++){const geo=new T.CircleGeometry(1.15,16),m=new T.Mesh(geo,grille);m.position.set(side*92,1+k*2.2,-33);m.rotation.y=Math.PI/2;this.root.add(m);this.disposables.push(geo);}
      }
      const crown=new T.Mesh(new T.CylinderGeometry(5.4,5.4,8,48),silver);crown.rotation.z=Math.PI/2;crown.position.set(78,32,-2);this.root.add(crown);this.disposables.push(crown.geometry);
      const crownCap=new T.Mesh(new T.CircleGeometry(4.1,40),dark);crownCap.rotation.y=Math.PI/2;crownCap.position.set(82.2,32,-2);this.root.add(crownCap);this.disposables.push(crownCap.geometry);
      this.box(13,5,11,-65,39,-4,frame,2);
      // Knitted rear strap and adjustable side connections.
      const strap=this.mat(this.data.year>=2025?'#555a63':'#454a52',.04,.92);
      this.tube([[-72,8,-31],[-84,16,-43],[-76,31,-62],[-40,38,-75],[0,39,-78],[40,38,-75],[76,31,-62],[84,16,-43],[72,8,-31]],5.8,strap);
      const knit=this.mat('#777d86',.02,.95);this.tube([[-69,12,-35],[-55,30,-64],[0,33,-72],[55,30,-64],[69,12,-35]],1.1,knit);
      // Inner binocular display surfaces; the actual wearer view is rendered by the spatial UI.
      const innerMat=new T.MeshBasicMaterial({map:this.os.texture,side:T.DoubleSide});this.disposables.push(innerMat);
      const innerGeo=new T.PlaneGeometry(104,49),inner=new T.Mesh(innerGeo,innerMat);inner.position.set(0,8,-24);inner.rotation.y=Math.PI;inner.userData.part='vision-inner-display';this.root.add(inner);this.screen=inner;
      this.root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
    }
    viewDims(){return [105,155];}
    setFlash(){}
    setMute(){}
    press(){}
    isActiveScreen(obj){return obj===this.screen;}
    update(){
      if(this.screenMat){const target=this.os.brightness();this.screenMat.opacity=target>0?1:0.08;this.screenMat.needsUpdate=false;}
      if(this.powerButton?.userData.press){const p=this.powerButton.userData.press;this.powerButton.position.copy(this.powerButton.userData.base).addScaledVector(p.axis,p.depth*(this.powerDown?1:0));}
    }
    stepPress(){}
    dispose(){if(this.group.parent)this.group.parent.remove(this.group);this.disposables.forEach(x=>x.dispose&&x.dispose());}
  }


  class WindowsWorkstationModel {
    constructor(d,ci,os){
      this.data=d;this.colorIdx=ci;this.os=os;this.group=new T.Group();this.root=new T.Group();
      this.root.scale.setScalar(.01);this.group.add(this.root);this.disposables=[];this.parts=[];
      this.powerDown=false;this.build();
    }
    mat(color,metal=.12,rough=.42){const m=new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});this.disposables.push(m);return m;}
    box(w,h,dep,x,y,z,mat,r=0){
      let geo;
      if(r){
        const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);
        s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);
        s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);
        s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);
        s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
        geo=new T.ExtrudeGeometry(s,{depth:dep,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:Math.min(r*.18,dep*.12),bevelThickness:Math.min(r*.18,dep*.12)});
        geo.translate(0,0,-dep/2);
      }else geo=new T.BoxGeometry(w,h,dep);
      const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);this.root.add(mesh);this.disposables.push(geo);return mesh;
    }
    cable(points,color='#24272b',radius=2){
      const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
      const geo=new T.TubeGeometry(curve,28,radius,7,false),mat=this.mat(color,.12,.5),mesh=new T.Mesh(geo,mat);
      this.root.add(mesh);return mesh;
    }
    build(){
      const d=this.data,year=Number(d.year)||1985,crt=/CRT|复刻/i.test(d.monitorModel||'');
      const lcdEra=year<2007?'early-lcd':year<2013?'wide-lcd':year<2020?'business-lcd':'nearless-lcd';
      this.monitorForm=crt?'convex-crt':lcdEra;
      this.hostForm=year<1992?'horizontal-desktop':year<2005?'beige-tower':year<2015?'thinkcentre-tower':year<2023?'thinkcentre-m':'neo-ultra';
      const old=year<2005,frameColor=d.colors?.[this.colorIdx]?.frame||'#25282d';
      const body=this.mat(frameColor,old?.06:.38,old?.64:.34),dark=this.mat('#111318',.18,.32);
      const bezel=this.mat(crt?'#c9c4b7':year<2013?'#292b2e':'#171a1f',old?.04:.22,.48);
      const stand=this.mat(crt?'#aaa596':year<2007?'#33363a':'#3a3e44',.22,.38);
      const keyBody=this.mat(old?'#c4c0b4':'#25282d',.08,.56),keyTop=this.mat(old?'#e1ded4':'#aeb4bd',.12,.46);
      const silver=this.mat('#aeb4bc',.52,.3),mx=-150,my=110;
      const inch=Number(d.display?.inch)||24,aspect=(d.display?.pts?.[0]||16)/(d.display?.pts?.[1]||9);
      const mw=crt?inch*23.2+20:Math.max(365,Math.min(625,inch*22.2)),mh=crt?mw*.78:mw/aspect;
      const mz=crt?112:year<2007?76:year<2013?58:year<2020?43:31;
      const bezelScale=crt?.81:year<2007?.84:year<2013?.88:year<2020?.92:.955;
      const sw=mw*bezelScale,sh=sw/aspect;
      if(crt){
        this.box(mw,mh,mz,mx,my,-17,body,27);
        this.box(mw*.92,mh*.87,15,mx,my,38,bezel,22);
        this.box(mw*.76,mh*.13,8,mx,my-mh*.39,48,body,5);
        // CRT glass has a subtle convex face rather than a flat LCD plane.
      }else{
        this.box(mw,mh,mz,mx,my,0,body,year<2007?12:year<2013?8:5);
        this.box(mw*.965,mh*.94,5,mx,my+2,mz/2+2,bezel,year<2013?6:3);
        if(year>=2019)this.box(mw*.98,mh*.018,2,mx,my+mh*.475,mz/2+4,dark,1);
      }
      const screenGeo=new T.PlaneGeometry(sw,sh,crt?28:1,crt?20:1);
      if(crt){
        const pos=screenGeo.attributes.position;
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i)/(sw/2),y=pos.getY(i)/(sh/2);
          pos.setZ(i,7.5*Math.max(0,1-x*x)*Math.max(0,1-y*y));
        }
        pos.needsUpdate=true;screenGeo.computeVertexNormals();
      }
      const screenMat=new T.MeshBasicMaterial({map:this.os.texture,color:0xffffff,side:T.DoubleSide});
      this.disposables.push(screenGeo,screenMat);this.screen=new T.Mesh(screenGeo,screenMat);
      this.screen.position.set(mx,my+5,crt?48:mz/2+5);this.screen.userData.part='screen';
      this.screen.name='Lenovo monitor touch display';this.root.add(this.screen);this.parts.push(this.screen);
      // Lenovo badge and era-specific on-screen-display controls.
      const badgeCanvas=document.createElement('canvas');badgeCanvas.width=256;badgeCanvas.height=64;
      const badgeCtx=badgeCanvas.getContext('2d');badgeCtx.clearRect(0,0,256,64);
      badgeCtx.fillStyle=crt?'#5c5b55':'#aeb5bf';badgeCtx.font='bold 34px Arial';badgeCtx.textBaseline='middle';badgeCtx.fillText('Lenovo',8,33);
      const badgeTexture=new T.CanvasTexture(badgeCanvas);badgeTexture.encoding=T.sRGBEncoding;
      const badgeMat=new T.MeshBasicMaterial({map:badgeTexture,transparent:true,depthWrite:false});
      const badgeGeo=new T.PlaneGeometry(54,14),badge=new T.Mesh(badgeGeo,badgeMat);
      badge.position.set(mx-mw*.32,my-mh*.465,crt?49:mz/2+6);this.root.add(badge);
      this.disposables.push(badgeTexture,badgeMat,badgeGeo);
      if(crt){
        for(let i=0;i<13;i++)this.box(3,mh*.42,2,mx-mw*.44+i*8,my, -mz/2-1,dark,1);
        for(let i=0;i<4;i++){const btn=new T.Mesh(new T.CylinderGeometry(4,4,3,16),silver);btn.rotation.x=Math.PI/2;btn.position.set(mx+mw*.29+i*11,my-mh*.43,51);this.root.add(btn);this.disposables.push(btn.geometry);}
        this.box(190,32,176,mx,my-mh/2-37,8,body,8);
      }else{
        const stemH=year<2007?84:year<2013?108:year<2020?122:112;
        this.box(year<2013?54:38,stemH,year<2007?48:34,mx,my-mh/2-stemH/2-3,0,stand,year<2013?5:3);
        const baseW=year<2007?235:year<2013?245:year<2020?260:275;
        this.box(baseW,15,year<2013?170:155,mx,my-mh/2-stemH-14,12,stand,year<2013?8:5);
        if(year>=2019){this.box(mw*.97,3,2,mx,my-mh*.49,mz/2+5,dark,1);}
        for(let i=0;i<5;i++)this.box(2,3,2,mx+mw*.34+i*5,my-mh*.47,mz/2+5,silver,1);
      }
      // Rear I/O strip changes from VGA-era connectors to DisplayPort / HDMI / USB-C.
      const rearZ=-(mz/2+5),monitorId=String(d.monitorModel||''),ports=/CRT|复刻/i.test(monitorId)?['VGA']:monitorId.includes('L170')?['VGA']:monitorId.includes('L1900')||monitorId.includes('L193p')?['VGA','DVI']:monitorId.includes('L2440x')?['VGA','DVI','DP','USB']:monitorId.includes('L2321x')?['VGA','DP','USB']:monitorId.includes('LT2423')?['VGA','HDMI']:['DP','HDMI','USB-C'];
      ports.forEach((p,i)=>{
        const w=p==='VGA'?22:16,h=p==='VGA'?14:10;
        this.box(w,h,4,mx-mw*.25+i*31,my-mh*.27,rearZ,dark,2);
      });
      // Lenovo desktop host: horizontal beige desktop, full tower, ThinkCentre tower, then compact Neo Ultra.
      const host=this.hostForm;
      const dims=host==='horizontal-desktop'?[390,132,390]:host==='beige-tower'?[190,390,380]:host==='thinkcentre-tower'?[188,420,405]:host==='thinkcentre-m'?[178,390,365]:[190,260,250];
      const [tw,th,td]=dims,tx=390,ty=host==='horizontal-desktop'?-270:-35;
      const hostMat=this.mat(year<2015?'#b9b4a7':'#24282e',year<2015?.04:.42,.55);
      this.box(tw,th,td,tx,ty,0,hostMat,host==='neo-ultra'?10:host==='horizontal-desktop'?12:7);
      const frontZ=td/2+3;
      this.box(tw*.83,th*.92,5,tx,ty,frontZ,dark,host==='horizontal-desktop'?5:3);
      if(host==='horizontal-desktop'){
        this.box(tw*.62,th*.25,7,tx,ty+th*.2,frontZ+4,bezel,2);
        this.box(tw*.44,7,5,tx,ty-th*.05,frontZ+8,silver,1);
        this.box(18,18,5,tx+tw*.31,ty-th*.05,frontZ+8,silver,2);
      }else if(year<2005){
        this.box(tw*.62,th*.13,8,tx,ty+th*.31,frontZ+4,bezel,2);
        this.box(tw*.38,th*.07,6,tx,ty+th*.16,frontZ+8,silver,2);
        this.box(tw*.18,th*.045,5,tx,ty+th*.03,frontZ+8,silver,2);
        this.box(tw*.12,th*.04,4,tx,ty-th*.12,frontZ+8,silver,1);
      }else{
        const ventRows=host==='neo-ultra'?9:14;
        for(let i=0;i<ventRows;i++)this.box(tw*.54,2,2,tx,ty+th*.29-i*(host==='neo-ultra'?9:10),frontZ+5,dark,1);
        if(host==='neo-ultra'){this.box(tw*.68,th*.17,7,tx,ty-th*.25,frontZ+7,hostMat,3);}
        else this.box(tw*.48,5,3,tx,ty-th*.34,frontZ+7,silver,1);
      }
      const pgeo=new T.CylinderGeometry(host==='neo-ultra'?8:10,host==='neo-ultra'?8:10,5,24);
      const pmat=this.mat('#25292e',.3,.25);this.powerLed=this.mat('#4ccf91',.1,.3);
      this.powerButton=new T.Mesh(pgeo,pmat);this.powerButton.rotation.x=Math.PI/2;
      this.powerButton.name='Lenovo tower power';
      this.powerButton.position.set(tx+tw*.29,ty-th*.39,frontZ+8);
      this.powerButton.userData={part:'power',base:this.powerButton.position.clone(),press:{axis:new T.Vector3(0,0,-1),depth:2}};
      this.root.add(this.powerButton);this.disposables.push(pgeo);
      const ledGeo=new T.CircleGeometry(4,20),ledMesh=new T.Mesh(ledGeo,this.powerLed);ledMesh.position.set(tx-tw*.29,ty-th*.39,frontZ+7);this.root.add(ledMesh);this.parts.push(ledMesh);this.powerLedMesh=ledMesh;this.disposables.push(ledGeo);
      // Keyboard generations: tall beige mechanical caps become compact dark low-profile keys.
      const keyboardY=host==='horizontal-desktop'?-445:-245,keyboardW=year<2005?380:310,keyboardD=year<2005?132:100;
      this.box(keyboardW,year<2005?20:13,keyboardD,25,keyboardY,142,keyBody,5);
      const cols=year<2005?16:17,rows=year<2005?5:5,capW=year<2005?16:13,capD=year<2005?14:10;
      const capGeo=new T.BoxGeometry(capW,2,capD),keyCount=cols*rows,keys=new T.InstancedMesh(capGeo,keyTop,keyCount),keyDummy=new T.Object3D();
      let keyIndex=0;for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        const x=25-keyboardW*.43+col*(keyboardW*.86/(cols-1)),y=keyboardY+12-row*3.2,z=142-keyboardD*.42+row*(keyboardD*.82/(rows-1));
        keyDummy.position.set(x,y,z);keyDummy.updateMatrix();keys.setMatrixAt(keyIndex++,keyDummy.matrix);
      }
      keys.instanceMatrix.needsUpdate=true;keys.name='Lenovo keyboard keycaps';this.root.add(keys);this.disposables.push(capGeo);this.parts.push(keys);this.keyboardKeys=keys;
      const mouseMat=this.mat(year<2005?'#c6c1b5':'#34383e',.18,.36),mouseGeo=new T.SphereGeometry(year<2005?27:23,20,12);
      const mouse=new T.Mesh(mouseGeo,mouseMat);mouse.scale.set(.72,1,.9);mouse.position.set(260,keyboardY+7,145);this.root.add(mouse);this.disposables.push(mouseGeo);
      // Visible cable bundle links the workstation tower to its display and input devices.
      this.cable([[tx-tw*.48,ty,0],[tx-80,ty+45,-20],[mx+mw*.42,my-mh*.28,-25],[mx+mw*.35,my-mh*.34,rearZ]],year<2010?'#c5c0b4':'#292d33',2.2);
      this.cable([[tx-tw*.48,ty-th*.25,0],[250,-210,80],[100,-300,135]],year<2005?'#c5c0b4':'#292d33',1.7);
      this.H=Math.max(mh+470,th+420);this.W=mw+tw+220;this.D=Math.max(td,mz)+210;
    }
    isActiveScreen(obj){return obj===this.screen;}
    viewDims(){return [this.H,this.W];}
    setFlash(){} setMute(){}
    press(part){this.lastPressedPart=part||null;if(part==='power'){this.powerDown=true;this.powerDownUntil=performance.now()+145;}}
    update(now=performance.now()){
      if(this.powerDown&&now>=this.powerDownUntil)this.powerDown=false;
      if(this.screen.material){this.screen.material.opacity=this.os.brightness()>0?1:.06;this.screen.material.transparent=this.os.brightness()<=0;}
      if(this.powerButton)this.powerButton.position.z=this.powerButton.userData.base.z+(this.powerDown?-2:0);
      if(this.powerLedMesh)this.powerLedMesh.visible=this.os.isOn?.()===true;
    }
    stepPress(){}
    dispose(){if(this.group.parent)this.group.parent.remove(this.group);this.disposables.forEach(x=>x.dispose&&x.dispose());}
  }

  window.createPhoneModel = (d, ci, os) => d.visionPro ? new VisionProModel(d,ci,os) : (d.windowsPC ? new WindowsWorkstationModel(d,ci,os) : (d.mac ? new MacModel(d, ci, os) : (d.fold ? new FoldPhoneModel(d, ci, os) : new PhoneModel(d, ci, os))));
  window.PhoneModel = PhoneModel;
  window.displaySize = displaySize;
})();
