import * as CANNON from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';

(() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), panel = $('labPanel');
  if (!window.museum || !panel || !window.THREE) return;
  const T = window.THREE;
  const batteryById = new Map(), damageById = new Map(), damageVisuals = new Map();
  try {
    const saved=JSON.parse(localStorage.getItem('iphoneMuseumLabState')||'{}');
    Object.entries(saved.batteries||{}).forEach(([id,value])=>batteryById.set(id,Math.max(0,Math.min(100,+value||0))));
    Object.entries(saved.damage||{}).forEach(([id,value])=>damageById.set(id,value&&typeof value==='object'?value:(value?{legacy:true,items:[{name:'历史损伤',level:'轻度'}]}:null)));
  } catch (_) {}
  const state = {
    battery: 100, charging: false, last: performance.now(), owner: null,
    opened: false, cable: true, back: false, batteryOut: false,
    damaged: false, damage: null, physics: null, body: null, bodyOwner: null,
    height: 1, screenZ: null, backMesh: null, detachedBack: null,
    batteryMesh: null, cableLine: null, wirelessMesh: null, chargeMode: 'wired', osBeforeRepair: null, maxImpact: 0
  };
  const phone = () => window.museum.current;
  const portName = d => d.family === 'apple-watch' ? 'Apple Watch 磁吸充电器' : d.port === '30pin' ? '30 针 Dock 连接器' : d.port === 'usbc' ? 'USB‑C' : d.port === 'usb-a-male' ? '内置 USB‑A 插头' : d.port === 'shuffle-dock' ? 'iPod shuffle USB Dock' : d.port === 'shuffle-audio' ? '3.5mm USB 耳机适配器' : d.port === 'none' ? '无有线接口' : 'Lightning';
  const chargerName = d => d.family === 'apple-watch' ? 'Apple Watch 磁吸式无线充电器' : portName(d) + (d.family === 'ipad' || d.family === 'ipod-touch' ? '' : (d.year >= 2020 ? ' / MagSafe' : d.year >= 2017 ? ' / Qi 无线充电' : ''));
  function toast(s) {
    const el = $('toast');
    if (!el) return;
    el.textContent = s; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2200);
  }
  function rememberOS(p) { if (state.osBeforeRepair === null) state.osBeforeRepair = p.os.state; }
  function updatePower() {
    const p = phone(); if (!p?.d) return;
    if(p.d.windowsPC){$('labBatteryText').textContent=state.batteryOut?'PSU 已拆':'AC';$('labBattery').value=state.batteryOut?0:100;$('labBattery').disabled=true;$('labChargerName').textContent='Lenovo 交流电源线 · ATX PSU';$('labChargeState').textContent=state.batteryOut?'ATX 电源已拆下 · 主机断电':state.charging?'已连接 · 外接交流电源线':'待机 · 内置 ATX 电源';$('labWireless').disabled=true;$('labCharge').disabled=!!state.batteryOut;$('labWireless').title='台式工作站不支持 Qi / MagSafe 无线充电';$('labCharge').title=state.charging?'断开交流电源':'连接交流电源';$('labCharger').classList.toggle('charging',state.charging);$('labPlug').textContent=state.charging?'🔌':'⚡';p.os.acConnected=!state.batteryOut&&!(!state.charging&&p.os.acConnected===false);return;}
    $('labBattery').disabled=false;
    if ((p.d.family === 'ipad' || p.d.family === 'ipod-touch') && state.chargeMode === 'wireless') { state.charging = false; state.chargeMode = 'wired'; removeWireless(); }
    $('labBatteryText').textContent = Math.round(state.battery) + '%';
    $('labBattery').value = state.battery;
    $('labChargerName').textContent = chargerName(p.d);
    $('labChargeState').textContent = state.batteryOut ? '电池已拆下 · 无法充电' : state.charging ? (state.chargeMode==='wireless'?(p.d.family==='apple-watch'?'已连接 · Apple Watch 磁吸无线充电':'已连接 · Qi / MagSafe 无线充电'):'已连接 · 正在有线充电') : '未连接 · 待机';
    $('labWireless').disabled = p.d.family === 'ipad' || p.d.family === 'ipod-touch' || (p.d.family !== 'apple-watch' && p.d.year < 2017);
    $('labCharge').disabled = p.d.family === 'apple-watch';
    $('labWireless').title = p.d.family === 'apple-watch' ? 'Apple Watch 使用专用磁吸无线充电器' : p.d.family === 'ipad' ? 'iPad 全系列仅支持有线充电' : p.d.family === 'ipod-touch' ? 'iPod touch 全系列仅支持有线充电' : (p.d.year < 2017 ? '此年代机型不支持 Qi 无线充电' : '开始 / 停止 Qi 无线充电');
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
    const points = p.d.windowsPC?[new T.Vector3(390,-35,-d*.48),new T.Vector3(410,-140,-d*.55),new T.Vector3(510,-210,-d*.62),new T.Vector3(610,-230,-d*.68)]:[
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
    if(state.screenVisible!==undefined&&state.screenVisible!==null&&p.model.screen)p.model.screen.visible=state.screenVisible;state.screenVisible=null;
    p.model.teardownDisconnected = false;
    removeCable();removeWireless();
    if (state.detachedBack && state.detachedBack.parent) state.detachedBack.parent.remove(state.detachedBack);
    if (state.backMesh) state.backMesh.visible = true;
    if (state.batteryMesh && state.batteryMesh.parent) state.batteryMesh.parent.remove(state.batteryMesh);
    state.opened = false; state.cable = true; state.back = false; state.batteryOut = false; state.charging = false;
    state.screenZ = null; state.backMesh = null; state.detachedBack = null; state.batteryMesh = null;
    const restoreOS = state.osBeforeRepair;
    state.osBeforeRepair = null;
    if(p.d.windowsPC)p.os.acConnected=true;
    if (restoreOS && state.battery > 0 && p.os.state !== restoreOS) p.os.go(restoreOS);
    updatePower();
  }
  function openScreen() {
    const p = phone(); if (!p || state.opened) return;
    rememberOS(p);
    if (!p.model.screen) return;
    state.owner = p; state.opened = true; state.screenZ = p.model.screen.position.z;
    p.model.screen.position.z += 9;
    if(p.d.windowsPC){removeCable();const curve=new T.CatmullRomCurve3([new T.Vector3(-150,110,-45),new T.Vector3(-35,55,-95),new T.Vector3(210,15,-120),new T.Vector3(300,-35,-150)]);state.cableLine=new T.Mesh(new T.TubeGeometry(curve,40,1.8,8,false),new T.MeshStandardMaterial({color:'#8b929a',metalness:.35,roughness:.48}));state.cableLine.name='Lenovo monitor video cable';p.model.root.add(state.cableLine);}else addCable(p);
    $('labRepairStatus').textContent = p.d.windowsPC?'显示器面板已抬起，视频线仍连接，主机保持运行。':'屏幕已抬起，排线仍连接，屏幕系统保持原状态。';
    toast('屏幕已抬起：排线仍连接');
  }
  $('labOpenScreen')?.addEventListener('click', openScreen);
  $('labDisconnect')?.addEventListener('click', () => {
    const p = phone(); if (!p) return;
    if (!state.opened) openScreen();
    rememberOS(p); state.cable = false;
    if(p.d.windowsPC){state.screenVisible=p.model.screen?.visible??true;if(p.model.screen)p.model.screen.visible=false;$('labRepairStatus').textContent='显示器视频/供电连接已断开；主机仍在运行。';toast('显示器已与主机断开');return;}
    p.model.teardownDisconnected = true; p.os.go('off');
    if (state.cableLine) state.cableLine.material.color.set('#777777');
    $('labRepairStatus').textContent = '屏幕排线已断开，显示屏熄灭。';
    toast('屏幕排线已断开');
  });
  $('labOpenBack')?.addEventListener('click', () => {
    const p = phone(); if (!p || state.back) return;
    rememberOS(p);
    if(p.d.windowsPC){state.owner=p;state.back=true;$('labRepairStatus').textContent='主机服务侧板已解锁。可在拆机实验室进一步拆出 ATX 电源、主板、显卡、散热和存储组件。';toast('联想主机服务侧板已打开');return;}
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
    if(p.d.windowsPC){const psu=new T.Mesh(new T.BoxGeometry(120,68,110),new T.MeshStandardMaterial({color:'#333941',metalness:.55,roughness:.38}));psu.name='Removed Lenovo ATX power supply';psu.position.set(430,70,80);p.model.root.add(psu);state.batteryMesh=psu;state.batteryOut=true;state.charging=false;p.os.acConnected=false;p.os.go('off');updatePower();$('labRepairStatus').textContent='ATX 电源模块已取出，主机断电。装回电源并重新接入交流电才能启动。';toast('ATX 电源已取出');return;}
    if (state.batteryMesh) { state.batteryMesh.position.z -= 12; state.batteryMesh.position.x += p.d.dims[1]*.35; }
    state.batteryOut = true; state.charging = false; p.os.go('off'); updatePower();
    $('labRepairStatus').textContent = '电池已取出；当前设备已断电，装回电池后才能供电。';
    toast('电池已取出');
  });
  $('labRestore')?.addEventListener('click', () => {
    const p=phone();restore(p);$('labRepairStatus').textContent=p?.d?.windowsPC?'快速维修复原完成：显示器连接、机箱侧板与 ATX 电源已恢复。':'快速维修复原完成：屏幕、后盖与电池已恢复。';
    toast('已装回并复原');
  });

  $('labBattery').addEventListener('input', e => {
    state.battery = +e.target.value; saveBattery();
    const p = phone(); if (state.battery === 0 && p.os.isOn()) p.os.go('off');
    updatePower();
  });
  $('labCharge').addEventListener('click', () => {
    const p = phone(); if (state.batteryOut) { toast(p.d.windowsPC?'ATX 电源已拆下，不能接通':'电池已拆下，不能充电'); return; }
    state.charging = !(state.charging && state.chargeMode==='wired');
    state.chargeMode='wired';
    if(p.d.windowsPC){p.os.acConnected=state.charging;if(state.charging){addCable(p);if(['off','shutdown'].includes(p.os.state))p.os.powerShort();}else{removeCable();if(p.os.isOn())p.os.go('off');}updatePower();toast(state.charging?'已接入 Lenovo 交流电源':'已断开交流电源，主机断电');return;}
    if (state.charging) {addCable(p);if((state.damage?.items||[]).some(x=>x.key==='batteryDead'||x.key==='batteryBurnt')&&state.battery>0&&!p.os.isOn())p.os.go('on');} else removeCable();
    updatePower(); toast(state.charging ? '已连接 ' + portName(p.d) + ' 充电线' : '已拔下充电器');
  });
  $('labWireless').addEventListener('click', () => {
    const p=phone();if(p.d.windowsPC){toast('台式工作站不支持无线充电');return;}if(state.batteryOut){toast('电池已拆下，不能充电');return;}
    if(p.d.year<2017){toast('此机型不支持无线充电');return;}
    state.charging=!(state.charging&&state.chargeMode==='wireless');
    state.chargeMode='wireless';
    if(state.charging){addWireless(p);if((state.damage?.items||[]).some(x=>x.key==='batteryDead'||x.key==='batteryBurnt')&&state.battery>0&&!p.os.isOn())p.os.go('on');}else removeWireless();
    updatePower();toast(state.charging?'已放置在 Qi / MagSafe 无线充电器上':'已停止无线充电');
  });
  $('labDrain').addEventListener('click', () => {
    const p=phone();if(p.d.windowsPC){state.charging=false;p.os.acConnected=false;removeCable();if(p.os.isOn())p.os.go('off');updatePower();toast('已模拟交流电源中断，工作站断电');return;}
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
  function toggleLabPanel(){const minimized=labPanel?.classList.toggle('is-minimized');if(labRestorePanel)labRestorePanel.hidden=!minimized;if(labMinimize){labMinimize.textContent=minimized?'↗':'−';labMinimize.title=minimized?'还原':'最小化';}}
  labMinimize?.addEventListener('click',toggleLabPanel);
  labRestorePanel?.addEventListener('click',()=>{labPanel?.classList.remove('is-minimized');if(labRestorePanel)labRestorePanel.hidden=true;if(labMinimize){labMinimize.textContent='−';labMinimize.title='最小化';}});
  $('labHeight').addEventListener('input',e => {
    state.height=+e.target.value; $('labHeightText').textContent=state.height.toFixed(1)+' m';
  });
  const dropSpeed=$('labDropSpeed');
  if(dropSpeed)dropSpeed.addEventListener('change',()=>{const fast=dropSpeed.value==='extreme';$('labDropSpeedText').textContent=fast?'极速：1 km / 500 ms':'标准物理速度';});


  const levelName=n=>n===1?'轻度':n===2?'中度':'重度';
  function generateDamage(p,height,impact){
    const items=[],fold=!!p.d.fold,roll=chance=>Math.random()<Math.min(.96,chance);
    const severity=()=>height>=100?3:height>=10?2:1;
    const lv=severity(),base=Math.min(1,Math.max(0,height)/1000);
    const add=(key,name,prob,level=lv)=>{if(roll(prob))items.push({key,name,level:levelName(level)});};
    add('crack','屏幕玻璃裂纹',.12+base*.78);
    add('touchLight','触摸层失灵',.08+base*.35,1);
    add('touchMedium','触摸层失灵',.03+base*.34,2);
    add('touchHeavy','触摸层失灵',.015+base*.27,3);
    add('touchFailLight','触摸层失效',.025+base*.16,1);
    add('touchFailMedium','触摸层失效',.012+base*.13,2);
    add('touchFailHeavy','触摸层失效',.006+base*.09,3);
    add('liquidLow','屏幕低等漏液',.02+base*.28,1);
    add('liquidMid','屏幕中等漏液',.01+base*.23,2);
    add('liquidHigh','屏幕高等漏液',.005+base*.16,3);
    add('back','后盖脱落',.04+base*.42);
    add('camera','摄像头彻底损坏',.015+base*.19);
    add('batteryDead','电池损坏（只能连接充电器维持亮屏）',.012+base*.16);
    add('board','主板损坏',.006+base*.10);
    add('batteryBurnt','电池烧毁并灼伤屏幕',.002+base*.045);
    add('frameDent','中框凹陷与边角变形',.08+base*.62);
    add('frameScratch','机身边框多处刮伤',.16+base*.68,Math.max(1,lv-1));
    add('rearGlass','后盖玻璃碎裂',.04+base*.58);
    add('cameraGlass','摄像头保护玻璃碎裂',.035+base*.48);
    add('buttonDamage','实体按键卡死或脱落',.025+base*.38);
    add('speakerDamage','扬声器/麦克风网罩变形',.03+base*.42);
    add('portDamage','充电接口变形',.02+base*.34);
    add('frameWarp','机身结构弯曲',.005+base*.32,3);
    if(fold){add('hinge','折叠铰链断裂',.025+base*.25);add('innerScreen','折叠内屏损坏',.08+base*.42);add('innerDead','折叠内屏彻底损坏',.01+base*.18,3);add('outerScreen','折叠外屏重度损坏',.02+base*.24,3);}
    // Catastrophic logic-board / silicon failures are separate from ordinary cosmetic damage.
    const criticalChance=Math.min(.94,Math.pow(base,1.45)*.78+Math.min(.14,Math.max(0,impact-42)/1800));
    if(roll(criticalChance)){
      const critical=['boardDead','socDead','powerIcDead','nandDead','basebandDead'];
      const key=critical[Math.floor(Math.random()*critical.length)];
      const labels={boardDead:'主板彻底损坏（设备无法开机）',socDead:'主处理器 / SoC 芯片彻底损坏（设备无法开机）',powerIcDead:'电源管理芯片 PMIC 彻底损坏（设备无法开机）',nandDead:'NAND 存储芯片损坏（设备无法完成启动）',basebandDead:'基带芯片与主板电路损坏（设备无法正常启动）'};
      items.push({key,name:labels[key],level:'彻底损坏'});
    }
    if(impact>42&&items.length===0)add('crack','屏幕玻璃裂纹',.45,1);
    return {height,impact,items,criticalFailure:items.some(x=>['boardDead','socDead','powerIcDead','nandDead','basebandDead'].includes(x.key))};
  }
  function renderDamageReport(dmg){
    const el=$('labDamageReport');if(!el)return;
    if(!dmg||!dmg.items?.length){el.textContent='损伤报告：暂无损伤。';return;}
    el.innerHTML='<strong>损伤报告</strong><br>'+dmg.items.map(x=>x.name+' · '+x.level).join('<br>');
  }
  function removeDamageVisual(p){
    if(!p)return;
    // Remove by both registry and scene-graph name. This also cleans up orphaned
    // overlays left by older versions or after a model/root was rebuilt.
    const targets=new Set();
    const registered=damageVisuals.get(p.d.id);if(registered)targets.add(registered);
    const scanRoot=p.model?.group||p.model?.root;
    if(scanRoot)scanRoot.traverse(o=>{if(o.name==='phone-impact-damage')targets.add(o);});
    for(const node of targets){
      if(node.parent)node.parent.remove(node);
      node.traverse(o=>{
        if(o.geometry)o.geometry.dispose();
        if(o.material){
          const mats=Array.isArray(o.material)?o.material:[o.material];
          mats.forEach(m=>{if(m&&m.userData&&m.userData.phoneDamageOverlay)m.dispose();});
        }
      });
    }
    damageVisuals.delete(p.d.id);
    // Clear any stale report even when no overlay group was registered.
    if(p===phone())renderDamageReport(null);
  }
  function applyDamageVisual(p,dmg){
    removeDamageVisual(p);renderDamageReport(dmg);if(!dmg?.items?.length)return;
    const T=window.THREE,root=p.model.root,group=new T.Group();group.name='phone-impact-damage';root.add(group);
    const screen=p.model.screen,sw=p.model.sw||p.d.dims[1]*.88,sh=p.model.sh||p.d.dims[0]*.88;
    const keys=dmg.items.map(x=>x.key);
    const overlay=(color,opacity,x=0,y=0,w=sw,h=sh)=>{const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});mat.userData.phoneDamageOverlay=true;const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.name='phone-damage-burn-overlay';m.position.set(x,y,.04);m.renderOrder=34;sg.add(m);return m;};
    if(screen){
      const sg=new T.Group();sg.position.set(screen.position.x,screen.position.y,screen.position.z+.16);group.add(sg);
      const makePatch=(color,opacity,x,y,r)=>{const mat=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});mat.userData.phoneDamageOverlay=true;const m=new T.Mesh(new T.CircleGeometry(r,32),mat);m.name='phone-damage-liquid-patch';m.position.set(x,y,.02);m.renderOrder=31;sg.add(m);};
      if(keys.some(k=>k.startsWith('liquid'))){const amount=keys.includes('liquidHigh')?7:keys.includes('liquidMid')?4:2;for(let i=0;i<amount;i++)makePatch(i%2?'#6d174f':'#21104b',.42,((i*37)%7-3)*sw*.075,((i*53)%9-4)*sh*.075,Math.min(sw,sh)*(.055+(i%3)*.025));}
      if(keys.includes('batteryBurnt')){overlay('#050505',.98,sw*.22,-sh*.12,sw*.42,sh*.38);}
      if(keys.some(k=>['crack','innerScreen','innerDead','outerScreen'].includes(k))){
        const pts=[];const crackLevel=dmg.items.find(x=>x.key==='crack')?.level||1;const lines=keys.includes('innerDead')||keys.includes('outerScreen')?24:keys.includes('crack')?(crackLevel===3?22:crackLevel===2?14:8):5;
        for(let i=0;i<lines;i++){const x=(Math.random()-.5)*sw*.8,y=(Math.random()-.5)*sh*.8,ex=x+(Math.random()-.5)*sw*.42,ey=y+(Math.random()-.5)*sh*.42;pts.push(new T.Vector3(x,y,.035),new T.Vector3(ex,ey,.035),new T.Vector3(ex,ey,.035),new T.Vector3(ex+(Math.random()-.5)*sw*.16,ey+(Math.random()-.5)*sh*.16,.035));}
        const geo=new T.BufferGeometry().setFromPoints(pts);const lineMat=new T.LineBasicMaterial({color:'#dce8f4',transparent:true,opacity:.88});lineMat.userData.phoneDamageOverlay=true;const line=new T.LineSegments(geo,lineMat);line.name='phone-damage-cracks';line.renderOrder=33;sg.add(line);
      }
      if(keys.some(k=>['innerDead','board','boardDead','socDead','powerIcDead','nandDead','basebandDead'].includes(k)))overlay('#08080a',.92,0,0,sw,sh);
    }
    if(keys.includes('back')&&p.model.backPlate){const back=p.model.backPlate.clone();back.position.copy(p.model.backPlate.position);back.position.z-=8;back.position.x+=p.d.dims[1]*.12;back.rotation.y=.12;group.add(back);}
    if(keys.includes('camera')){const mark=new T.Mesh(new T.SphereGeometry(4,16,12),new T.MeshBasicMaterial({color:'#080808'}));mark.position.set(-p.d.dims[1]*.34,p.d.dims[0]*.38,p.d.dims[2]/2+2);group.add(mark);}
    const [phoneH,phoneW,phoneD]=p.d.dims;
    const scratchMat=new T.LineBasicMaterial({color:'#aeb5bf',transparent:true,opacity:.82});
    scratchMat.userData.phoneDamageOverlay=true;
    if(keys.includes('frameScratch')||keys.includes('frameDent')||keys.includes('frameWarp')){
      for(let i=0;i<(keys.includes('frameWarp')?10:keys.includes('frameDent')?6:4);i++){
        const side=i%4,along=(Math.random()-.5)*phoneH*.78;
        const x=side===0?-phoneW*.49:side===1?phoneW*.49:(Math.random()-.5)*phoneW*.9;
        const y=side===2?-phoneH*.48:side===3?phoneH*.48:along;
        const z=phoneD*.5+1.4;
        const pts=[new T.Vector3(x,y,z),new T.Vector3(x+(Math.random()-.5)*phoneW*.09,y+(Math.random()-.5)*phoneH*.035,z+.25)];
        const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),scratchMat);line.name='phone-frame-scratch';group.add(line);
      }
    }
    if(keys.includes('frameDent')||keys.includes('frameWarp')){
      const dentMat=new T.MeshStandardMaterial({color:'#252a31',metalness:.78,roughness:.42});dentMat.userData.phoneDamageOverlay=true;
      for(let i=0;i<(keys.includes('frameWarp')?5:2);i++){const dent=new T.Mesh(new T.SphereGeometry(Math.max(1,phoneW*.025),10,8),dentMat);dent.scale.set(1,.32,.22);dent.position.set((i%2?1:-1)*phoneW*.49,(i-2)*phoneH*.13,phoneD*.48);group.add(dent);}
    }
    if(keys.includes('rearGlass')||keys.includes('back')){
      const rearMat=new T.MeshBasicMaterial({color:'#d9e4ef',transparent:true,opacity:.72,wireframe:true});rearMat.userData.phoneDamageOverlay=true;
      const rear=new T.Mesh(new T.PlaneGeometry(phoneW*.82,phoneH*.82),rearMat);rear.name='phone-rear-glass-fracture';rear.position.set(0,0,-phoneD*.5-1);group.add(rear);
    }
    if(keys.includes('cameraGlass')){for(let i=0;i<3;i++){const lens=new T.Mesh(new T.CircleGeometry(Math.max(2,phoneW*.035),24),new T.MeshBasicMaterial({color:'#151a20',transparent:true,opacity:.9}));lens.position.set(-phoneW*.34+i*phoneW*.095,phoneH*.39,phoneD*.5+2.5);group.add(lens);}}
    if(keys.includes('buttonDamage')){const button=new T.Mesh(new T.BoxGeometry(Math.max(2,phoneW*.12),Math.max(2,phoneH*.018),phoneD*.7),new T.MeshStandardMaterial({color:'#171a20',metalness:.65,roughness:.5}));button.position.set(phoneW*.5,phoneH*.16,0);group.add(button);}
    if(keys.includes('speakerDamage')||keys.includes('portDamage')){const debrisMat=new T.MeshStandardMaterial({color:'#555d68',metalness:.65,roughness:.6});for(let i=0;i<7;i++){const bit=new T.Mesh(new T.BoxGeometry(phoneW*.018,phoneD*.65,Math.max(1,phoneD*.22)),debrisMat);bit.position.set((i-3)*phoneW*.035,-phoneH*.49,phoneD*.5+1);bit.rotation.z=(Math.random()-.5)*.35;group.add(bit);}}
    if(keys.includes('hinge')&&p.d.fold){const hinge=new T.Mesh(new T.BoxGeometry(7,p.d.dims[0]*.82,5),new T.MeshStandardMaterial({color:'#a32626',metalness:.5,roughness:.3}));hinge.position.set(0,0,0);group.add(hinge);}
    damageVisuals.set(p.d.id,group);
    if(keys.includes('board')||keys.includes('batteryBurnt')){p.os.go('off');}
    if(keys.includes('batteryDead')||keys.includes('batteryBurnt')){if(!state.charging&&p.os.isOn())p.os.go('off');}
  }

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
    state.body = null; state.bodyOwner = null; state.fastDrop=null; window.__labPhysicsActive = false;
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
    const startY=h/200+state.height*10,landY=h/200+.25;
    body.position.set(0,startY,0);
    body.quaternion.setFromEuler((Math.random()-.5)*.2,(Math.random()-.5)*.3,(Math.random()-.5)*.35);
    body.angularVelocity.set(1.4,1.1,1.8); state.physics.addBody(body);
    state.body=body; state.bodyOwner=p; state.maxImpact=0; state.damage=damageById.get(p.d.id)||null;state.damaged=!!(state.damage&&state.damage.items&&state.damage.items.length);
    const extreme=dropSpeed?.value==='extreme';
    state.fastDrop=extreme?{start:performance.now(),duration:Math.max(120,500*state.height/1000),from:startY,to:landY,rotation:body.quaternion.clone()}:null;
    stage.classList.remove('lab-damaged'); $('labDamageStatus').classList.toggle('damaged',state.damaged);
    window.__labPhysicsActive=true; $('labDamageStatus').textContent=extreme?(state.height>=1000?'极速下落：1 公里 / 500 毫秒…':'极速下落中…'):'正在下落并计算碰撞冲击…';
    toast(extreme?'极速摔落已启动':'手机已释放：重力与碰撞模拟开始');
  }
  $('labDrop').addEventListener('click',drop);
  $('labPick').addEventListener('click',() => {
    stopDrop(true);
    $('labDamageStatus').textContent=state.damaged?'手机已捡起，外观仍有损伤，请执行维修。':'手机已捡起，机身已复位。';
    toast('已捡起手机');
  });
  $('labFixDamage').addEventListener('click',() => {
    const p=phone();if(p&&(state.damage?.criticalFailure||(state.damage?.items||[]).some(x=>['boardDead','socDead','powerIcDead','nandDead','basebandDead'].includes(x.key)))){toast('主板或芯片彻底损坏：必须完成下方对应机型的手动维修教程，不能一键修复。');$('labDamageStatus').textContent='硬件级故障锁定：设备无法开机。请进入「手动硬件维修教程」逐步完成维修。';return;}if(p){removeDamageVisual(p);damageById.delete(p.d.id);state.damage=null;state.damaged=false;state.batteryOut=false;state.charging=false;p.model?.root?.traverse(o=>{if(o.name==='phone-impact-damage'&&o.parent)o.parent.remove(o);});p.os.go('on');}
    saveBattery();stage.classList.remove('lab-damaged');$('labDamageStatus').classList.remove('damaged');
    $('labDamageStatus').textContent='全面维修完成：屏幕、后盖、摄像头、电池与主板故障已清除。';renderDamageReport(null);toast('全面维修完成');updatePower();
  });

  let previousFrame=performance.now();
  function physicsFrame(now) {
    if (state.body && state.physics) {
      if (state.bodyOwner !== phone()) stopDrop(true);
      else {
        const dt=Math.min((now-previousFrame)/1000,1/30);
        const p=state.bodyOwner, b=state.body;
        if(state.fastDrop){
          const f=state.fastDrop,t=Math.min(1,(now-f.start)/f.duration),ease=t*t*(3-2*t);
          b.position.set(0,f.from+(f.to-f.from)*ease,0);
          b.velocity.set(0,(f.to-f.from)/(f.duration/1000),0);
          b.quaternion.setFromEuler(.12*Math.sin(t*8),.18*Math.sin(t*5),.28*Math.sin(t*11));
          state.maxImpact=Math.max(state.maxImpact,Math.abs(b.velocity.y));
          if(t>=1){b.position.set(0,f.to,0);b.velocity.set(0,0,0);b.angularVelocity.set(0,0,0);state.fastDrop=null;b.sleep();}
        }else state.physics.step(1/60,dt,3);
        p.model.group.position.set(b.position.x,b.position.y,b.position.z);
        p.model.group.quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
        state.maxImpact=Math.max(state.maxImpact,Math.abs(b.velocity.y));
        if (b.sleepState===CANNON.Body.SLEEPING) {
          // Keep the museum's idle animation paused while the device rests on the floor.
          window.__labPhysicsActive=true; state.body=null;
          state.damage=generateDamage(p,state.height,state.maxImpact);
          state.damaged=state.damage.items.length>0;
          if(state.damage.criticalFailure)p.os.go('off');
          damageById.set(p.d.id,state.damage);saveBattery();applyDamageVisual(p,state.damage);
          window.dispatchEvent(new CustomEvent('museum:hardware-damage',{detail:{deviceId:p.d.id,critical:state.damage.criticalFailure,items:state.damage.items}}));
          stage.classList.remove('lab-damaged');
          $('labDamageStatus').classList.toggle('damaged',state.damaged);
          $('labDamageStatus').textContent=state.damaged?'碰撞检测完成：手机本体出现损伤。查看损伤报告并进行维修。':'碰撞检测完成：本次没有触发可见损伤。';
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
    else if (p && p.os.isOn() && !(state.damage?.items||[]).some(x=>x.key==='batteryDead'||x.key==='batteryBurnt')) state.battery=Math.max(0,state.battery-dt*.035);
    if (state.battery<=0 && p && p.os.isOn() && !(state.damage?.items||[]).some(x=>x.key==='batteryDead'||x.key==='batteryBurnt')) {p.os.go('off');toast('电量耗尽，设备已关机');}
    saveBattery(); updatePower(); requestAnimationFrame(tick);
  }
  let lastPhone=null;
  function watchPhone() {
    const p=phone();
    if (p!==lastPhone) {
      if (lastPhone) { restore(lastPhone); batteryById.set(lastPhone.d.id,state.battery); }
      stopDrop(true); state.charging=false; removeCable();removeWireless();state.owner=p;
      state.battery=batteryById.has(p.d.id)?batteryById.get(p.d.id):100;
      state.damage=damageById.get(p.d.id)||null;state.damaged=!!(state.damage&&state.damage.items&&state.damage.items.length); applyDamageVisual(p,state.damage); stage.classList.toggle('lab-damaged',false);
      $('labDamageStatus').classList.toggle('damaged',state.damaged); $('labDamageStatus').textContent=state.damaged?'该展品仍有上次摔落损伤，请执行维修。':'机身完好。可选择高度进行碰撞测试。';
      lastPhone=p; $('labPhoneName').textContent=p.d.name; updatePower();
    }
    requestAnimationFrame(watchPhone);
  }
  window.__labTouchDisabled = (model,screenMesh,pt) => {
    const items=state.damage?.items||[];
    if(items.some(x=>['touchHeavy','touchFailHeavy','innerDead','board'].includes(x.key)))return true;
    if(items.some(x=>['touchMedium','touchFailMedium'].includes(x.key))&&pt&&Math.abs(pt.x-model.os.W*.5)<model.os.W*.28&&pt.y<model.os.H*.58)return true;
    if(items.some(x=>x.key==='touchFailLight')&&pt&&pt.x<model.os.W*.22&&pt.y<model.os.H*.28)return true;
    if(items.some(x=>x.key==='touchLight')&&pt&&pt.x>model.os.W*.68&&pt.y<model.os.H*.42)return true;
    if(items.some(x=>x.key==='batteryBurnt')&&pt){
      const u=pt.x/model.os.W,v=pt.y/model.os.H;
      if(u>.01&&u<.43&&v>.31&&v<.69)return true;
    }
    return false;
  };
  const criticalKeys=['boardDead','socDead','powerIcDead','nandDead','basebandDead'];
  window.__lab = {
    get battery(){return state.battery;},
    get charging(){return state.charging;},
    get damaged(){return state.damaged;},
    get damage(){return state.damage;},
    get criticalFailure(){return !!(state.damage?.criticalFailure||(state.damage?.items||[]).some(x=>criticalKeys.includes(x.key)));},
    restore:()=>restore(phone()),
    repairCritical(){
      const p=phone();if(!p||!state.damage)return false;
      state.damage.items=state.damage.items.filter(x=>!criticalKeys.includes(x.key));
      state.damage.criticalFailure=false;state.damaged=state.damage.items.length>0;
      if(state.damaged){damageById.set(p.d.id,state.damage);applyDamageVisual(p,state.damage);}
      else{damageById.delete(p.d.id);removeDamageVisual(p);state.damage=null;}
      saveBattery();return true;
    },
    simulateCriticalFailure(key='boardDead'){
      const p=phone();if(!p)return false;
      const labels={boardDead:'主板彻底损坏（设备无法开机）',socDead:'主处理器 / SoC 芯片彻底损坏（设备无法开机）',powerIcDead:'电源管理芯片 PMIC 彻底损坏（设备无法开机）',nandDead:'NAND 存储芯片损坏（设备无法完成启动）',basebandDead:'基带芯片与主板电路损坏（设备无法正常启动）'};
      if(!labels[key])return false;
      state.damage={height:state.height,impact:0,criticalFailure:true,items:[{key,name:labels[key],level:'彻底损坏'}]};
      state.damaged=true;damageById.set(p.d.id,state.damage);saveBattery();p.os.go('off');applyDamageVisual(p,state.damage);
      window.dispatchEvent(new CustomEvent('museum:hardware-damage',{detail:{deviceId:p.d.id,critical:true,items:state.damage.items}}));return true;
    },
    repairDiagnosedItems(keys=[]){
      const p=phone();if(!p||!state.damage||!Array.isArray(keys))return false;
      const selected=new Set(keys);
      state.damage.items=state.damage.items.filter(x=>!selected.has(x.key));
      state.damage.criticalFailure=state.damage.items.some(x=>criticalKeys.includes(x.key));
      state.damaged=state.damage.items.length>0;
      if(state.damaged){damageById.set(p.d.id,state.damage);applyDamageVisual(p,state.damage);}
      else{damageById.delete(p.d.id);removeDamageVisual(p);state.damage=null;state.batteryOut=false;state.charging=false;}
      if(!state.damage?.criticalFailure)p.os.go('on');
      saveBattery();return true;
    }
  };
  window.__labPhysicsActive=false;
  lastPhone=phone(); state.owner=lastPhone; state.battery=batteryById.get(lastPhone.d.id)??100;
  $('labPhoneName').textContent=lastPhone.d.name; updatePower();
  requestAnimationFrame(tick); requestAnimationFrame(physicsFrame); requestAnimationFrame(watchPhone);
})();
