/* Apple 设备博物馆 —— iPhone / iPod touch / iPad 场景与交互 */
(function () {
  const T = THREE;
  T.ColorManagement.legacyMode = false;
  const PH = window.PHONES;
  const $ = s => document.querySelector(s);
  function radialTex(stops) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new T.CanvasTexture(canvas);
    texture.encoding = T.sRGBEncoding;
    return texture;
  }
  document.getElementById('logoPath').setAttribute('d', window.APPLE_PATH);

  // ---------- 渲染器 ----------
  const stage = $('#stage');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;
  stage.prepend(renderer.domElement);

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  const camera = new T.PerspectiveCamera(30, 1, 0.05, 200);
  camera.position.set(0, 0.15, 4.2);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.enablePan = false; controls.minDistance = 0.8; controls.maxDistance = 9;
  controls.autoRotateSpeed = 1.2;

  const key = new T.DirectionalLight(0xffffff, 1.1); key.position.set(2.5, 3, 4); scene.add(key);
  const rim = new T.DirectionalLight(0xc8dcff, 0.9); rim.position.set(-3, 1.5, -3.5); scene.add(rim);
  scene.add(new T.HemisphereLight(0xffffff, 0x202024, 0.25));

  // 无圆形展台：手机直接置于无缝暗色摄影棚地面上
  const focusRoot = new T.Group(); scene.add(focusRoot);
  const holder = new T.Group(); focusRoot.add(holder);

  const lineupRoot = new T.Group(); lineupRoot.visible = false; scene.add(lineupRoot);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 12), new T.MeshBasicMaterial({ map: radialTex([[0, 'rgba(60,60,70,0.55)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.002; lineupRoot.add(floor);

  // ---------- 展品缓存 ----------
  const cache = {};
  let cur = null, curIdx = 0, mode = 'focus', activeMuseum = 'apple';
  const visibleIndices=()=>PH.map((d,i)=>({d,i})).filter(x=>activeMuseum==='android'?x.d.museum==='android':activeMuseum==='windows'?x.d.museum==='windows':x.d.museum!=='android'&&x.d.museum!=='windows').map(x=>x.i);
  const isVisibleDevice=d=>activeMuseum==='android'?d.museum==='android':activeMuseum==='windows'?d.museum==='windows':d.museum!=='android'&&d.museum!=='windows';
  function entry(i) {
    const d = PH[i];
    let e = cache[d.id];
    if (!e) {
      const os = new PhoneOS(d);
      if(d.nativeAndroid)os.setAndroidMode(d.androidVersion);
      if(d.watchBands?.length)d.watchBandStyle=d.watchBands[0].id;
      e = cache[d.id] = { d, i, os, colorIdx: 0, bandIdx: 0, model: null };
      os.colorFrontWhite = d.colors[0].front === 'white';
      os.onFlash = on => e.model && e.model.setFlash(on);
      os.onMute = m => { e.model && e.model.setMute(m); if (e === cur) updateControls(); };
      os.onChange = () => { if (e === cur) updateControls(); };
    }
    if (!e.model) e.model = createPhoneModel(d, e.colorIdx, e.os);
    e.model.onFoldDone = folded => { if (e === cur && mode === 'focus') { fitView(folded ? 'three' : 'front'); updateControls(); toast(folded ? '已合上：使用 5.4 英寸外屏' : '已展开：7.6 英寸内屏'); } };
    return e;
  }
  function setBand(e, bi) {
    if(!e.d.watchBands||!e.d.watchBands[bi])return;
    const parent=e.model.group.parent,pos=e.model.group.position.clone(),rot=e.model.group.rotation.clone(),onFold=e.model.onFoldDone;
    e.bandIdx=bi;e.d.watchBandStyle=e.d.watchBands[bi].id;
    e.model.dispose();e.model=createPhoneModel(e.d,e.colorIdx,e.os);e.model.onFoldDone=onFold;
    e.model.setFlash(e.os.flashlight);e.model.group.position.copy(pos);e.model.group.rotation.copy(rot);
    if(parent)parent.add(e.model.group);
  }

  function setConnectivity(e, value) {
    if(!e.d.watchConnectivityOptions?.length)return;
    const parent=e.model.group.parent,pos=e.model.group.position.clone(),rot=e.model.group.rotation.clone(),onFold=e.model.onFoldDone;
    e.d.watchConnectivity=value;e.d.watchCellular=value==='cellular';
    const weights=value==='cellular'?e.d.watchWeightCellularByFinish:e.d.watchWeightByFinish;
    if(weights)e.d.weight=weights[e.colorIdx]||e.d.weight;
    e.model.dispose();e.model=createPhoneModel(e.d,e.colorIdx,e.os);e.model.onFoldDone=onFold;
    e.model.setFlash(e.os.flashlight);e.model.group.position.copy(pos);e.model.group.rotation.copy(rot);
    if(parent)parent.add(e.model.group);
  }

  function setColor(e, ci) {
    const parent = e.model.group.parent, pos = e.model.group.position.clone(), rot = e.model.group.rotation.clone();
    e.model.dispose();
    e.colorIdx = ci;
    if(e.d.watch){
      const opts=e.d.watchConnectivityOptionsByFinish?.[ci];
      if(opts){
        e.d.watchConnectivityOptions=opts;
        const current=e.d.watchConnectivity==='cellular'?'GPS + Cellular':(e.d.watchConnectivity==='gps'?'GPS':'Bluetooth / Wi-Fi');
        if(!opts.includes(current))e.d.watchConnectivity=opts.includes('GPS')?'gps':(opts.includes('GPS + Cellular')?'cellular':'none');
        e.d.watchCellular=e.d.watchConnectivity==='cellular';
      }
      const weights=e.d.watchConnectivity==='cellular'?e.d.watchWeightCellularByFinish:e.d.watchWeightByFinish;
      if(weights)e.d.weight=weights[ci]||e.d.weight;
      if(e.d.watchDimsByFinish)e.d.dims=e.d.watchDimsByFinish[ci]||e.d.dims;
    }
    e.os.colorFrontWhite = e.d.colors[ci].front === 'white';
    e.os.setAccent(e.d.colors[ci].back);
    const onFold = e.model.onFoldDone;
    e.model = createPhoneModel(e.d, ci, e.os);
    e.model.onFoldDone = onFold;
    e.model.setFlash(e.os.flashlight);
    e.model.group.position.copy(pos); e.model.group.rotation.copy(rot);
    if (parent) parent.add(e.model.group);
  }

  // ---------- 选择展品 ----------
  let intro = null;
  function select(i, opts = {}) {
    curIdx = (i + PH.length) % PH.length;
    const e = entry(curIdx);
    if (cur && cur !== e && window.VisionProExperience?.active) { window.VisionProExperience.exit(); const vb=$('#visionWear'); if(vb){vb.querySelector('span').textContent='戴上 Vision Pro';vb.querySelector('b').textContent='◉';} }
    if (cur && cur !== e && window.__tearAllReset) window.__tearAllReset();
    if (cur && cur !== e && cur.model.group.parent === holder) holder.remove(cur.model.group);
    cur = e;
    clearTimeout(heldActionTimer); heldActionPart = null; heldActionFired = false;
    holder.add(e.model.group);
    e.model.group.position.set(0, 0, 0);
    e.model.group.rotation.set(0, 0, 0);
    intro = { t0: performance.now(), from: opts.noAnim ? 0 : -Math.PI * 0.9 };
    renderTimeline(); renderInfo(); updateControls();
    if (!opts.keepView) fitView('three', !opts.noAnim);
    const loc = e.d.windowsPC ? '联想主机前面板电源键' : (e.d.mac ? 'Mac 电源键' : (e.d.buttons.power === 'top' ? '顶部右侧的睡眠/唤醒键' : '右侧的侧边按钮'));
    if (e.d.fold) toast('点「展开 / 合上」开合 iPhone Duo，点侧边按钮开机');
    else if (e.d.visionPro) toast(e.os.isOn() ? 'Vision Pro 已开机：可直接触摸头显正面的外部显示屏，或点击「戴上 Vision Pro」进入空间体验' : '先点击电源键开机；未佩戴时，头显正面也会显示可触摸的 visionOS 桌面');
    else if (!e.os.isOn()) toast(e.d.windowsPC ? '点击联想主机正面电源键，或下方「Windows 主机电源」开机' : (e.d.mac ? '点击 Mac 机身电源键，或下方「Mac 电源键」开机' : `点击机身${loc}，或下方「电源键」开机`));
  }

  // ---------- 视角 ----------
  let camTween = null;
  function viewDist() {
    const [hm, wm] = cur.model.viewDims(), h = hm * 0.01, w = wm * 0.01;
    const aspect = camera.aspect, tanV = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    if(cur.d.mac||cur.d.windowsPC){const fitH=h/(2*tanV),fitW=w/(2*tanV*Math.max(.25,aspect));return Math.max(fitH,fitW)*1.12;}
    const byH = (h / 0.56) / 2 / tanV, byW = (w * 1.6 / 0.8) / 2 / (tanV * aspect);
    return Math.max(byH, byW);
  }
  function fitView(v, anim = true) {
    const D = viewDist();
    controls.maxDistance = (cur.d.mac||cur.d.windowsPC) ? 40 : 9;
    const dirs = { front: [0, 0.02, 1], back: [0, 0.02, -1], side: [1, 0.02, 0.0001], three: cur.d.windowsPC ? [0.12, 0.14, 0.98] : [0.45, 0.14, 0.88], bottom: [0.0001, -0.92, 0.4] };
    const dv = new T.Vector3(...dirs[v]).normalize().multiplyScalar(v === 'bottom' ? D * 0.55 : D);
    const to = dv;
    document.querySelectorAll('#views [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    let tgt;
    if(cur.d.mac||cur.d.windowsPC){cur.model.group.updateMatrixWorld(true);tgt=new T.Box3().setFromObject(cur.model.group).getCenter(new T.Vector3());}
    else tgt=new T.Vector3(0, -cur.d.dims[0] * 0.01 * 0.1, 0);
    to.add(tgt);
    if (!anim) { camera.position.copy(to); controls.target.copy(tgt); return; }
    camTween = { t0: performance.now(), from: camera.position.clone().sub(controls.target), to: to.clone().sub(tgt), fromT: controls.target.clone(), toT: tgt };
    idleT = performance.now();
  }
  function stepCam(now) {
    if (!camTween) return;
    const k = Math.min(1, (now - camTween.t0) / 800), e = 1 - Math.pow(1 - k, 3);
    // 球面插值，绕开穿过机身
    const a = camTween.from.clone(), b = camTween.to.clone();
    const la = a.length(), lb = b.length();
    const dir = a.normalize().lerp(b.normalize(), e);
    if (dir.lengthSq() < 1e-4) dir.set(1, 0, 0);
    controls.target.lerpVectors(camTween.fromT, camTween.toT, e);
    camera.position.copy(dir.normalize().multiplyScalar(la + (lb - la) * e)).add(controls.target);
    if (k >= 1) camTween = null;
  }

  // ---------- 全家福 ----------
  let lineupX = 0, lineupTarget = 0, lineupMin = 0, lineupMax = 0, lineupFlip = false, lineupItems = [];
  const labelsEl = $('#labels');
  function enterLineup() {
    if (window.__labPhysicsActive) { toast('请先捡起摔落中的手机，再进入全家福模式。'); return; }
    if (window.__teardownActive && window.__teardown) window.__teardown.reset();
    if (window.__lab && window.__lab.restore) window.__lab.restore();
    mode = 'lineup'; document.body.classList.add('lineup'); $('#tip').classList.remove('show');
    focusRoot.visible = false; lineupRoot.visible = true;
    controls.enabled = false;
    labelsEl.innerHTML = '';
    let x = 0; lineupItems = [];
    PH.flatMap((d, i) => d && isVisibleDevice(d) ? [{ d, i }] : []).sort((a, b) => a.d.year - b.d.year || a.i - b.i).forEach(({ d, i }) => {
      const e = entry(i), w = e.model.viewDims()[1] * 0.01;
      x += w / 2;
      lineupRoot.add(e.model.group);
      let baseY=d.dims[0]*0.01/2,labelY=d.dims[0]*0.01+0.12;
      if(d.mac||d.windowsPC){e.model.group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(e.model.group);baseY=-bounds.min.y;labelY=baseY+bounds.max.y+0.12;}
      e.model.group.position.set(x, baseY, 0);
      e.model.group.rotation.set(0, lineupFlip ? Math.PI : 0, 0);
      const el = document.createElement('div'); el.className = 'lbl';
      el.innerHTML = `<b>${d.name}</b><span>${d.year} · ${d.mac?(d.macDimensionsText||'Mac'):d.windowsPC?(d.monitorModel+' · '+d.hostModel):d.dims[0]+' mm'}</span>`;
      labelsEl.appendChild(el);
      lineupItems.push({ e, x, el, labelY });
      x += w / 2 + 0.24;
    });
    lineupMin = lineupItems[0].x; lineupMax = lineupItems[lineupItems.length - 1].x;
    lineupTarget = lineupX = lineupItems[curIdx].x;
    camera.position.set(lineupX, 0.85, 5.4); controls.target.set(lineupX, 0.75, 0);
    syncRange();
  }
  function exitLineup(i) {
    mode = 'focus'; document.body.classList.remove('lineup');
    lineupRoot.visible = false; focusRoot.visible = true; controls.enabled = true;
    labelsEl.innerHTML = '';
    lineupItems.forEach(it => lineupRoot.remove(it.e.model.group));
    cur = null;
    select(i);
  }
  function syncRange() { $('#lineupRange').value = Math.round((lineupTarget - lineupMin) / (lineupMax - lineupMin) * 1000); }
  $('#lineupRange').addEventListener('input', ev => { lineupTarget = lineupMin + (lineupMax - lineupMin) * ev.target.value / 1000; });
  $('#flipAll').addEventListener('click', () => { lineupFlip = !lineupFlip; $('#flipAll').textContent = lineupFlip ? '翻转到正面' : '翻转到背面'; lineupItems.forEach(it => it.flipT = performance.now()); });

  // ---------- 指针交互 ----------
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const cvs = renderer.domElement;
  function setRay(ev) {
    const r = cvs.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  }
  function partOf(obj) { while (obj) { if (obj.userData && obj.userData.part) return obj; obj = obj.parent; } return null; }
  function screenPt(model, useRay) {
    const s = model.screen; s.updateMatrixWorld();
    const inv = s.matrixWorld.clone().invert();
    const lr = useRay.clone().applyMatrix4(inv);
    if (Math.abs(lr.direction.z) < 1e-6) return null;
    const t = -lr.origin.z / lr.direction.z; const p = lr.origin.clone().addScaledVector(lr.direction, t);
    const u = (p.x + model.sw / 2) / model.sw, v = (p.y + model.sh / 2) / model.sh;
    return { x: u * model.os.W, y: (1 - v) * model.os.H };
  }
  const NAMES = { 'watch-crown': 'Digital Crown（旋转表盘 / 按压）', 'watch-side': '侧边按钮', 'watch-action': 'Ultra 操作按钮', power: '电源键（单击开机/锁屏，长按关机）', home: '主屏幕按钮', volUp: '音量 +', volDown: '音量 −', mute: '响铃/静音拨片', action: '操作按钮', camCtrl: '相机控制', screen: '屏幕', 'ipod-wheel': 'iPod Click Wheel', 'ipod-select': '选择 / 播放' };
  let drag = null, powerTimer = null, longFired = false, idleT = performance.now(), downPos = null;
  let heldActionTimer = null, heldActionPart = null, heldActionFired = false;

  cvs.addEventListener('pointerdown', ev => {
    if (window.__tearAllMouseActive) return;
    idleT = performance.now(); downPos = { x: ev.clientX, y: ev.clientY };
    if (mode !== 'focus') { drag = { type: 'lineup', x: ev.clientX, start: lineupTarget }; cvs.setPointerCapture(ev.pointerId); return; }
    setRay(ev);
    if (window.__teardownActive) { drag = { type: 'teardown' }; return; }
    const hit = ray.intersectObject(cur.model.group, true)[0];
    const p = hit && partOf(hit.object);
    const part = p && p.userData.part;
    if (!part || part === 'body') return;
    if (part === 'screen') {
      const touchPt = screenPt(cur.model, ray.ray);
      if (window.__labTouchDisabled && window.__labTouchDisabled(cur.model, p, touchPt)) { toast('该区域触摸层已损坏，无法响应'); return; }
      if (window.__tearAllTouchDisabled && window.__tearAllTouchDisabled(cur.model, p, touchPt)) { toast('该区域触摸层已被撕掉，请使用鼠标操作'); return; }
      const os = cur.os;
      if (!cur.model.isActiveScreen(p)) return;
      if (os.state === 'sleep' && !os.hasHome) { os.go('lock'); controls.enabled = false; drag = { type: 'none' }; return; }
      if (!os.isOn()) return;
      controls.enabled = false; cvs.setPointerCapture(ev.pointerId);
      const pt = screenPt(cur.model, ray.ray); drag = { type: 'screen', last: pt };
      os.pointer('down', pt.x, pt.y);
      return;
    }
    controls.enabled = false; cvs.setPointerCapture(ev.pointerId);
    if (cur.os.appleWatch && part === 'watch-crown') {
      drag={type:'watch-crown',part,lastX:ev.clientX,moved:false,started:performance.now()};return;
    }
    if (cur.os.appleWatch && part === 'watch-side') {
      drag={type:'watch-side',part,started:performance.now()};return;
    }
    if (cur.os.appleWatch && part === 'watch-action') {
      drag={type:'watch-action',part,started:performance.now()};return;
    }
    if (cur.os.nonTouchIpod && (part === 'ipod-wheel' || part === 'ipod-select')) {
      const local=cur.model.root.worldToLocal(hit.point.clone());
      if (part === 'ipod-select') cur.os.ipodSelect();
      else {
        const cy=-cur.model.H*.22, angle=Math.atan2(local.x,local.y-cy);
        if(Math.abs(local.x)<cur.model.W*.12&&local.y>cy+cur.model.H*.13)cur.os.ipodBack();
        else {const count=cur.os.ipodMenuItems().length;cur.os.ipodSelected=(cur.os.ipodSelected+(angle>0?1:count-1))%count;}
      }
      cur.os.dirtyOff=true;cur.os.lastDraw=-1;
      drag={type:'button',part};return;
    }
    drag = { type: 'button', part };
    if (part === 'power') powerDown(); else if (!beginHeldAction(part)) pressPart(part);
  }, { capture: true });

  cvs.addEventListener('pointermove', ev => {
    if (window.__tearAllMouseActive) return;
    if (drag && drag.type === 'watch-crown') {
      const dx=ev.clientX-drag.lastX;
      if(Math.abs(dx)>=4){cur.os.watchCrownRotate(dx>0?1:-1);drag.lastX=ev.clientX;drag.moved=true;}
      return;
    }
    if (drag && drag.type === 'screen') {
      setRay(ev); const pt = screenPt(cur.model, ray.ray); if (pt) { drag.last = pt; cur.os.pointer('move', pt.x, pt.y); }
      return;
    }
    if (drag && drag.type === 'lineup') {
      lineupTarget = T.MathUtils.clamp(drag.start - (ev.clientX - drag.x) * 0.004, lineupMin, lineupMax); syncRange(); return;
    }
    if (drag) return;
    hover(ev);
  });
  window.addEventListener('pointerup', ev => {
    if (window.__tearAllMouseActive) return;
    if (!drag) return;
    const d = drag; drag = null;
    if (d.type === 'screen' && d.last) cur.os.pointer('up', d.last.x, d.last.y);
    if (d.type === 'watch-crown' && !d.moved) cur.os.watchCrownPress((performance.now()-d.started)/1000);
    if (d.type === 'watch-side') cur.os.watchSidePress((performance.now()-d.started)/1000);
    if (d.type === 'watch-action') cur.os.watchActionPress((performance.now()-d.started)/1000);
    if (d.type === 'button' && d.part === 'power') powerUp();
    else if (d.type === 'button' && (d.part === 'home' || d.part === 'volUp')) endHeldAction(d.part);
    if (d.type === 'lineup') {
      if (downPos && Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) < 5) {
        setRay(ev);
        const hit = ray.intersectObjects(lineupItems.map(it => it.e.model.group), true)[0];
        if (hit) { const it = lineupItems.find(it => isChild(hit.object, it.e.model.group)); if (it) exitLineup(it.e.i); }
      }
    }
    if (mode === 'focus') controls.enabled = true;
  });
  function isChild(o, g) { while (o) { if (o === g) return true; o = o.parent; } return false; }

  let hoverItem = null;
  function hover(ev) {
    setRay(ev);
    const tip = $('#tip');
    if (mode === 'lineup') {
      const hit = ray.intersectObjects(lineupItems.map(it => it.e.model.group), true)[0];
      const it = hit && lineupItems.find(it => isChild(hit.object, it.e.model.group));
      if (hoverItem && hoverItem !== it) hoverItem.el.classList.remove('hover');
      hoverItem = it || null; if (it) it.el.classList.add('hover');
      cvs.style.cursor = it ? 'pointer' : 'grab';
      return;
    }
    const hit = ray.intersectObject(cur.model.group, true)[0];
    const p = hit && partOf(hit.object), part = p && p.userData.part;
    if((cur.d.mac||cur.d.windowsPC)&&part==='screen'&&cur.os.isOn()&&cur.model.isActiveScreen(p)){const pt=screenPt(cur.model,ray.ray);if(pt)cur.os.pointer('move',pt.x,pt.y);}
    const show = part && part !== 'body' && (part !== 'screen' || (cur.os.isOn() && cur.model.isActiveScreen(p)));
    cvs.style.cursor = show ? 'pointer' : 'grab';
    if (show) {
      const r = stage.getBoundingClientRect();
      tip.textContent = part === 'screen' ? '屏幕：点按 / 滑动' : NAMES[part];
      tip.style.left = (ev.clientX - r.left + 14) + 'px'; tip.style.top = (ev.clientY - r.top + 12) + 'px';
      tip.classList.add('show');
    } else tip.classList.remove('show');
  }

  cvs.addEventListener('wheel', ev => {
    if (mode !== 'lineup') return;
    ev.preventDefault();
    lineupTarget = T.MathUtils.clamp(lineupTarget + (ev.deltaY + ev.deltaX) * 0.003, lineupMin, lineupMax); syncRange();
  }, { passive: false });

  // ---------- 按键动作 ----------
  function powerDown() {
    if(cur.d.visionPro){cur.model.press('power');longFired=false;return;}
    cur.model.press('power'); longFired = false;
    clearTimeout(powerTimer);
    powerTimer = setTimeout(() => { longFired = true; if (cur.os.isOn()) { const androidExit=!!cur.os.androidMode; cur.os.powerLong(); toast(androidExit ? '正在退出 Android，恢复原系统…' : '滑动滑块即可关机'); } }, 850);
  }
  function powerUp() {
    clearTimeout(powerTimer);
    if(!cur)return;
    if(cur.d.windowsPC&&cur.os.acConnected===false){if(cur?.model)cur.model.powerDown=false;toast('Lenovo 主机未接入交流电源');return;}
    if(cur?.model&&(cur.os?.isWindows||cur.d?.windowsPC))cur.model.powerDown=false;
    if(cur.d.visionPro){cur.os.powerShort();if(cur.os.state==='off')toast('正在启动 visionOS…');else if(cur.os.state==='home'||cur.os.state==='app')toast('Vision Pro 外部显示屏已唤醒');updateControls();return;}
    if (!longFired) {
      const was = cur.os.state;
      cur.os.powerShort();
      if (was === 'off') toast(`正在启动 ${cur.d.os}…`);
    }
  }
  function pressPart(part) {
    const os = cur.os, m = cur.model;
    idleT = performance.now();
    switch (part) {
      case 'home': m.press('home'); os.home(); if (os.state === 'lock' && os.touchID && os.osv < 10) toast('iOS 7–9：向右滑动屏幕解锁'); break;
      case 'volUp': m.press('volUp'); os.volume(1); break;
      case 'volDown': m.press('volDown'); os.volume(-1); break;
      case 'mute': os.toggleMute(); toast(os.muted ? '静音模式：开（拨片露出橙色）' : '响铃模式'); break;
      case 'action': m.press('action'); os.action(); if (!os.isOn()) toast('先开机再试试操作按钮'); break;
      case 'camCtrl': m.press('camCtrl'); os.cameraControl(); if (!os.isOn()) toast('先开机再按相机控制'); break;
    }
    updateControls();
  }

  function assistantKind() {
    if (window.__firmwareHomeFallback) return 'firmware-home';
    const ids = PH.map(d => d.id);
    const ranges = [
      { first: 'iphone-4s', last: 'iphone-8', kind: 'siri-home' },
      { first: 'iphone-x', last: 'iphone-14-pro', kind: 'siri-volume' },
      { first: 'iphone-15-pro', last: 'iphone-duo', kind: 'apple-ai' }
    ];
    for (const r of ranges) {
      const a = ids.indexOf(r.first), b = ids.indexOf(r.last);
      if (a >= 0 && b >= a && curIdx >= a && curIdx <= b) return r.kind;
    }
    return null;
  }
  function beginHeldAction(part) {
    const kind = assistantKind();
    if ((part === 'home' && kind !== 'siri-home') || (part === 'volUp' && kind !== 'siri-volume' && kind !== 'apple-ai' && kind !== 'firmware-home')) return false;
    if (part !== 'home' && part !== 'volUp') return false;
    clearTimeout(heldActionTimer);
    heldActionPart = part; heldActionFired = false;
    cur.model.press(part);
    heldActionTimer = setTimeout(() => {
      heldActionFired = kind === 'firmware-home' ? (cur.os.goHome(), true) : !!cur.os.openAssistant(kind);
      if (heldActionFired) toast(kind === 'firmware-home' ? '模拟 Home 键：已返回主屏幕' : (kind === 'apple-ai' ? 'Apple AI 已启动' : 'Siri 已启动'));
    }, 650);
    return true;
  }
  function endHeldAction(part) {
    if (heldActionPart !== part) return;
    clearTimeout(heldActionTimer);
    if (!heldActionFired) {
      if (part === 'home') cur.os.home();
      else cur.os.volume(1);
      updateControls();
    }
    heldActionPart = null; heldActionFired = false;
  }

  // HTML 控制条
  const bPower = $('#bPower');
  $('#visionWear').addEventListener('click', async () => {
    const vp=window.VisionProExperience;if(!cur?.d.visionPro||!vp)return;
    const btn=$('#visionWear');
    if(vp.active){vp.exit();btn.querySelector('span').textContent='戴上 Vision Pro';btn.querySelector('b').textContent='◉';}
    else{if(cur.os.state==='sleep')cur.os.powerShort();if(['off','shutdown'].includes(cur.os.state)){toast('请先按电源键启动 Vision Pro');return;}if(cur.os.state==='boot'){toast('visionOS 正在启动，请等待启动完成后再佩戴');return;}btn.querySelector('span').textContent='正在戴上…';btn.querySelector('b').textContent='◌';await vp.enter(cur.d);if(vp.active){btn.querySelector('span').textContent='摘下 Vision Pro';btn.querySelector('b').textContent='↗';}else{btn.querySelector('span').textContent='戴上 Vision Pro';btn.querySelector('b').textContent='◉';}}
  });
  bPower.addEventListener('pointerdown', ev => { bPower.setPointerCapture(ev.pointerId); bPower.classList.add('down'); powerDown(); });
  bPower.addEventListener('pointerup', () => { bPower.classList.remove('down'); powerUp(); });
  const bHome = $('#bHome'), bVolUp = $('#bVolUp');
  let homePointerUsed = false, volPointerUsed = false;
  bHome.addEventListener('pointerdown', ev => { if (assistantKind() === 'siri-home') { homePointerUsed = beginHeldAction('home'); if (homePointerUsed) bHome.setPointerCapture(ev.pointerId); } });
  bHome.addEventListener('pointerup', () => { if (homePointerUsed) { endHeldAction('home'); } });
  bHome.addEventListener('pointercancel', () => { if (homePointerUsed) endHeldAction('home'); });
  bHome.addEventListener('click', () => { if (homePointerUsed) { homePointerUsed = false; return; } if (cur.os.hasHome) pressPart('home'); else cur.os.goHome(); updateControls(); });
  bVolUp.addEventListener('pointerdown', ev => { if (beginHeldAction('volUp')) { volPointerUsed = true; bVolUp.setPointerCapture(ev.pointerId); } });
  bVolUp.addEventListener('pointerup', () => { if (volPointerUsed) endHeldAction('volUp'); });
  bVolUp.addEventListener('pointercancel', () => { if (volPointerUsed) endHeldAction('volUp'); });
  bVolUp.addEventListener('click', () => { if (volPointerUsed) { volPointerUsed = false; return; } pressPart('volUp'); });
  $('#bVolDown').addEventListener('click', () => pressPart('volDown'));
  $('#bMute').addEventListener('click', () => pressPart(cur.d.buttons.mute === 'action' ? 'action' : 'mute'));
  $('#bCam').addEventListener('click', () => pressPart('camCtrl'));
  function toggleFold() { if (cur.model.toggleFold && cur.model.foldT0 === undefined) { cur.model.toggleFold(); updateControls(); } }
  $('#bFold').addEventListener('click', toggleFold);
  $('#bUnlock').addEventListener('click', () => { const os = cur.os; if (!os.isOn() && os.state !== 'sleep') return toast('请先开机'); if (os.touchID && os.state === 'lock') cur.model.press('home'); os.quickUnlock(); });

  const STATE_TXT = { off: '已关机', boot: '正在开机…', lock: '锁定屏幕', home: '主屏幕', app: 'App', sleep: '已锁屏（息屏）', powermenu: '关机菜单', shutdown: '正在关机…' };
  function updateControls() {
    if (!cur) return;
    const os = cur.os, d = cur.d;
    let stateLabel;
    if(os.isWindows) stateLabel='Windows '+({off:'已关机',boot:'正在启动…',home:'桌面',app:'应用窗口',shutdown:'正在关机…'}[os.state]||os.state);
    else if(d.visionPro) stateLabel=window.VisionProExperience?.active?'空间体验中':({off:'已关机',boot:'正在启动 visionOS…',sleep:'显示屏睡眠',lock:'visionOS 锁定屏幕',app:'visionOS App'}[os.state]||'visionOS 桌面（未佩戴）');
    else if(os.isMac) stateLabel=os.state==='app'?'正在使用「'+(os.macActiveApp||'Finder')+'」':({off:'已关机',boot:'正在启动 macOS',lock:'Mac 登录窗口',home:'macOS 桌面',sleep:'显示器睡眠',shutdown:'正在关闭 Mac',powermenu:'电源选项'}[os.state]||os.state);
    else stateLabel=os.state==='app'?'正在使用「'+({calc:'计算器',camera:'相机',clock:'时钟',photos:'照片',settings:'设置',notes:'备忘录',weather:'天气',messages:'信息',phone:'电话',music:'音乐',ipod:'iPod',safari:'Safari',maps:'地图'}[os.app]||'App')+'」':(STATE_TXT[os.state]||os.state);
    $('#stateText').textContent=stateLabel;
    $('#stateDot').classList.toggle('on', os.state !== 'off');
    $('#stage').classList.toggle('vision-pro-mode',!!d.visionPro);
    $('#visionWear').hidden=!d.visionPro;
    if(d.visionPro){$('#visionWear').querySelector('span').textContent=window.VisionProExperience?.active?'摘下 Vision Pro':'戴上 Vision Pro';$('#visionWear').querySelector('b').textContent=window.VisionProExperience?.active?'↗':'◉';}
    ['bHome','bVolUp','bVolDown','bMute','bCam','bFold','bUnlock'].forEach(id=>{const el=$('#'+id);if(el)el.hidden=!!d.visionPro;});
    if(os.isWindows){$('#bHome').hidden=true;$('#bUnlock').hidden=true;}
    $('#bPower').hidden=false;
    if(d.visionPro){$('#bPowerLabel').textContent='Vision Pro 电源';$('#bPower').title='单击：开机 / 唤醒 / 锁屏；长按：关机';}else $('#bPower').title='单击：开机 / 锁屏；长按：关机菜单';
    $('#bPowerLabel').textContent = (d.windowsPC||os.isWindows) ? 'Windows 主机电源' : (d.mac ? 'Mac 电源键' : (d.buttons.power === 'top' ? '睡眠/唤醒' : '侧边按钮'));
    const hb = $('#bHome'), assistant = assistantKind(); hb.querySelector('b').textContent = os.hasHome ? '◯' : '⌃'; hb.querySelector('span').textContent = assistant === 'siri-home' ? '主屏幕 / 长按 Siri' : (os.hasHome ? '主屏幕' : '上滑回主屏');
    const volUpBtn = $('#bVolUp'); volUpBtn.querySelector('span').textContent = assistant === 'siri-volume' ? '音量 + / 长按 Siri' : (assistant === 'apple-ai' ? '音量 + / 长按 Apple AI' : (assistant === 'firmware-home' ? '音量 + / 长按模拟 Home' : '音量 +'));
    volUpBtn.title = assistant === 'siri-volume' ? '短按：音量增加；长按：Siri' : (assistant === 'apple-ai' ? '短按：音量增加；长按：Apple AI' : '音量增加');
    volUpBtn.hidden = !d.buttons.vol; $('#bVolDown').hidden = !d.buttons.vol;
    const isAction = d.buttons.mute === 'action';
    $('#bMute').querySelector('b').textContent = isAction ? '◖' : (os.muted ? '🔕' : '🔔');
    $('#bMuteLabel').textContent = isAction ? '操作按钮' : (os.muted ? '静音中' : '响铃/静音');
    $('#bCam').hidden = !d.buttons.camCtrl;
    const fb = $('#bFold'); fb.hidden = !d.fold;
    if (d.fold) { const closing = cur.model.foldTarget < 0.5; fb.querySelector('b').textContent = closing ? '▯' : '▭'; fb.querySelector('span').textContent = closing ? '合上' : '展开'; }
    $('#bMute').hidden = !d.buttons.mute;
  }

  // ---------- 设备搜索与家族分类 ----------
  const FAMILY_LABELS = {all:'全部设备',iphone:'iPhone',ipod:'iPod', 'ipod-touch':'iPod touch',ipad:'iPad',mac:'Mac','apple-watch':'Apple Watch','apple-tv':'Apple TV','vision-pro':'Vision Pro',google:'Google / Nexus / Pixel',windows:'Windows / Windows Phone'};
  function deviceFamily(d) {
    if(d.museum==='windows'||d.windowsPC)return 'windows';
    if(d.museum==='android'||d.family==='google'||d.family==='google-tablet')return 'google';
    if(d.family==='vision-pro'||d.visionPro)return 'vision-pro';
    if(d.family==='apple-tv')return 'apple-tv';
    if(d.family==='mac'||d.mac)return 'mac';
    if(d.family==='ipad')return 'ipad';
    if(d.family==='apple-watch')return 'apple-watch';
    if(d.family==='ipod-touch')return 'ipod-touch';
    if(String(d.family||'').startsWith('ipod-'))return 'ipod';
    return 'iphone';
  }
  function openDeviceBrowser(family, query='') {
    const panel=$('#deviceBrowser');
    const q=String(query||'').trim().toLocaleLowerCase();
    const list=PH.map((d,i)=>({d,i})).filter(({d})=>isVisibleDevice(d)&&(family==='all'||deviceFamily(d)===family)&&(!q||[d.name,d.id,d.model,d.year,d.date,d.monitorModel,d.hostModel,d.cpu,d.ram,d.storage,d.windowsRelease,d.os,FAMILY_LABELS[deviceFamily(d)]].join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>a.d.year-b.d.year||a.d.name.localeCompare(b.d.name,'zh'));
    const title=q?'搜索结果':(FAMILY_LABELS[family]||'设备');
    let lastYear=null,items='';
    for(const {d,i} of list){
      if(d.year!==lastYear){items+=`<div class="device-browser-year">${d.year}</div>`;lastYear=d.year;}
      items+=`<button type="button" class="device-result" data-device-index="${i}"><span class="device-result-icon">${deviceFamily(d)==='apple-tv'?'▣':deviceFamily(d)==='mac'?'▰':deviceFamily(d)==='apple-watch'?'◫':deviceFamily(d)==='vision-pro'?'◉':deviceFamily(d)==='ipad'?'▯':deviceFamily(d)==='ipod'?'◉':'▯'}</span><span><b>${d.name}</b><small>${d.date||d.year} · ${FAMILY_LABELS[deviceFamily(d)]}</small></span><span class="device-result-arrow">›</span></button>`;
    }
    panel.innerHTML=`<div class="device-browser-head"><div><b>${title}</b><small>${list.length} 款设备 · 按发布时间排列</small></div><button type="button" id="closeDeviceBrowser" aria-label="关闭">×</button></div><div class="device-browser-list">${items||'<p class="device-empty">没有找到匹配的设备，请尝试其他名称。</p>'}</div>`;
    panel.hidden=false;
    panel.querySelector('#closeDeviceBrowser').addEventListener('click',()=>{panel.hidden=true;});
    panel.querySelectorAll('[data-device-index]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.deviceIndex);panel.hidden=true;$('#deviceSearch').blur();if(mode==='lineup')exitLineup(i);else select(i);}));
  }
  function setupDeviceExplorer() {
    const input=$('#deviceSearch'),clear=$('#clearDeviceSearch'),panel=$('#deviceBrowser');
    $('#googleCategory').hidden=activeMuseum!=='android';
    $('#deviceCategories').addEventListener('click',ev=>{const b=ev.target.closest('[data-family]');if(!b)return;$('#deviceCategories').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));input.value='';openDeviceBrowser(b.dataset.family);});
    input.addEventListener('input',()=>{clear.hidden=!input.value;$('#deviceCategories').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x.dataset.family==='all'));openDeviceBrowser('all',input.value);if(!input.value)panel.hidden=true;});
    clear.addEventListener('click',()=>{input.value='';clear.hidden=true;panel.hidden=true;input.focus();});
    document.addEventListener('click',ev=>{if(!ev.target.closest('.device-explorer'))panel.hidden=true;});
  }

  // ---------- 界面 ----------
  function renderTimeline() {
    const el=$('#timeline'),devices=PH.map((d,i)=>({d,i})).filter(x=>isVisibleDevice(x.d)).sort((a,b)=>a.d.year-b.d.year||a.d.name.localeCompare(b.d.name,'zh'));
    let html='<button class="tl-item tl-virtual-machine" data-action="virtualmachine"><span class="sil">▣</span><span><div class="nm">虚拟机</div><div class="sub">检测当前选中设备 · 启动独立模拟</div></span></button>',lastY=0;
    devices.forEach(({d,i})=>{if(d.year!==lastY){html+='<div class="tl-year">'+d.year+'</div>';lastY=d.year;}const color=d.colors[0];html+='<button class="tl-item" data-i="'+i+'"><span class="sil" style="background:'+color.frame+'"></span><span><div class="nm">'+d.name+'</div><div class="sub">'+d.date.slice(0,7).replace('-','年')+'月</div></span></button>';});
    el.innerHTML=html;el.onclick=ev=>{const b=ev.target.closest('.tl-item');if(!b)return;if(b.dataset.action==='virtualmachine'){if(!cur)return toast('请先选择一台博物馆设备');cur.os.installMuseumApp({id:'virtualmachine',name:'虚拟机'});cur.os.virtualMachine={...(cur.os.virtualMachine||{}),page:'detected',scroll:0,selected:cur.i,target:cur.d,progress:0};cur.os.openApp('virtualmachine');return;}const i=+b.dataset.i;if(mode==='lineup')exitLineup(i);else if(i!==curIdx)select(i);};
    el.querySelectorAll('.tl-item[data-i]').forEach(b=>b.classList.toggle('on',+b.dataset.i===curIdx));const on=el.querySelector('.tl-item.on');on&&on.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
  }

  function sizeSVG(d) {
    const ref = PH.find(x=>activeMuseum==='android'?x.museum==='android'&&x.family===d.family:activeMuseum==='windows'?x.museum==='windows':x.museum!=='android'&&x.museum!=='windows'&&x.id==='iphone')||PH[0], k = 1.55, pad = 14;
    const items = [[ref, activeMuseum==='windows'?'首代 Windows 工作站':activeMuseum==='android'?'首代 Android 设备':'初代 iPhone'], [d, d.name]];
    const maxH = Math.max(...items.map(([p]) => p.dims[0]));
    const totalW = items.reduce((s, [p]) => s + p.dims[1], 0) * k + pad * 3 + 30;
    let x = pad, out = '';
    items.forEach(([p, nm], i) => {
      const [h, w] = p.dims, y = (maxH - h) * k + 6;
      const c = i === 1 ? d.colors[cur.colorIdx].frame : '#555';
      const corner = Number.isFinite(p.corner) ? p.corner : Math.min(h, w) * 0.08;
      out += `<rect x="${x}" y="${y}" width="${w * k}" height="${h * k}" rx="${corner * k}" fill="${i ? 'rgba(232,200,138,0.08)' : 'none'}" stroke="${i ? '#e8c88a' : '#666'}" stroke-dasharray="${i ? '0' : '4 3'}"/>`;
      out += `<rect x="${x + w * k * 0.08}" y="${y + h * k * 0.05}" width="${w * k * 0.84}" height="${h * k * 0.9}" rx="${corner * k * 0.7}" fill="${c}" opacity="0.18"/>`;
      out += `<text x="${x + w * k / 2}" y="${(maxH) * k + 22}" fill="#9a9aa2" font-size="11" text-anchor="middle">${nm}</text>`;
      out += `<text x="${x + w * k / 2}" y="${y + h * k / 2}" fill="#d0d0d6" font-size="10" text-anchor="middle">${h}×${w}</text>`;
      x += w * k + pad + 30;
    });
    return `<svg viewBox="0 0 ${totalW} ${maxH * k + 30}">${out}</svg>`;
  }

  function renderInfo() {
    const d = cur.d, el = $('#info'), ci = cur.colorIdx;
    const [h, w, dp] = d.dims;
    const sizeReference=PH.find(x=>activeMuseum==='android'?x.museum==='android'&&x.family===d.family:activeMuseum==='windows'?x.museum==='windows':x.id==='iphone')||PH[0];
    const rows = [
      ['上市日期', d.date.replace(/-/g, ' / ')], ['首发系统', d.os], ['屏幕', d.visionPro?d.display.tech:`${d.display.inch} 英寸 ${d.display.tech}`], ['分辨率', d.visionPro?d.display.res:`${d.display.res} 像素，${d.display.ppi} ppi`],
      ['芯片', d.chip], ['运行内存', d.ram], ['存储容量', d.storage], ['后置相机', d.camera], ['前置相机', d.frontCamera],
      ['尺寸', d.mac?(d.macDimensionsText||`${h} × ${w} × ${dp} mm`):`${h} × ${w} × ${dp} mm`], ['重量', `${d.weight} g`], ['材质', d.material], ['接口', d.connector], ['网络', d.watch?(d.watchHasGPS?(d.watchConnectivity==='cellular'?'GPS + Cellular':'GPS'):'蓝牙 / Wi‑Fi（依赖 iPhone）'):d.network], ['首发价格', d.price]
    ];
    if(d.windowsPC){
      rows.push(['显示器品牌','Lenovo / ThinkVision'],['显示器型号',d.monitorModel],['显示器规格',d.display.inch+' 英寸 · '+d.windowsResolution+' · '+d.windowsMonitorPanel],['主机型号',d.hostModel],['处理器',d.windowsCpu],['内存',d.windowsRam],['存储',d.windowsStorage],['系统版本',d.windowsRelease],['兼容刷机','可刷入 Apple、Android、Windows 博物馆系统；跨平台使用虚拟兼容模式']);
    }
    if(d.visionPro){
      rows.push(['Apple 型号',d.model],['空间显示',d.display.tech],['芯片架构',d.chip],['环境感知',d.sensors],['头带',d.band],['输入方式','眼动追踪、手势与语音（网页中以触控 / 鼠标模拟）'],['环境透视','浏览器申请后置摄像头权限，实时显示本机摄像头画面'],['本展品范围','3D 外观、启动动画与 visionOS 风格空间界面模拟；非真实 visionOS 固件']);
    }
    if(d.watch){
      rows.push(
        ['Apple 型号（当前款）',d.watchModel],
        ['中国大陆 GPS 型号',d.watchModelChina||'未单独列出'],
        ['GPS + Cellular 型号',d.watchModelCellular||'依地区/配置'],
        ['中国大陆蜂窝型号',d.watchModelCellularChina||'未单独列出'],
        ['屏幕显示面积',d.watchDisplayArea+' mm²'],
        ['常亮显示',d.watchAOD?'支持':'不支持'],
        ['峰值亮度',d.watchNits+' nits'],
        ['内置 GPS',d.watchHasGPS?'支持':'依赖配对 iPhone'],
        ['传感器',d.watchSensors.join('、')],
        ['防水',typeof d.watchWaterResistance==='number'?d.watchWaterResistance+' 米':'防泼溅'],
        ['续航', '正常使用最多 '+d.watchBatteryHours+' 小时'],
        ['低电量模式', '最多 '+d.watchLowPowerHours+' 小时'],
        ['快速充电',d.watchFastCharge?('支持'+(d.watchCharge0to80Minutes?'，0–80% 约 '+d.watchCharge0to80Minutes+' 分钟':'')):'不支持/未列入快速充电规格'],
        ['表带接口', 'Apple Watch 专用滑入式表带槽']
      );
    }
    if (d.specOverride) rows.forEach(r => { if (d.specOverride[r[0]]) r[1] = d.specOverride[r[0]]; });
    const visible=visibleIndices(),pos=visible.indexOf(curIdx),prevIndex=pos>0?visible[pos-1]:null,nextIndex=pos>=0&&pos<visible.length-1?visible[pos+1]:null,prev=prevIndex===null?null:PH[prevIndex],next=nextIndex===null?null:PH[nextIndex];
    el.innerHTML = `
      <div class="i-year">${d.year} · ${activeMuseum==='android'?'Android 博物馆':activeMuseum==='windows'?'Windows 博物馆':'Apple 博物馆'} · 第 ${Math.max(0,visibleIndices().indexOf(curIdx)+1)} 号展品</div>
      <h2>${d.nick || d.name}</h2>
      <p class="tagline">${d.tagline}</p>
      <div class="colors">${d.colors.map((c, i) => `<button class="sw ${i === ci ? 'on' : ''}" data-ci="${i}" title="${c.name}" style="background:linear-gradient(135deg, ${c.back} 55%, ${c.frame} 56%)"></button>`).join('')}</div>
      <div class="cname">${d.colors[ci].name}${d.colors.length > 1 ? ` · 共 ${d.colors.length} 种配色` : ''}</div>
      ${d.watchBands ? `<div class="band-choices"><span>表带</span><div class="bands">${d.watchBands.map((band,i)=>`<button class="band ${i===(cur.bandIdx||0)?'on':''}" data-band="${i}">${band.name}</button>`).join('')}</div></div>` : ''}
      ${d.watchConnectivityOptions?.length>1 ? `<div class="band-choices"><span>网络版本</span><div class="bands">${d.watchConnectivityOptions.map((value)=>`<button class="band ${d.watchConnectivity=== (value==='GPS + Cellular'?'cellular':'gps')?'on':''}" data-connectivity="${value==='GPS + Cellular'?'cellular':'gps'}">${value}</button>`).join('')}</div></div>` : ''}
      <div class="intro">${d.intro.map(p => `<p>${p}</p>`).join('')}</div>
      <ul class="hl">${d.highlights.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="sec">技术规格</div>
      <table class="specs">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
      <div class="sec">实物尺寸对比（等比例）</div>
      <div class="sizecmp">${sizeSVG(d)}<p>${d.name} 与${activeMuseum==='android'?'该系列首代设备':activeMuseum==='windows'?'首代 Windows 工作站':'初代 iPhone'}尺寸对比；高度差 ${(h-sizeReference.dims[0]).toFixed(1)} mm，厚度差 ${(dp-sizeReference.dims[2]).toFixed(2)} mm</p></div>
      <div class="nav2">
        <button ${prev ? '' : 'disabled'} data-go="${prevIndex===null?curIdx:prevIndex}"><small>← 上一件</small>${prev ? prev.name : '—'}</button>
        <button ${next ? '' : 'disabled'} data-go="${nextIndex===null?curIdx:nextIndex}"><small>下一件 →</small>${next ? next.name : '—'}</button>
      </div>
      <p class="src">${activeMuseum==='android'?'建模依据：Google 官方产品资料与公开技术规格。机身以毫米为单位按比例程序化重建；不是 Google 原厂 CAD。Android 系统为可交互网页模拟环境，并非真实 Android 固件。':activeMuseum==='windows'?'联想显示器与主机为按年代重建的博物馆模型；早期 CRT 为复刻展品，并非 Lenovo 历史正式 SKU。Windows 桌面与跨平台刷机由网页虚拟兼容层模拟，并非真实 Windows 内核。':'建模依据：Apple 官方技术规格与公开外观资料。机身以毫米为单位按比例程序化重建；并非 Apple 原厂 CAD，未有官方尺寸依据的曲面、内部结构与细节仍属近似模型。'}</p>`;
    el.classList.remove('fade'); void el.offsetWidth; el.classList.add('fade');
    el.scrollTop = 0;
  }
  $('#info').addEventListener('click', ev => {
    const connectivity=ev.target.closest('[data-connectivity]');
    if(connectivity){setConnectivity(cur,connectivity.dataset.connectivity);renderInfo();return;}
    const band=ev.target.closest('.band');
    if(band){const bi=+band.dataset.band;if(bi!==cur.bandIdx){setBand(cur,bi);document.querySelectorAll('.band').forEach(b=>b.classList.toggle('on',+b.dataset.band===bi));}return;}
    const sw = ev.target.closest('.sw');
    if (sw) {
      const ci = +sw.dataset.ci; if (ci === cur.colorIdx) return;
      setColor(cur, ci);
      document.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', +b.dataset.ci === ci));
      document.querySelector('.cname').textContent = cur.d.colors[ci].name + (cur.d.colors.length > 1 ? ` · 共 ${cur.d.colors.length} 种配色` : '');
      document.querySelector('.sizecmp svg').outerHTML = sizeSVG(cur.d);
      renderInfo();
      return;
    }
    const go = ev.target.closest('[data-go]'); if (go && !go.disabled) select(+go.dataset.go);
  });

  let toastT = 0;
  function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200); }

  document.querySelectorAll('.modes [data-mode]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.modes [data-mode]').forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.mode === 'lineup' && mode !== 'lineup') { if (cur) holder.remove(cur.model.group); enterLineup(); }
    if (b.dataset.mode === 'focus' && mode !== 'focus') exitLineup(curIdx);
  }));
  document.querySelectorAll('#views [data-view]').forEach(b => b.addEventListener('click', () => fitView(b.dataset.view)));
  let autoRotate = true;
  $('#autoRot').addEventListener('click', () => { autoRotate = !autoRotate; $('#autoRot').classList.toggle('on', autoRotate); });
  $('#helpBtn').addEventListener('click', () => $('#help').hidden = false);
  $('#helpClose').addEventListener('click', () => $('#help').hidden = true);
  $('#help').addEventListener('click', ev => { if (ev.target.id === 'help') $('#help').hidden = true; });

  window.addEventListener('keydown', ev => {
    if (ev.target.tagName === 'INPUT') return;
    if (mode === 'focus' && cur?.d?.mac && !cur?.d?.windowsPC && cur.os.macKey(ev.key, !!(ev.metaKey || ev.ctrlKey), !!ev.shiftKey)) { ev.preventDefault(); return; }
    if (mode === 'lineup') {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { lineupTarget = T.MathUtils.clamp(lineupTarget + (ev.key === 'ArrowRight' ? 0.9 : -0.9), lineupMin, lineupMax); syncRange(); }
      return;
    }
    const visible=visibleIndices(),position=visible.indexOf(curIdx);
    if (ev.key === 'ArrowRight' && position<visible.length-1) select(visible[position+1]);
    if (ev.key === 'ArrowLeft' && position>0) select(visible[position-1]);
    if (ev.key === 'p' || ev.key === 'P') { if (!ev.repeat) powerDown(); }
    if (ev.key === 'f' || ev.key === 'F') toggleFold();
    if (ev.key === 'h' || ev.key === 'H') { if (cur.os.hasHome) pressPart('home'); else cur.os.goHome(); }
  });
  window.addEventListener('keyup', ev => { if (mode === 'focus' && (ev.key === 'p' || ev.key === 'P')) powerUp(); });

  setupDeviceExplorer();

  function switchMuseum(kind) {
    if(!['apple','android','windows'].includes(kind)||kind===activeMuseum)return;
    if(mode==='lineup')exitLineup(curIdx);
    if(window.VisionProExperience?.active)window.VisionProExperience.exit();
    activeMuseum=kind;
    document.body.classList.toggle('android-museum',kind==='android');
    document.body.classList.toggle('windows-museum',kind==='windows');
    const title=$('#museumBrandTitle');
    title.textContent=kind==='android'?'Google Android 设备博物馆':kind==='windows'?'Windows 博物馆':'Apple 设备博物馆';
    title.title=kind==='apple'?'彩蛋：单击标题进入 Windows 博物馆':kind==='windows'?'单击标题返回 Apple 博物馆':'Google Android 博物馆';
    $('.brand p').textContent=kind==='android'?'Nexus 全系列 + Pixel 全系列 · Android 手机 / 折叠屏 / 平板':kind==='windows'?'Windows 1.0 至 Windows 11 联想工作站 + Windows Phone 7 至 Windows 10 Mobile 全代手机':'iPhone 全系列 + iPod 全系列 + iPad + Apple Watch + Mac + Apple TV + Vision Pro';
    $('#extraDevices').hidden=kind!=='apple';
    $('#backAppleMuseum').hidden=kind==='apple';
    $('#googleCategory').hidden=kind!=='android';
    $('#windowsCategory').hidden=kind!=='windows';
    $('#deviceSearch').value='';$('#clearDeviceSearch').hidden=true;$('#deviceBrowser').hidden=true;
    $('#deviceCategories').querySelectorAll('button').forEach(b=>{
      b.hidden=kind==='android'?!(b.dataset.family==='all'||b.dataset.family==='google'):kind==='windows'?!(b.dataset.family==='all'||b.dataset.family==='windows'):b.dataset.family==='google'||b.dataset.family==='windows';
      b.classList.toggle('active',b.dataset.family==='all');
    });
    const target=PH.findIndex(d=>kind==='windows'?d.id==='lenovo-win-101':kind==='android'?d.id==='nexus-one':d.id==='iphone');
    renderTimeline();select(Math.max(0,target),{noAnim:true});
    toast(kind==='android'?'已进入 Google Android 博物馆':kind==='windows'?'彩蛋已触发：进入 Windows 博物馆':'已返回 Apple 设备博物馆');
  }
  const brandTitle=$('#museumBrandTitle');
  brandTitle.addEventListener('click',()=>{if(activeMuseum==='apple')switchMuseum('windows');else if(activeMuseum==='windows')switchMuseum('apple');});
  brandTitle.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();brandTitle.click();}});
  $('#extraDevices').addEventListener('click',()=>switchMuseum('android'));
  $('#backAppleMuseum').addEventListener('click',()=>switchMuseum('apple'));

  // ---------- 尺寸与循环 ----------
  function resize() {
    const r = stage.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);
  resize();

  const tmpV = new T.Vector3();
  function loop(now) {
    requestAnimationFrame(loop);
    if (mode === 'focus' && cur) {
      stepCam(now);
      const g = cur.model.group;
      if (intro && !window.__labPhysicsActive) {
        const k = Math.min(1, (now - intro.t0) / 900), e = 1 - Math.pow(1 - k, 3);
        g.rotation.y = intro.from * (1 - e);
        g.position.y = 0.25 * (1 - e) + Math.sin(now / 1400) * 0.012 * e;
        if (k >= 1) intro = null;
      } else if (!window.__labPhysicsActive) g.position.y = Math.sin(now / 1400) * 0.012;
      controls.autoRotate = autoRotate && !drag && !camTween && !window.__teardownActive && now - idleT > 6000 && !cur.os.isOn();
    controls.enableDamping = !window.__teardownActive;
    controls.enabled = !window.__teardownActive;
      cur.os.tick(now); cur.model.update(now);
      controls.update();
    } else if (mode === 'lineup') {
      lineupX += (lineupTarget - lineupX) * 0.12;
      camera.position.set(lineupX, 1.0, 9.2); camera.lookAt(lineupX, 0.74, 0);
      const r = stage.getBoundingClientRect();
      for (const it of lineupItems) {
        const g = it.e.model.group;
        const target = lineupFlip ? Math.PI : 0;
        g.rotation.y += (target - g.rotation.y) * 0.1;
        it.e.os.tick(now); it.e.model.update(now);
        tmpV.set(it.x, it.labelY ?? (it.e.d.dims[0] * 0.01 + 0.02), 0).project(camera);
        const vis = tmpV.x > -1.2 && tmpV.x < 1.2;
        it.el.style.display = vis ? '' : 'none';
        if (vis) { it.el.style.left = ((tmpV.x + 1) / 2 * r.width) + 'px'; it.el.style.top = ((1 - tmpV.y) / 2 * r.height) + 'px'; }
      }
    }
    renderer.render(scene, camera);
  }

  window.museum = { get current() { return cur; }, select, fitView, switchMuseum, get activeMuseum(){return activeMuseum;} }; window.__cam = camera; window.__controls = controls;
  select(0, { noAnim: false });
  requestAnimationFrame(loop);
  setTimeout(() => { $('#loading').style.opacity = 0; }, 300);
})();
