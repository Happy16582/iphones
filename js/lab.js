import * as CANNON from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), panel = $('labPanel');
  if (!window.museum || !panel || !window.THREE) return;
  const T = window.THREE;
  const batteryById = new Map(), damageById = new Map();
  try {
    const saved=JSON.parse(localStorage.getItem('iphoneMuseumLabState')||'{}');
    Object.entries(saved.batteries||{}).forEach(([id,value])=>batteryById.set(id,Math.max(0,Math.min(100,+value||0))));
    Object.entries(saved.damage||{}).forEach(([id,value])=>damageById.set(id,!!value));
  } catch (_) {}
  const state = {
    battery: 100, charging: false, last: performance.now(), owner: null,
    opened: false, cable: true, back: false, batteryOut: false,
    damaged: false, physics: null, body: null, bodyOwner: null,
    height: 1, screenZ: null, backMesh: null, detachedBack: null,
    batteryMesh: null, cableLine: null, wirelessMesh: null, chargeMode: 'wired', osBeforeRepair: null, maxImpact: 0
  };
  const phone = () => window.museum.current;
  const portName = d => d.port === '30pin' ? '30 针 Dock 连接器' : d.port === 'usbc' ? 'USB‑C' : 'Lightning';
  const chargerName = d => portName(d) + (d.year >= 2020 ? ' / MagSafe' : d.year >= 2017 ? ' / Qi 无线充电' : '');
  function toast(s) {
    const el = $('toast');
    if (!el) return;
    el.textContent = s; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function rememberOS(p) { if (state.osBeforeRepair === null) state.osBeforeRepair = p.os.state; }
  function updatePower() {
    const p = phone(); if (!p) return;
    $('labBatteryText').textContent = Math.round(state.battery) + '%';
    $('labBattery').value = state.battery;
    $('labChargerName').textContent = chargerName(p.d);
    $('labChargeState').textContent = state.batteryOut ? '电池已拆下 · 无法充电' : state.charging ? (state.chargeMode==='wireless'?'已连接 · Qi / MagSafe 无线充电':'已连接 · 正在有线充电') : '未连接 · 待机';
    $('labWireless').disabled = p.d.year < 2017;
    $('labWireless').title = p.d.year < 2017 ? '此年代机型不支持 Qi 无线充电' : '开始 / 停止 Qi 无线充电';
    $('labCharger').classList.toggle('charging', state.charging);
    $('labPlug').textContent = state.charging ? '🔌' : '⚡';
  }
  function removeCable() {
    if (!state.cableLine) return;
    const line = state.cableLine;
    if (line.parent) line.parent.remove(line);
    line.geometry.dispose(); line.material.dispose(); state.cableLine = null;
  }
  function removeWireless() {
    if(!state.wirelessMesh)return;
    const m=state.wirelessMesh;if(m.parent)m.parent.remove(m);
    m.geometry.dispose();m.material.dispose();state.wirelessMesh=null;
  }
  function addWireless(p) {
    removeCable();removeWireless();
    const [h,w,d]=p.d.dims;
    state.wirelessMesh=new T.Mesh(new T.TorusGeometry(Math.min(w,h)*.17,.65,10,72),
      new T.MeshBasicMaterial({color:0x72e6ae,transparent:true,opacity:.62,depthWrite:false}));
    state.wirelessMesh.position.set(0,0,-d/2-1.1);
    state.wirelessMesh.name='Qi wireless charging coil';p.model.root.add(state.wirelessMesh);
  }
  function addCable(p) {
    removeCable();removeWireless();
    const [h,w,d] = p.d.dims;
    const y = -h * .48, z = d / 2 + .8;
    const points = [
      new T.Vector3(0,y,z), new T.Vector3(0,y-5,z+3),
      new T.Vector3(9,y-12,z+7), new T.Vector3(18,y-18,z+7)
    ];
    const curve = new T.CatmullRomCurve3(points);
    state.cableLine = new T.Mesh(new T.TubeGeometry(curve,32,.65,8,false),
      new T.MeshStandardMaterial({color:p.d.port==='30pin'?'#b5b8bd':'#e8c88a',metalness:.45,roughness:.4}));
    state.cableLine.name = 'External charging cable';
    p.model.root.add(state.cableLine);
  }
  function saveBattery() {
    if (state.owner) batteryById.set(state.owner.d.id, state.battery);
    try { localStorage.setItem('iphoneMuseumLabState',JSON.stringify({batteries:Object.fromEntries(batteryById),damage:Object.fromEntries(damageById)})); } catch (_) {}
  }
  function restore(owner = state.owner) {
    if (!owner) return;
    const p = owner;
    if (state.opened && p.model.screen && state.screenZ !== null) p.model.screen.position.z = state.screenZ;
    p.model.teardownDisconnected = false;
    removeCable();removeWireless();
    if (state.detachedBack && state.detachedBack.parent) state.detachedBack.parent.remove(state.detachedBack);
    if (state.backMesh) state.backMesh.visible = true;
    if (state.batteryMesh && state.batteryMesh.parent) state.batteryMesh.parent.remove(state.batteryMesh);
    state.opened = false; state.cable = true; state.back = false; state.batteryOut = false; state.charging = false;
    state.screenZ = null; state.backMesh = null; state.detachedBack = null; state.batteryMesh = null;
    const restoreOS = state.osBeforeRepair;
    state.osBeforeRepair = null;
    if (restoreOS && state.battery > 0 && p.os.state !== restoreOS) p.os.go(restoreOS);
    updatePower();
  }
  function openScreen() {
    const p = phone(); if (!p || state.opened) return;
    rememberOS(p);
    if (!p.model.screen) return;
    state.owner = p; state.opened = true; state.screenZ = p.model.screen.position.z;
    p.model.screen.position.z += 9;
    addCable(p);
    $('labRepairStatus').textContent = '屏幕已抬起，排线仍连接，屏幕系统保持原状态。';
    toast('屏幕已抬起：排线仍连接');
  }
  $('labOpenScreen')?.addEventListener('click', openScreen);
  $('labDisconnect')?.addEventListener('click', () => {
    const p = phone(); if (!p) return;
    if (!state.opened) openScreen();
    rememberOS(p); state.cable = false; p.model.teardownDisconnected = true; p.os.go('off');
    if (state.cableLine) state.cableLine.material.color.set('#777777');
    $('labRepairStatus').textContent = '屏幕排线已断开，显示屏熄灭。';
    toast('屏幕排线已断开');
  });
  $('labOpenBack')?.addEventListener('click', () => {
    const p = phone(); if (!p || state.back) return;
    rememberOS(p);
    const back = p.model.backPlate;
    if (back) {
      state.backMesh = back; back.visible = false;
      state.detachedBack = back.clone(); state.detachedBack.position.copy(back.position);
      state.detachedBack.position.z -= 9; p.model.root.add(state.detachedBack);
    }
    const [h,w,d] = p.d.dims;
    state.batteryMesh = new T.Mesh(
      new T.BoxGeometry(Math.min(42,w*.65),Math.min(62,h*.5),2.4),
      new T.MeshStandardMaterial({color:'#30343a',metalness:.45,roughness:.35})
    );
    state.batteryMesh.position.set(0,0,-d/2+2); p.model.root.add(state.batteryMesh);
    state.back = true; $('labRepairStatus').textContent = '后盖已打开，内部电池位置已暴露。';
    toast('后盖已打开');
  });
  $('labRemoveBattery')?.addEventListener('click', () => {
    const p = phone(); if (!p) return;
    if (!state.back) $('labOpenBack').click();
    if (state.batteryMesh) { state.batteryMesh.position.z -= 12; state.batteryMesh.position.x += p.d.dims[1]*.35; }
    state.batteryOut = true; state.charging = false; p.os.go('off'); updatePower();
    $('labRepairStatus').textContent = '电池已取出；当前设备已断电，装回电池后才能供电。';
    toast('电池已取出');
  });
  $('labRestore')?.addEventListener('click', () => {
    restore(phone()); $('labRepairStatus').textContent = '快速维修复原完成：屏幕、后盖与电池已恢复。';
    toast('已装回并复原');
  });

  $('labBattery').addEventListener('input', e => {
    state.battery = +e.target.value; saveBattery();
    const p = phone(); if (state.battery === 0 && p.os.isOn()) p.os.go('off');
    updatePower();
  });
  $('labCharge').addEventListener('click', () => {
    const p = phone(); if (state.batteryOut) { toast('电池已拆下，不能充电'); return; }
    state.charging = !(state.charging && state.chargeMode==='wired');
    state.chargeMode='wired';
    if (state.charging) addCable(p); else removeCable();
    updatePower(); toast(state.charging ? '已连接 ' + portName(p.d) + ' 充电线' : '已拔下充电器');
  });
  $('labWireless').addEventListener('click', () => {
    const p=phone();if(state.batteryOut){toast('电池已拆下，不能充电');return;}
    if(p.d.year<2017){toast('此机型不支持无线充电');return;}
    state.charging=!(state.charging&&state.chargeMode==='wireless');
    state.chargeMode='wireless';
    if(state.charging)addWireless(p);else removeWireless();
    updatePower();toast(state.charging?'已放置在 Qi / MagSafe 无线充电器上':'已停止无线充电');
  });
  $('labDrain').addEventListener('click', () => {
    state.battery = Math.max(0,state.battery-20); saveBattery();
    if (!state.battery && phone().os.isOn()) phone().os.go('off');
    updatePower(); toast('已模拟 20% 电量消耗');
  });
  document.querySelectorAll('[data-lab-tab]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-lab-tab]').forEach(x => x.classList.toggle('active',x===b));
    document.querySelectorAll('[data-lab-page]').forEach(x => {
      x.hidden = x.dataset.labPage !== b.dataset.labTab;
      x.classList.toggle('active',!x.hidden);
    });
  }));
  const labPanel = $('labPanel'), labMinimize = $('labMinimize'), labRestorePanel = $('labRestorePanel');
  labMinimize?.addEventListener('click', () => {
    labPanel?.classList.add('is-minimized');
    if (labRestorePanel) labRestorePanel.hidden = false;
  });
  labRestorePanel?.addEventListener('click', () => {
    labPanel?.classList.remove('is-minimized');
    labRestorePanel.hidden = true;
  });
  $('labHeight').addEventListener('input',e => {
    state.height=+e.target.value; $('labHeightText').textContent=state.height.toFixed(1)+' m';
  });

  function makeWorld() {
    const world = new CANNON.World({gravity:new CANNON.Vec3(0,-98.2,0)});
    world.broadphase = new CANNON.SAPBroadphase(world); world.allowSleep = true;
    const ground = new CANNON.Body({mass:0,shape:new CANNON.Plane()});
    ground.quaternion.setFromEuler(-Math.PI/2,0,0); world.addBody(ground); return world;
  }
  function stopDrop(resetPose=false) {
    if (state.body && state.physics) state.physics.removeBody(state.body);
    if (resetPose && state.bodyOwner) {
      state.bodyOwner.model.group.position.set(0,0,0);
      state.bodyOwner.model.group.rotation.set(0,0,0);
    }
    state.body = null; state.bodyOwner = null; window.__labPhysicsActive = false;
  }
  function drop() {
    const p=phone(); if (!p) return;
    if(document.body.classList.contains('lineup')){toast('请先退出全家福模式，再进行摔落实验。');return;}
    if (state.opened || state.back || state.batteryOut || window.__teardownActive) {
      $('labDamageStatus').textContent='请先完成装回，再进行摔落测试。'; toast('维修状态下不能摔落'); return;
    }
    if (!state.physics) state.physics=makeWorld();
    stopDrop(true);
    const [h,w,d]=p.d.dims;
    const body=new CANNON.Body({mass:.18,linearDamping:.08,angularDamping:.16,allowSleep:true});
    body.addShape(new CANNON.Box(new CANNON.Vec3(w/200,h/200,d/200)));
    body.position.set(0,h/200+state.height*10,0);
    body.quaternion.setFromEuler((Math.random()-.5)*.2,(Math.random()-.5)*.3,(Math.random()-.5)*.35);
    body.angularVelocity.set(1.4,1.1,1.8); state.physics.addBody(body);
    state.body=body; state.bodyOwner=p; state.maxImpact=0; state.damaged=!!damageById.get(p.d.id);
    stage.classList.toggle('lab-damaged',state.damaged); $('labDamageStatus').classList.toggle('damaged',state.damaged);
    window.__labPhysicsActive=true; $('labDamageStatus').textContent='正在下落并计算碰撞冲击…';
    toast('手机已释放：重力与碰撞模拟开始');
  }
  $('labDrop').addEventListener('click',drop);
  $('labPick').addEventListener('click',() => {
    stopDrop(true);
    $('labDamageStatus').textContent=state.damaged?'手机已捡起，外观仍有损伤，请执行维修。':'手机已捡起，机身已复位。';
    toast('已捡起手机');
  });
  $('labFixDamage').addEventListener('click',() => {
    state.damaged=false; if(phone())damageById.delete(phone().d.id); saveBattery(); stage.classList.remove('lab-damaged');
    $('labDamageStatus').classList.remove('damaged');
    $('labDamageStatus').textContent='外观维修完成，机身状态恢复。'; toast('外观维修完成');
  });

  let previousFrame=performance.now();
  function physicsFrame(now) {
    if (state.body && state.physics) {
      if (state.bodyOwner !== phone()) stopDrop(true);
      else {
        const dt=Math.min((now-previousFrame)/1000,1/30); state.physics.step(1/60,dt,3);
        const p=state.bodyOwner, b=state.body;
        p.model.group.position.set(b.position.x,b.position.y,b.position.z);
        p.model.group.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
        state.maxImpact=Math.max(state.maxImpact,Math.abs(b.velocity.y));
        if (b.sleepState===CANNON.Body.SLEEPING) {
          // Keep the museum's idle animation paused while the device rests on the floor.
          window.__labPhysicsActive=true; state.body=null;
          if (state.maxImpact>20) {
            state.damaged=true; damageById.set(p.d.id,true); saveBattery(); stage.classList.add('lab-damaged');
            $('labDamageStatus').textContent='检测到较强碰撞：屏幕 / 外壳出现实验性裂纹与磕碰效果。请维修。';
            $('labDamageStatus').classList.add('damaged');
          } else $('labDamageStatus').textContent='碰撞结束，手机已落地。可捡起或继续维修。';
        }
      }
    }
    previousFrame=now; requestAnimationFrame(physicsFrame);
  }
  function tick(now) {
    const dt=Math.min(2,(now-state.last)/1000); state.last=now;
    const p=phone();
    if (state.charging && !state.batteryOut) state.battery=Math.min(100,state.battery+dt*1.15);
    if(state.wirelessMesh){const pulse=1+Math.sin(now/240)*.045;state.wirelessMesh.scale.setScalar(pulse);state.wirelessMesh.material.opacity=.48+Math.sin(now/240)*.14;}
    else if (p && p.os.isOn()) state.battery=Math.max(0,state.battery-dt*.035);
    if (state.battery<=0 && p && p.os.isOn()) {p.os.go('off');toast('电量耗尽，设备已关机');}
    saveBattery(); updatePower(); requestAnimationFrame(tick);
  }
  let lastPhone=null;
  function watchPhone() {
    const p=phone();
    if (p!==lastPhone) {
      if (lastPhone) { restore(lastPhone); batteryById.set(lastPhone.d.id,state.battery); }
      stopDrop(true); state.charging=false; removeCable();removeWireless();state.owner=p;
      state.battery=batteryById.has(p.d.id)?batteryById.get(p.d.id):100;
      state.damaged=!!damageById.get(p.d.id); stage.classList.toggle('lab-damaged',state.damaged);
      $('labDamageStatus').classList.toggle('damaged',state.damaged); $('labDamageStatus').textContent=state.damaged?'该展品仍有上次摔落损伤，请执行维修。':'机身完好。可选择高度进行碰撞测试。';
      lastPhone=p; $('labPhoneName').textContent=p.d.name; updatePower();
    }
    requestAnimationFrame(watchPhone);
  }
  window.__lab = { get battery(){return state.battery;}, get charging(){return state.charging;}, get damaged(){return state.damaged;}, restore:()=>restore(phone()) };
  window.__labPhysicsActive=false;
  lastPhone=phone(); state.owner=lastPhone; state.battery=batteryById.get(lastPhone.d.id)??100;
  $('labPhoneName').textContent=lastPhone.d.name; updatePower();
  requestAnimationFrame(tick); requestAnimationFrame(physicsFrame); requestAnimationFrame(watchPhone);
})();
