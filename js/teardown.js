(() => {
  const $=id=>document.getElementById(id), panel=$('labPanel');
  if(!panel||!window.museum||!window.THREE)return;
  const T=window.THREE;
  const steps=[
    {title:'拆卸底部固定螺丝',detail:'先卸下充电接口两侧的底部固定螺丝，显示屏组件仍保持闭合。'},
    {title:'加热并抬起显示屏',detail:'沿屏幕边缘松开防水胶，再从侧边抬起显示屏。柔性排线仍连接，系统画面继续显示。'},
    {title:'断开显示屏排线',detail:'先断开电池供电保护，再拆开显示屏连接器。排线断开后屏幕熄灭。'},
    {title:'取下显示屏总成',detail:'显示屏总成已与机身分离；内部中框、螺丝位和主板组件完全暴露。'},
    {title:'拆卸连接器屏蔽板',detail:'卸下屏蔽板固定螺丝并取下金属屏蔽盖，露出电池与主板连接器。'},
    {title:'断开电池连接器',detail:'使用绝缘撬棒断开电池排线，切断主板供电。'},
    {title:'取出电池',detail:'拉伸电池胶条并取出电池包；电池仓与拉胶槽显露。'},
    {title:'拆卸主板与摄像头',detail:'断开摄像头、天线和主板排线，抬起主板组件并露出逻辑板芯片。'},
    {title:'拆卸底部模组',detail:'取出扬声器、Taptic Engine 与充电接口排线。拆机完成，可按反方向逐步装回。'}
  ];
  let current=null,step=0,scene=null,screenMeshes=[],screenBase=[],original=[],parts={},screws=[],flexes=[],removedBottom=new Set(),removedShield=new Set();
  const mat=(color,metalness=.2,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const makeBox=(parent,name,w,h,d,x,y,z,material,bevel=.3)=>{
    const g=new T.BoxGeometry(w,h,d);const mesh=new T.Mesh(g,material);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const makeScrew=(parent,x,y,z,r=1.15)=>{
    const g=new T.Group();g.position.set(x,y,z);const body=new T.Mesh(new T.CylinderGeometry(r,r,.8,24),mat('#9da3aa',.85,.25));body.rotation.x=Math.PI/2;g.add(body);
    const slot=new T.Mesh(new T.BoxGeometry(r*1.15,.18,.12),mat('#30343a',.6,.35));slot.position.z=.47;g.add(slot);parent.add(g);return g;
  };
  const curveTube=(parent,points,r,material)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,32,r,8,false),material);parent.add(mesh);return mesh;
  };
  function clear(){
    if(!current)return;
    if(scene){current.model.root.remove(scene);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});scene=null;}
    for(const o of original)o.mesh.visible=o.visible;
    screenMeshes.forEach((m,i)=>{m.visible=screenBase[i].visible;m.position.copy(screenBase[i].position);m.rotation.copy(screenBase[i].rotation)});
    current.model.teardownDisconnected=false;
    if(current.model.osState&&current.os.state!==current.model.osState)current.os.go(current.model.osState);
    current=null;original=[];screenMeshes=[];screenBase=[];parts={};screws=[];flexes=[];removedBottom=new Set();removedShield=new Set();step=0;
  }
  function build(e){
    clear();current=e;const model=e.model,d=e.d,[H,W,D]=d.dims;
    model.root.updateMatrixWorld(true);
    model.teardownDisconnected=false;
    model.osState=model.os.state;
    original=[];
    model.root.traverse(o=>{if(o.isMesh){original.push({mesh:o,visible:o.visible});}});
    screenMeshes=original.map(x=>x.mesh).filter(m=>m.userData.part==='screen'&&m.visible);
    screenBase=screenMeshes.map(m=>({visible:m.visible,position:m.position.clone(),rotation:m.rotation.clone()}));
    // Hide the monolithic exterior while retaining the active display surface.
    // Keep the complete factory exterior visible until the first teardown action.
    scene=new T.Group();scene.name='serviceable-internals';model.root.add(scene);
    const chassis=mat('#343a42',.82,.38),steel=mat('#aeb5bd',.88,.26),dark=mat('#171b20',.35,.42),pcb=mat('#1c5547',.38,.52),gold=mat('#c5a15d',.75,.28),battery=mat('#252a31',.28,.42),shield=mat('#9ba3ac',.9,.3),flex=mat('#c38b42',.25,.48);
    const frame=makeBox(scene,'Internal mid-frame',W-2.6,H-2.6,1.4,0,0,0,chassis);
    frame.userData.component='frame';
    // Rails, screw bosses and antenna grounds
    [-1,1].forEach(s=>{makeBox(scene,'Side rail',1.1,H-5,2.2,s*(W/2-2.0),0,.9,steel);[-H*.42,-H*.2,H*.18,H*.42].forEach(y=>makeBox(scene,'Ground contact',1.3,3.2,.5,s*(W/2-3),y,2.0,gold));});
    for(let i=0;i<8;i++){const y=-H*.43+i*(H*.86/7);makeScrew(scene,-W/2+4,y,2.4,.85);makeScrew(scene,W/2-4,y,2.4,.85);}
    // Battery is central and scaled to the available chassis.
    parts.battery=makeBox(scene,'Lithium-ion battery',W*.67,H*.48,2.1,-W*.035,-H*.025,1.35,battery);
    parts.battery.userData.component='battery';
    makeBox(parts.battery,'Battery foil label',W*.48,H*.27,.08,0,0,1.1,mat('#5c626b',.15,.72));
    for(let i=0;i<3;i++)makeBox(parts.battery,'Battery cell seam',W*.58,.18,.1,0,-H*.12+i*H*.12,1.18,mat('#a0a5ab',.25,.55));
    // Main logic board and major shield cans
    parts.board=new T.Group();parts.board.position.set(W*.19,H*.13,2.65);scene.add(parts.board);
    makeBox(parts.board,'Logic board',W*.39,H*.49,1.1,0,0,0,pcb);
    makeBox(parts.board,'SoC package',W*.22,H*.19,.8,0,H*.07,.85,dark);
    makeBox(parts.board,'Memory package',W*.16,H*.11,.65,-W*.08,-H*.11,.82,steel);
    makeBox(parts.board,'RF shield',W*.3,H*.13,.5,W*.025,-H*.17,.85,shield);
    makeBox(parts.board,'Baseband shield',W*.18,H*.1,.5,-W*.08,H*.2,.85,shield);
    for(let i=0;i<10;i++)makeBox(parts.board,'Board connector',1.5,2.3,.45,-W*.17+i*W*.035,-H*.22,1.0,gold);
    // Camera blocks at top edge
    parts.camera=new T.Group();parts.camera.position.set(-W*.24,H*.37,2.5);scene.add(parts.camera);
    for(let i=0;i<(d.rear?.lenses?.length||1);i++){const x=(i%2)*6;const lens=new T.Mesh(new T.CylinderGeometry(3.2,3.2,2,32),mat('#11161d',.55,.22));lens.rotation.x=Math.PI/2;lens.position.set(x,0,0);parts.camera.add(lens);const glass=new T.Mesh(new T.CircleGeometry(2.4,32),mat('#273c55',.65,.12));glass.position.set(x,0,1.1);parts.camera.add(glass);}
    // Bottom acoustic / haptic / charging flex assemblies
    parts.speaker=makeBox(scene,'Loudspeaker module',W*.32,9,3,-W*.29,-H*.43,2.5,dark);parts.speaker.userData.baseZ=2.5;
    parts.taptic=makeBox(scene,'Taptic Engine',W*.22,12,4,W*.25,-H*.34,2.8,mat('#555b63',.8,.3));parts.taptic.userData.baseZ=2.8;
    parts.port=makeBox(scene,'Charging port flex',W*.42,4,1.1,0,-H*.48,3.2,flex);parts.port.userData.baseZ=3.2;
    makeBox(parts.port,'Connector tongue',d.port==='usbc'?9:7,2,.5,0,-1,1,gold);
    // Antenna and flex ribbons
    flexes.push(curveTube(scene,[[-W*.1,H*.36,3.5],[-W*.02,H*.24,3.8],[W*.18,H*.18,3.8]],.55,flex));
    flexes.push(curveTube(scene,[[W*.34,H*.22,3.5],[W*.28,H*.05,3.8],[W*.12,-H*.05,3.8]],.5,flex));
    // Screen FPC: remains attached and visible while the screen is lifted.
    parts.screenFlex=curveTube(scene,[[W*.25,H*.36,4],[W*.42,H*.3,6],[W*.38,H*.12,5],[W*.22,H*.1,3.8]],.72,flex);
    parts.screenFlex.name='Display flex cable';
    // Battery connector and adhesive pull tabs
    parts.batteryFlex=curveTube(scene,[[0,-H*.23,3.4],[W*.18,-H*.18,3.7],[W*.25,-H*.12,3.7]],.58,gold);
    for(let i=0;i<2;i++){const tab=makeBox(parts.battery,'Stretch-release adhesive tab',2,H*.22,.25,-W*.25+i*W*.5,-H*.34,1.3,mat('#e0c9a0',.05,.7));tab.rotation.z=(i?1:-1)*.16;}
    // Shield plate is an actual removable mesh with visible fasteners.
    parts.shield=makeBox(scene,'Connector shield plate',W*.34,H*.2,.8,W*.19,H*.1,4.2,shield);
    parts.shieldScrews=[];for(let i=0;i<4;i++)parts.shieldScrews.push(makeScrew(scene,W*.19+(i%2?1:-1)*W*.14,H*.1+(i<2?1:-1)*H*.08,4.8,.72));
    // Display carrier and glass frame. Move the original live screen as a hinged component.
    parts.displayFrame=makeBox(scene,'Display carrier',W-3,H-3,.65,0,0,5.2,mat('#161a20',.72,.25));
    parts.displayFrame.visible=false;
    // Extra screw points around screen perimeter
    screws.push(makeScrew(scene,-W*.22,-H*.48,5.7,.82),makeScrew(scene,W*.22,-H*.48,5.7,.82));
    for(let i=0;i<5;i++){const y=-H*.34+i*H*.17;makeScrew(scene,-W*.46,y,5.7,.72);makeScrew(scene,W*.46,y,5.7,.72);}
    scene.visible=false;
  }
  function setScreenLift(lift){
    screenMeshes.forEach((m,i)=>{m.position.copy(screenBase[i].position);m.rotation.copy(screenBase[i].rotation);if(lift)m.position.z+=13;});
    if(parts.displayFrame)parts.displayFrame.visible=lift;
  }
  function apply(){
    if(!current)return;
    const p=current.model;
    scene.visible=step>0;
    original.forEach(x=>{x.mesh.visible=step===0?x.visible:screenMeshes.includes(x.mesh)?x.visible:false;});
    const show=(o,on)=>{if(o)o.visible=!!on};
    screws.forEach((s,i)=>show(s,step===1&&!removedBottom.has(i)));
    if(parts.shieldScrews)parts.shieldScrews.forEach((s,i)=>show(s,step===5&&!removedShield.has(i)));
    setScreenLift(step>=2&&step<=3);
    screenMeshes.forEach(m=>m.visible=step<4);
    show(parts.screenFlex,step>=2&&step<3);
    show(parts.shield,step<6);
    show(parts.batteryFlex,step<6);
    show(parts.battery,true);parts.battery.position.z=step>=7?13:1.35;
    show(parts.board,true);parts.board.position.z=step>=8?14:2.65;
    show(parts.camera,true);parts.camera.position.z=step>=8?14:2.5;
    show(parts.speaker,true);show(parts.taptic,true);show(parts.port,true);
    [parts.speaker,parts.taptic,parts.port].forEach(o=>{if(o)o.position.z=step>=9?13:o.userData.baseZ??2.8;});
    show(parts.displayFrame,step>=2&&step<4);
    p.teardownDisconnected=step>=3;
    if(step>=3){p.os.go('off');}
    else if(p.osState&&p.os.state!==p.osState){p.os.go(p.osState);}

    const status=step===0?'设备完整。点击「开始拆机」后，直接点击 3D 机身底部的两颗螺丝逐颗卸下。':step===1?`已拆下 ${removedBottom.size}/2 颗底部螺丝。请在 3D 机身上点击剩余螺丝。`:step===5?`已拆下 ${removedShield.size}/4 颗屏蔽板螺丝。请点击 3D 内部的四颗小螺丝。`:steps[step-1]?.detail||'拆机完成。';
    $('labRepairStatus').textContent=status;
    $('tearStepTitle').textContent=step===0?'准备拆机':steps[step-1].title;
    $('tearStepCount').textContent=step+' / '+steps.length;
    $('tearProgressFill').style.width=(step/steps.length*100)+'%';
    $('tearPrev').disabled=step===0;
    $('tearNext').disabled=step===steps.length||(step===1&&removedBottom.size<2)||(step===5&&removedShield.size<4);
    $('tearNext').textContent=step===0?'开始拆机':step===steps.length?'拆机完成':step===1?'先拆下两颗螺丝':step===5?'拆下屏蔽板螺丝':'下一步';
    $('tearInventory').querySelector('div').textContent=[
      '底部螺丝 · 显示屏 · 显示屏排线 · 屏蔽板 · 电池 · 主板 · 摄像头 · 扬声器 · Taptic Engine · 充电接口排线'
    ][0];
    if(step===steps.length)$('labRepairStatus').textContent='拆机完成：所有主要可维修模组均已分离。点击「上一步」可按步骤回装，或点击「复原 / 重装」恢复外观。';
  }
  function start(){if(!current||current!==window.museum.current)build(window.museum.current);if(step===0)step=1;apply();}
  $('tearNext').addEventListener('click',()=>{if(!current||current!==window.museum.current)build(window.museum.current);if(step<steps.length)step++;apply();});
  $('tearPrev').addEventListener('click',()=>{if(step>0)step--;apply();});
  $('tearReset').addEventListener('click',()=>{clear();$('labRepairStatus').textContent='已完成重装：机身外壳、显示屏与内部组件恢复原位。';$('tearStepTitle').textContent='准备拆机';$('tearStepCount').textContent='0 / 9';$('tearProgressFill').style.width='0%';$('tearPrev').disabled=true;$('tearNext').disabled=false;$('tearNext').textContent='开始拆机';});
  const canvas=document.querySelector('#stage canvas'), ray=new T.Raycaster(), pointer=new T.Vector2();
  if(canvas)canvas.addEventListener('pointerup',ev=>{
    if(!current||current!==window.museum.current||!scene||!scene.visible||!window.__cam)return;
    if(step!==1&&step!==5)return;
    const r=canvas.getBoundingClientRect();pointer.x=((ev.clientX-r.left)/r.width)*2-1;pointer.y=-((ev.clientY-r.top)/r.height)*2+1;
    ray.setFromCamera(pointer,window.__cam);
    const active=step===1?screws:parts.shieldScrews,removed=step===1?removedBottom:removedShield;
    const hits=ray.intersectObjects(active,true);if(!hits.length)return;
    const hit=hits[0].object,idx=active.findIndex(s=>s===hit||s.getObjectById(hit.id));if(idx<0||removed.has(idx))return;
    removed.add(idx);active[idx].visible=false;apply();
  });
  // Build the service assembly only when the repair tab is opened.
  document.querySelector('[data-lab-tab=repair]').addEventListener('click',()=>{if(!current||current!==window.museum.current){clear();build(window.museum.current);apply();}});
  let last=null;function watch(){const e=window.museum.current;if(e!==last){if(current)clear();last=e;}requestAnimationFrame(watch);}requestAnimationFrame(watch);
  window.__teardown={reset:clear};
})();