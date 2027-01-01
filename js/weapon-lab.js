(() => {
  const $=id=>document.getElementById(id),T=window.THREE;
  if(!T)return;
  const ui={gun:$('tearGunToggle'),type:$('tearGunType'),zoom:$('tearGunZoom'),fire:$('tearGunFire'),gunReset:$('tearGunReset'),gunHud:$('tearGunHud'),blade:$('tearBladeToggle'),cut:$('tearBladeCut'),bladeRepair:$('tearBladeRepair'),bladeHud:$('tearBladeHud')};
  if(!ui.gun||!ui.blade)return;
  const state={owner:null,gun:null,target:null,gunKind:null,zoom:false,damage:0,damageGroup:null,props:[],blade:false,move:{x:0,y:0},originalCamera:null,tableSaved:null,table:null,aimPoint:null,animating:false};
  const mat=(color,metalness=.25,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const addBox=(g,w,h,d,x,y,z,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
  function dispose(o){if(!o)return;o.traverse?.(x=>{x.geometry?.dispose?.();if(x.material){(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m?.dispose?.());}});o.parent?.remove(o);}
  function clear(){
    if(state.tableSaved)setTableMode(false);
    if(window.__teardown?.showKnife)window.__teardown.showKnife(false);
    if(state.owner&&state.gun)dispose(state.gun);
    state.props.forEach(dispose);state.props=[];state.gun=null;state.target=null;state.owner=null;state.gunKind=null;state.zoom=false;state.damage=0;state.blade=false;state.animating=false;
    if(state.damageGroup)dispose(state.damageGroup);state.damageGroup=null;
    restoreCamera();
    ui.gun.textContent='取出枪械';ui.zoom.textContent='8× 瞄准镜：关闭';ui.zoom.disabled=true;ui.fire.disabled=true;ui.gunReset.disabled=true;
    ui.blade.textContent='取出刀具';ui.cut.disabled=true;document.querySelectorAll('[data-blade-move]').forEach(b=>b.disabled=true);
  }
  function owner(){const e=window.museum?.current;if(e!==state.owner){clear();state.owner=e;}return e;}
  function setTableMode(on){
    const e=state.owner,root=e?.model?.root,c=window.__cam,controls=window.__controls;if(!root||!c)return;
    if(on&&!state.tableSaved){
      state.tableSaved={rotation:root.rotation.clone(),position:root.position.clone(),camera:c.position.clone(),quaternion:c.quaternion.clone(),target:controls?.target?.clone?.()||new T.Vector3(),controlsEnabled:controls?.enabled!==false};
      const [H,W,D]=e.d.dims;root.rotation.x=state.tableSaved.rotation.x-Math.PI/2;
      const top=new T.Mesh(new T.PlaneGeometry(W*1.65,H*1.45),new T.MeshStandardMaterial({color:'#30343b',roughness:.86,metalness:.12,side:T.DoubleSide}));
      top.name='Virtual cutting workbench';top.position.set(0,0,-D*.5-5);root.add(top);state.table=top;
      root.updateMatrixWorld(true);const target=root.localToWorld(new T.Vector3(0,0,0));
      c.position.copy(target).add(new T.Vector3(0,3.6,.35));c.lookAt(target);if(controls){controls.target.copy(target);controls.enabled=false;controls.update();}
      window.__teardownActive=true;
    }else if(!on&&state.tableSaved){
      if(state.table){state.table.parent?.remove(state.table);state.table.geometry.dispose();state.table.material.dispose();state.table=null;}
      root.rotation.copy(state.tableSaved.rotation);root.position.copy(state.tableSaved.position);
      c.position.copy(state.tableSaved.camera);c.quaternion.copy(state.tableSaved.quaternion);
      if(controls){controls.target.copy(state.tableSaved.target);controls.enabled=state.tableSaved.controlsEnabled;controls.update();}
      c.updateProjectionMatrix();state.tableSaved=null;window.__teardownActive=false;
    }
  }
  function addProp(root,g){root.add(g);state.props.push(g);return g;}
  function buildGun(kind){
    const e=owner();if(!e?.model?.root)return;
    if(state.gun)dispose(state.gun);
    const W=e.d.dims[1],H=e.d.dims[0],D=e.d.dims[2],g=new T.Group();g.name='Non-functional arcade firearm prop';
    const dark=mat('#20252c',.62,.32),metal=mat('#59616b',.88,.24),wood=mat('#765035',.15,.55),rubber=mat('#11151a',.08,.82);
    let length=kind==='pistol'?42:kind==='smg'?75:kind==='rifle'?110:104;
    addBox(g,kind==='pistol'?12:15,kind==='pistol'?9:10,length,0,0,-length*.25,dark);
    const barrel=new T.Mesh(new T.CylinderGeometry(kind==='pistol'?1.8:2.3,kind==='pistol'?2.1:2.6,length*.48,12),metal);barrel.rotation.x=Math.PI/2;barrel.position.set(0,1,-length*.67);g.add(barrel);
    if(kind!=='pistol'){
      addBox(g,11,8,length*.26,0,-1,length*.12,wood);
      addBox(g,7,18,12,0,-13,-length*.18,dark).rotation.x=-.12;
      addBox(g,4,8,14,0,7,-length*.3,metal);
      if(kind==='ak'){addBox(g,12,9,28,0,-1,length*.39,wood);addBox(g,7,21,15,0,-16,-length*.12,dark).rotation.x=-.28;}
      if(kind==='smg')addBox(g,5,8,22,0,-12,-length*.02,rubber);
    }else{
      addBox(g,11,14,18,0,-9,4,rubber);addBox(g,3,4,10,0,6,-12,metal);
    }
    const sight=new T.Group();sight.name='decorative optic';addBox(sight,7,4,10,0,9,-length*.25,dark);g.add(sight);
    g.position.set(W*.78,-H*.3,D*.5+Math.max(65,W*1.1));g.rotation.x=-.05;
    state.gun=addProp(e.model.root,g);state.gunKind=kind;state.aimPoint=null;
    ui.gunHud.textContent='已取出 '+({ak:'AK-47 风格步枪道具',rifle:'步枪道具',pistol:'手枪道具',smg:'机关枪道具'}[kind])+'。设备已固定在虚拟靶位；可启用 8× 画面放大。';
  }
  function addTarget(){
    const e=owner();if(!e?.model?.root)return;
    const W=e.d.dims[1],H=e.d.dims[0],D=e.d.dims[2],g=new T.Group();g.name='Virtual phone target mount';
    const board=mat('#292e37',.35,.72),red=mat('#a63d45',.15,.7);
    addBox(g,W*1.32,H*1.18,2,0,0,-D*.5-13,board);
    [Math.min(W,H)*.18,Math.min(W,H)*.31,Math.min(W,H)*.44].forEach(r=>{const ring=new T.Mesh(new T.TorusGeometry(r,Math.max(1,W*.008),8,64),red);ring.position.z=-D*.5-11;g.add(ring);});
    state.props.push(g);e.model.root.add(g);state.target=g;
  }
  function restoreCamera(){
    const c=window.__cam;if(!c||!state.originalCamera)return;
    c.position.copy(state.originalCamera.position);c.quaternion.copy(state.originalCamera.quaternion);c.fov=state.originalCamera.fov;c.updateProjectionMatrix();state.originalCamera=null;
  }
  function setZoom(on){
    const c=window.__cam;if(!c)return;
    if(on&&!state.originalCamera)state.originalCamera={position:c.position.clone(),quaternion:c.quaternion.clone(),fov:c.fov};
    state.zoom=on;
    if(on){c.fov=Math.max(5,(state.originalCamera?.fov||c.fov)/8);c.updateProjectionMatrix();}
    else restoreCamera();
    ui.zoom.textContent='8× 瞄准镜：'+(on?'开启':'关闭');
    document.body.classList.toggle('tear-scope-active',on);
  }
  function hitPoint(e){const d=e.d.dims;return state.aimPoint?state.aimPoint.clone():new T.Vector3(0,0,d[2]*.5+1);}
  const stageCanvas=document.querySelector('#stage canvas');
  stageCanvas?.addEventListener('pointerup',ev=>{if(!state.gun||!window.__cam||!state.owner)return;const r=stageCanvas.getBoundingClientRect(),ndc=new T.Vector2(((ev.clientX-r.left)/r.width)*2-1,-((ev.clientY-r.top)/r.height)*2+1),ray=new T.Raycaster();ray.setFromCamera(ndc,window.__cam);state.owner.model.root.updateMatrixWorld(true);const hits=ray.intersectObject(state.owner.model.root,true).filter(h=>{let o=h.object;while(o&&o!==state.owner.model.root){if(o.name==='Virtual phone target mount'||o.userData?.tool==='knife'||o.name==='Non-functional arcade firearm prop')return false;o=o.parent;}return h.object.isMesh;});if(hits.length){state.aimPoint=state.owner.model.root.worldToLocal(hits[0].point.clone());ui.gunHud.textContent='已锁定瞄准点。点击发射即可在该位置产生虚拟命中效果。';}else{const d=state.owner.d.dims;state.aimPoint=new T.Vector3(ndc.x*d[1]*.42,ndc.y*d[0]*.42,d[2]*.5+1);ui.gunHud.textContent='瞄准点已移动。';}},true);
  function crackAt(e,point){
    if(!state.damageGroup){state.damageGroup=new T.Group();state.damageGroup.name='Virtual ballistic damage';e.model.root.add(state.damageGroup);}
    const W=e.d.dims[1],H=e.d.dims[0],D=e.d.dims[2],z=D*.5+2;
    const center=new T.Vector3(point.x,point.y,z),color=mat('#dce7f0',.12,.22);
    for(let branch=0;branch<7;branch++){
      const angle=branch*Math.PI*2/7+(Math.random()-.5)*.3,len=Math.min(W,H)*(.16+Math.random()*.24);
      const pts=[center.clone(),center.clone().add(new T.Vector3(Math.cos(angle)*len*.45,Math.sin(angle)*len*.45,0)),center.clone().add(new T.Vector3(Math.cos(angle)*len,Math.sin(angle)*len,0))];
      const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),color);state.damageGroup.add(line);
    }
    const shard=new T.Mesh(new T.BoxGeometry(W*.04,H*.025,Math.max(1,D*.08)),mat('#59616c',.6,.35));
    shard.position.set(point.x+(Math.random()-.5)*W*.5,point.y+(Math.random()-.5)*H*.4,D*.5+5);shard.rotation.set(Math.random(),Math.random(),Math.random());state.damageGroup.add(shard);
    const darken=new T.Mesh(new T.PlaneGeometry(W*.88,H*.88),new T.MeshBasicMaterial({color:'#080b12',transparent:true,opacity:Math.min(.72,state.damage*.11),depthWrite:false}));
    darken.position.set(0,0,D*.5+1.5);state.damageGroup.add(darken);
    for(let i=0;i<5;i++){
      const puff=new T.Mesh(new T.SphereGeometry(W*(.025+Math.random()*.02),8,8),new T.MeshBasicMaterial({color:'#77808a',transparent:true,opacity:.34,depthWrite:false}));
      puff.position.copy(center).add(new T.Vector3((Math.random()-.5)*W*.12,(Math.random()-.5)*H*.1,8+i*2));state.damageGroup.add(puff);
      const born=performance.now(),rise=1050;
      const animateSmoke=now=>{if(!puff.parent)return;const t=Math.min(1,(now-born)/rise);puff.position.y+=.025;puff.scale.multiplyScalar(1.004);puff.material.opacity=.34*(1-t);if(t<1)requestAnimationFrame(animateSmoke);else{puff.parent.remove(puff);puff.geometry.dispose();puff.material.dispose();}};
      requestAnimationFrame(animateSmoke);
    }
    for(let i=0;i<8;i++){const spark=new T.Mesh(new T.SphereGeometry(Math.max(.5,W*.009),6,6),mat(i%2?'#ffb45d':'#d7e6ff',.25,.35));spark.position.copy(center).add(new T.Vector3((Math.random()-.5)*W*.25,(Math.random()-.5)*H*.2,Math.random()*12));state.damageGroup.add(spark);}
  }
  function tracer(e,point){
    const c=window.__cam;if(!c||!state.gun)return;
    e.model.root.updateMatrixWorld(true);c.updateMatrixWorld(true);
    const muzzle=state.gun.localToWorld(new T.Vector3(0,0,-35)),impact=e.model.root.localToWorld(point.clone());
    const line=new T.Line(new T.BufferGeometry().setFromPoints([muzzle,impact]),new T.LineBasicMaterial({color:'#ffcf72',transparent:true,opacity:.95}));
    e.model.root.add(line);state.props.push(line);
    if(state.zoom&&!state.originalCamera)state.originalCamera={position:c.position.clone(),quaternion:c.quaternion.clone(),fov:c.fov};
    const saved={position:c.position.clone(),quaternion:c.quaternion.clone(),fov:c.fov};
    state.animating=true;const start=performance.now(),duration=620;
    const animate=now=>{
      const t=Math.min(1,(now-start)/duration),ease=t*t*(3-2*t);
      const p=muzzle.clone().lerp(impact,ease);c.position.copy(p.clone().add(new T.Vector3(0,0,22)));c.lookAt(impact);c.updateProjectionMatrix();
      if(t<1)requestAnimationFrame(animate);else{c.position.copy(saved.position);c.quaternion.copy(saved.quaternion);c.fov=saved.fov;c.updateProjectionMatrix();state.animating=false;}
    };requestAnimationFrame(animate);
    setTimeout(()=>{if(line.parent)line.parent.remove(line);line.geometry.dispose();line.material.dispose();},1200);
  }
  function fire(){
    const e=owner();if(!e||!state.gun||state.animating)return;
    const point=hitPoint(e);state.damage++;tracer(e,point);crackAt(e,point);
    ui.gunReset.disabled=false;
    const effects=['命中：屏幕出现放射裂纹，玻璃碎片飞散。','命中：显示层受损，画面变暗并出现闪烁火花。','命中：外壳出现凹痕，碎片和烟雾特效已生成。','命中：设备严重损坏，屏幕几乎无法显示。'];
    ui.gunHud.textContent=effects[Math.min(3,state.damage-1)]+' 累计虚拟命中 '+state.damage+' 次。';
  }
  function repairGun(){
    if(state.damageGroup)dispose(state.damageGroup);state.damageGroup=null;state.damage=0;
    ui.gunReset.disabled=true;ui.gunHud.textContent='虚拟设备已修复，裂纹、碎片和损坏覆盖层已清除。';
  }
  function toggleGun(){
    if(state.blade)toggleBlade();
    const e=owner();if(!e?.model?.root)return;
    if(state.gun){dispose(state.gun);state.gun=null;if(state.target){dispose(state.target);state.target=null;}state.props=state.props.filter(x=>x.parent);setZoom(false);ui.gun.textContent='取出枪械';ui.zoom.disabled=true;ui.fire.disabled=true;ui.gunHud.textContent='枪械已收起。';return;}
    if(!state.target)addTarget();buildGun(ui.type.value);ui.gun.textContent='收起枪械';ui.zoom.disabled=false;ui.fire.disabled=false;
  }
  function toggleBlade(){
    if(state.gun)toggleGun();
    const e=owner();if(!e)return;
    state.blade=!state.blade;
    if(state.blade){setTableMode(true);window.__teardown?.showKnife?.(true);ui.blade.textContent='收起刀具';ui.cut.disabled=false;document.querySelectorAll('[data-blade-move]').forEach(b=>b.disabled=false);ui.bladeHud.textContent='刀具已取出，虚拟手机固定在切割台。使用方向键移动刀具位置，再点击切割。';}
    else{window.__teardown?.showKnife?.(false);setTableMode(false);ui.blade.textContent='取出刀具';ui.cut.disabled=true;document.querySelectorAll('[data-blade-move]').forEach(b=>b.disabled=true);ui.bladeHud.textContent='刀具已收起。';}
  }
  function moveBlade(dir){
    const d={up:[0,1],down:[0,-1],left:[-1,0],right:[1,0]}[dir];if(!d)return;
    state.move.x=Math.max(-.48,Math.min(.48,state.move.x+d[0]*.08));state.move.y=Math.max(-.48,Math.min(.48,state.move.y+d[1]*.08));
    window.__teardown?.moveKnife?.(d[0],-d[1]);
    ui.bladeHud.textContent='刀具位置：横向 '+Math.round((state.move.x+.5)*100)+'% · 纵向 '+Math.round((state.move.y+.5)*100)+'%。';
  }
  function cut(){
    const e=owner();if(!e||!state.blade||!window.__cam||!window.__teardown?.cutAt)return;
    window.__teardown.slashKnife?.();
    setTimeout(()=>{
      e.model.root.updateMatrixWorld(true);window.__cam.updateMatrixWorld(true);
      const ray=new T.Raycaster(),ndc=new T.Vector2(state.move.x,state.move.y);ray.setFromCamera(ndc,window.__cam);
      const hits=ray.intersectObject(e.model.root,true).filter(h=>{let o=h.object;while(o&&o!==e.model.root){if(o.userData?.tool==='knife')return false;o=o.parent;}return h.object.isMesh&&h.object.geometry?.attributes?.position;});
      if(!hits.length){ui.bladeHud.textContent='刀具挥下了，但没有命中可切割网格。移动刀具后再试。';return;}
      window.__teardown.cutAt(hits[0]);ui.bladeHud.textContent='切割动作完成。网格已尝试分割为独立碎片；可继续切割或修复。';
    },210);
  }
  ui.gun.addEventListener('click',toggleGun);ui.type.addEventListener('change',()=>{if(state.gun)buildGun(ui.type.value);});
  ui.zoom.addEventListener('click',()=>setZoom(!state.zoom));ui.fire.addEventListener('click',fire);ui.gunReset.addEventListener('click',repairGun);
  ui.blade.addEventListener('click',toggleBlade);ui.cut.addEventListener('click',cut);
  ui.bladeRepair.addEventListener('click',()=>{document.getElementById('tearKnifeReset')?.click();ui.bladeHud.textContent='已请求修复切割碎片。';});
  document.querySelectorAll('[data-blade-move]').forEach(b=>b.addEventListener('click',()=>moveBlade(b.dataset.bladeMove)));
  document.querySelector('[data-lab-tab="repair"]')?.addEventListener('click',()=>{owner();});
  window.addEventListener('beforeunload',clear);
  let last=null;function watch(){const e=window.museum?.current;if(e!==last){clear();last=e;state.owner=e;}requestAnimationFrame(watch);}requestAnimationFrame(watch);
  window.__weaponLab={repair:repairGun,fire,cut};
})();