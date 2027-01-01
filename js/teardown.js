(() => {
  const $=id=>document.getElementById(id), panel=$('labPanel');
  if(!panel||!window.museum||!window.THREE)return;
  const T=window.THREE;
  const phoneSteps=[
    {title:'拆卸底部固定螺丝',detail:'先卸下充电接口两侧的底部固定螺丝，显示屏组件仍保持闭合。'},
    {title:'加热并抬起显示屏',detail:'沿屏幕边缘松开防水胶，再从侧边抬起显示屏。柔性排线仍连接，系统画面继续显示。'},
    {title:'断开显示屏排线',detail:'先断开电池供电保护，再拆开显示屏连接器。排线断开后屏幕熄灭。'},
    {title:'取下显示屏总成',detail:'显示屏总成已与机身分离；内部中框、螺丝位和主板组件完全暴露。'},
    {title:'拆卸连接器屏蔽板',detail:'卸下屏蔽板固定螺丝并取下金属屏蔽盖，露出电池与主板连接器。'},
    {title:'断开电池连接器',detail:'使用绝缘撬棒断开电池排线，切断主板供电。'},
    {title:'取出电池',detail:'拉伸电池胶条并取出电池包；电池仓与拉胶槽显露。'},
    {title:'拆卸主板与摄像头',detail:'断开摄像头、天线和主板排线，抬起主板组件并露出逻辑板芯片。'},
    {title:'拆卸底部模组',detail:'取出扬声器、Taptic Engine 与充电接口排线。'},
    {title:'主板芯片级拆解',detail:'逐颗拆下逻辑板上的处理器、内存、闪存、电源管理、基带、射频与连接芯片；取出的芯片会独立悬浮展示，可旋转观察。'}
  ];
  const windowsSteps=[
    {title:'拆卸联想主机侧板固定螺丝',detail:'先卸下主机侧板的两颗固定螺丝，显示器与机箱外壳保持完整。'},
    {title:'打开主机侧板并检查内部',detail:'移开侧板，露出主板托盘、CPU散热器、内存插槽、显卡、电源与风道。'},
    {title:'断开显示器连接线',detail:'断开显示器与主机之间的视频线和电源线，显示器与主机分离。'},
    {title:'取下显示器面板',detail:'从显示器边框中取出液晶/CRT显示组件，露出显示器控制板和内部支架。'},
    {title:'拆卸电源仓屏蔽盖',detail:'卸下电源仓屏蔽盖的四颗螺丝，露出 ATX 电源与主供电线。'},
    {title:'断开 ATX 主供电线',detail:'断开主板 24-pin 与 CPU EPS 供电线，切断主板供电。'},
    {title:'取出 ATX 电源',detail:'取出电源模块，检查风扇、变压器、电容与供电线束。'},
    {title:'拆卸主板与独立显卡',detail:'卸下主板固定件与 PCIe 显卡，检查 CPU 插槽、内存槽与扩展接口。'},
    {title:'拆卸风扇与存储设备',detail:'依次取下机箱风扇、SSD/HDD 与光驱，观察散热和数据连接方式。'},
    {title:'主板芯片级拆解',detail:'逐颗取下 CPU、内存、芯片组、BIOS、网卡、音频与 NVMe 控制器等独立封装。'}
  ];
  let steps=phoneSteps;

  let current=null,step=0,scene=null,screenMeshes=[],screenBase=[],original=[],parts={},screws=[],flexes=[],removedBottom=new Set(),removedShield=new Set(),removedComponents=new Set(),chassisParts=[],screenDetached=false;
  let lighterGroup=null,lighterFlame=null,lighterOpen=false,lighterLit=false,burnMode=false,burnEffects=[];
  let knifeGroup=null,knifeMode=false,cutMarks=[],cutHistory=[],burnHistory=[],teardownDown=null;
  const mat=(color,metalness=.2,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const makeBox=(parent,name,w,h,d,x,y,z,material,bevel=.3)=>{
    const g=new T.BoxGeometry(w,h,d);const mesh=new T.Mesh(g,material);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const makeScrew=(parent,x,y,z,r=1.15)=>{
    const g=new T.Group();g.position.set(x,y,z);const body=new T.Mesh(new T.CylinderGeometry(r,r,.8,24),mat('#9da3aa',.85,.25));body.rotation.x=Math.PI/2;g.add(body);
    const slot=new T.Mesh(new T.BoxGeometry(r*1.15,.18,.12),mat('#30343a',.6,.35));slot.position.z=.47;g.add(slot);
    // Invisible enlarged hit area makes tiny pentalobe fasteners reliably tappable on touch screens.
    const hitTarget=new T.Mesh(new T.CylinderGeometry(r*3.5,r*3.5,.9,20),new T.MeshBasicMaterial({transparent:true,opacity:0,colorWrite:false,depthWrite:false,side:T.DoubleSide}));
    hitTarget.name='Screw touch target';hitTarget.rotation.x=Math.PI/2;hitTarget.position.z=.47;hitTarget.castShadow=false;hitTarget.receiveShadow=false;g.add(hitTarget);
    parent.add(g);return g;
  };
  const curveTube=(parent,points,r,material)=>{
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const mesh=new T.Mesh(new T.TubeGeometry(curve,32,r,8,false),material);parent.add(mesh);return mesh;
  };
  function restoreScreenParent(){
    if(!screenDetached)return;
    screenMeshes.forEach((m,i)=>{
      const base=screenBase[i];
      if(base.parent)base.parent.attach(m);
      m.position.copy(base.position);m.rotation.copy(base.rotation);m.scale.copy(base.scale);m.visible=base.visible;
    });
    screenDetached=false;
  }
  function clear(){
    if(!current)return;
    if(cutHistory.length)repairKnifeCuts();
    restoreScreenParent();
    if(scene){current.model.root.remove(scene);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()});scene=null;}
    for(const o of original)o.mesh.visible=o.visible;
    screenMeshes.forEach((m,i)=>{m.visible=screenBase[i].visible;m.position.copy(screenBase[i].position);m.rotation.copy(screenBase[i].rotation);m.scale.copy(screenBase[i].scale)});
    current.model.teardownDisconnected=false;
    window.__teardownActive=false;
    if(current.model.osState&&current.os.state!==current.model.osState)current.os.go(current.model.osState);
    current=null;original=[];screenMeshes=[];screenBase=[];parts={};screws=[];flexes=[];removedBottom=new Set();removedShield=new Set();removedComponents=new Set();chassisParts=[];step=0;lighterGroup=null;lighterFlame=null;lighterOpen=false;lighterLit=false;burnMode=false;knifeGroup=null;knifeMode=false;cutHistory=[];cutMarks=[];burnHistory=[];burnEffects=[];
  }
  function buildWindowsInternals(e){
    const d=e.d,year=Number(d.year)||2000,host=e.model.hostForm||'thinkcentre-tower';
    const dims=host==='horizontal-desktop'?[390,132,390]:host==='beige-tower'?[190,390,380]:host==='thinkcentre-tower'?[188,420,405]:host==='thinkcentre-m'?[178,390,365]:[190,260,250];
    const [tw,th,td]=dims,tx=390,ty=host==='horizontal-desktop'?-270:-35,front=td/2+4;
    const metal=mat('#aeb5bd',.82,.28),dark=mat('#171b20',.35,.4),pcb=mat('#185448',.35,.48),gold=mat('#c7a45f',.78,.24),psuMat=mat('#31363d',.45,.38),flex=mat('#c38b42',.24,.48),fanMat=mat('#22272d',.42,.34);
    parts.towerBounds={x0:tx-tw*.62,x1:tx+tw*.62,y0:ty-th*.62,y1:ty+th*.62,z0:-td*.62,z1:td*.62+28,tw,th,td,tx,ty};
    // Side access panel and its two service screws.
    parts.sidePanel=makeBox(scene,'Lenovo tower removable side panel',2,th*.9,td*.88,tx-tw/2-5,ty,0,metal,2);parts.sidePanel.userData.component='sidePanel';parts.sidePanel.userData.base=parts.sidePanel.position.clone();
    screws.push(makeScrew(scene,tx-tw/2-7,ty+th*.28,td*.28,.95),makeScrew(scene,tx-tw/2-7,ty-th*.28,td*.28,.95));
    screws.forEach((s,i)=>s.name='Tower side-panel screw '+(i+1));
    // Motherboard tray and internal frame.
    const tray=makeBox(scene,'Lenovo motherboard tray',tw*.9,th*.88,3,tx,ty,td*.08,metal,2);tray.userData.component='frame';chassisParts.push(tray);
    const rail=makeBox(scene,'PCIe expansion rail',tw*.78,5,5,tx,ty-th*.2,td*.13,metal,1);rail.userData.component='frame';chassisParts.push(rail);
    // ATX motherboard assembly.
    parts.board=new T.Group();parts.board.name='ATX motherboard';parts.board.position.set(tx-tw*.08,ty,td*.2);parts.board.userData.component='board';parts.board.userData.base=parts.board.position.clone();scene.add(parts.board);
    makeBox(parts.board,'ATX motherboard PCB',tw*.68,th*.72,4,0,0,0,pcb,2);
    makeBox(parts.board,'CPU socket',tw*.22,th*.2,3,0,th*.16,3,gold,1);
    for(let i=0;i<4;i++)makeBox(parts.board,'DIMM memory slot '+(i+1),tw*.055,th*.34,2,-tw*.24+i*tw*.085,th*.02,3,dark,1);
    for(let i=0;i<6;i++)makeBox(parts.board,'PCIe slot '+(i+1),tw*.38,4,2,tw*.08,-th*.2+i*th*.055,3,gold,1);
    // Power supply with removable shielding and a real cable path to the board.
    const psuX=tx+tw*.17,psuY=ty+th*.3,psuZ=td*.12;
    parts.battery=new T.Group();parts.battery.name='ATX power supply';parts.battery.position.set(psuX,psuY,psuZ);parts.battery.userData.component='battery';parts.battery.userData.base=parts.battery.position.clone();scene.add(parts.battery);
    makeBox(parts.battery,'ATX PSU metal housing',tw*.52,th*.22,td*.28,0,0,0,psuMat,3);
    makeBox(parts.battery,'PSU fan grille',tw*.24,th*.14,3,0,0,td*.15,metal,1);
    parts.shield=makeBox(scene,'PSU bay shield plate',tw*.62,th*.27,3,psuX,psuY,td*.31,metal,1);parts.shield.userData.component='shield';parts.shield.userData.base=parts.shield.position.clone();
    parts.shieldScrews=[];for(let i=0;i<4;i++){const s=makeScrew(scene,psuX+(i%2?1:-1)*tw*.27,psuY+(i<2?1:-1)*th*.1,td*.34,.72);s.name='PSU shield screw '+(i+1);parts.shieldScrews.push(s);}
    parts.batteryFlex=curveTube(scene,[[psuX,psuY-th*.1,td*.27],[tx,ty+th*.15,td*.3],[tx-tw*.15,ty+th*.1,td*.24]],1.5,gold);parts.batteryFlex.name='24-pin ATX power connector';parts.batteryFlex.userData.component='batteryFlex';
    // Dedicated graphics card.
    parts.camera=new T.Group();parts.camera.name='PCIe graphics card';parts.camera.position.set(tx+tw*.06,ty-th*.19,td*.25);parts.camera.userData.component='camera';parts.camera.userData.base=parts.camera.position.clone();scene.add(parts.camera);
    makeBox(parts.camera,'Discrete GPU card PCB',tw*.72,th*.13,td*.12,0,0,0,pcb,2);
    makeBox(parts.camera,'GPU heatsink',tw*.32,th*.08,td*.1,0,0,td*.08,metal,2);
    // Cooling fan, storage drive and optical drive are independently removable.
    parts.speaker=new T.Group();parts.speaker.name='Chassis cooling fan';parts.speaker.position.set(tx-tw*.22,ty-th*.29,td*.25);parts.speaker.userData.component='speaker';parts.speaker.userData.base=parts.speaker.position.clone();scene.add(parts.speaker);
    const fan=new T.Mesh(new T.CylinderGeometry(th*.09,th*.09,8,32),fanMat);fan.rotation.x=Math.PI/2;parts.speaker.add(fan);
    for(let i=0;i<7;i++){const blade=makeBox(parts.speaker,'Fan blade '+(i+1),th*.035,th*.14,2,Math.cos(i*Math.PI*2/7)*th*.055,Math.sin(i*Math.PI*2/7)*th*.055,6,metal,1);blade.rotation.z=i*Math.PI*2/7;}
    parts.taptic=new T.Group();parts.taptic.name='SSD / HDD storage';parts.taptic.position.set(tx+tw*.24,ty-th*.34,td*.25);parts.taptic.userData.component='taptic';parts.taptic.userData.base=parts.taptic.position.clone();scene.add(parts.taptic);
    makeBox(parts.taptic,'2.5 inch SATA SSD',tw*.32,th*.12,td*.12,0,0,0,mat('#202a33',.45,.3),2);
    parts.port=new T.Group();parts.port.name='Optical drive module';parts.port.position.set(tx+tw*.18,ty+th*.2,td*.28);parts.port.userData.component='port';parts.port.userData.base=parts.port.position.clone();scene.add(parts.port);
    makeBox(parts.port,'SATA optical drive',tw*.48,th*.1,td*.12,0,0,0,metal,2);
    // Monitor video/power cable remains connected until step 3.
    parts.screenFlex=curveTube(scene,[[-150,110,-50],[-40,60,-80],[tx-tw*.48,ty+th*.2,td*.2]],2.2,flex);parts.screenFlex.name='DisplayPort / HDMI monitor cable';parts.screenFlex.userData.component='screenFlex';
    // Individually removable CPU, RAM, chipset, BIOS, network, audio and storage controllers.
    parts.chips=new T.Group();parts.chips.name='Motherboard chip packages';parts.chips.position.copy(parts.board.position);parts.chips.position.z+=6;scene.add(parts.chips);
    const defs=[
      ['cpu','CPU processor',0,th*.16,tw*.19,th*.15,'#252b32'],
      ['ram','DDR memory modules',-tw*.25,th*.0,tw*.07,th*.27,'#1d2730'],
      ['chipset','Platform controller hub',tw*.22,th*.04,tw*.13,th*.11,'#3a4148'],
      ['bios','UEFI BIOS flash',-tw*.22,-th*.2,tw*.1,th*.08,'#323c46'],
      ['network','Ethernet controller',tw*.22,-th*.18,tw*.1,th*.08,'#384a42'],
      ['audio','HD audio codec',0,-th*.25,tw*.1,th*.07,'#51463b'],
      ['nvme','NVMe storage controller',tw*.04,-th*.08,tw*.11,th*.08,'#2d3740']
    ];
    parts.chipDefs=defs;parts.chipObjects={};
    defs.forEach(([key,label,x,y,w,h,color])=>{const g=new T.Group();g.name=label;g.userData.component='chip:'+key;g.userData.chipKind=label;g.userData.chipLabel=label;g.position.set(x,y,0);parts.chips.add(g);const pkg=makeBox(g,label,w,h,3,0,0,0,mat(color,.45,.34),1);pkg.userData.component='chip:'+key;makeBox(g,'IC marking',w*.7,h*.6,.2,0,0,1.7,metal,1);parts.chipObjects[key]=g;});
  }
  function build(e){
    clear();current=e;const model=e.model,d=e.d,[H,W,D]=d.dims;
    model.root.updateMatrixWorld(true);
    model.teardownDisconnected=false;
    model.osState=model.os.state;
    original=[];
    model.root.traverse(o=>{if(o.isMesh){original.push({mesh:o,visible:o.visible});}});
    screenMeshes=original.map(x=>x.mesh).filter(m=>m.userData.part==='screen'&&m.visible);
    screenBase=screenMeshes.map(m=>({visible:m.visible,parent:m.parent,position:m.position.clone(),rotation:m.rotation.clone(),scale:m.scale.clone()}));screenDetached=false;
    // Hide the monolithic exterior while retaining the active display surface.
    // Keep the complete factory exterior visible until the first teardown action.
    scene=new T.Group();scene.name='serviceable-internals';model.root.add(scene);
    if(d.windowsPC){steps=windowsSteps;buildWindowsInternals(e);scene.visible=false;return;}
    steps=phoneSteps;
    const chassis=mat('#343a42',.82,.38),steel=mat('#aeb5bd',.88,.26),dark=mat('#171b20',.35,.42),pcb=mat('#1c5547',.38,.52),gold=mat('#c5a15d',.75,.28),battery=mat('#252a31',.28,.42),shield=mat('#9ba3ac',.9,.3),flex=mat('#c38b42',.25,.48);
    const frame=makeBox(scene,'Internal mid-frame',W-2.6,H-2.6,1.4,0,0,0,chassis);
    parts.backCover=makeBox(scene,'Rear glass / back cover',W-1.2,H-1.2,.7,0,0,-1.55,mat('#343a43',.62,.24));parts.backCover.userData.component='backCover';
    frame.userData.component='frame';chassisParts.push(frame);
    // Rails and antenna grounds are revealed only after the display is lifted.
    [-1,1].forEach(side=>{
      const rail=makeBox(scene,'Side rail',1.1,H-5,2.2,side*(W/2-2.0),0,.9,steel);chassisParts.push(rail);
      [-H*.42,-H*.2,H*.18,H*.42].forEach(y=>{const contact=makeBox(scene,'Ground contact',1.3,3.2,.5,side*(W/2-3),y,2.0,gold);chassisParts.push(contact);});
    });
    // Battery is central and scaled to the available chassis.
    const era=d.year<=2011?'legacy':d.year<=2016?'classic':d.year<=2019?'notch':'modern';
    // Battery pack geometry varies by generation; the foldable prototype uses two packs around its hinge.
    parts.battery=new T.Group();parts.battery.name='Battery pack';parts.battery.position.set(0,0,4.2);parts.battery.userData.component='battery';parts.battery.userData.baseZ=4.2;scene.add(parts.battery);
    if(d.fold){
      makeBox(parts.battery,'Left lithium-ion battery',W*.29,H*.43,2.1,-W*.18,0,0,battery);
      makeBox(parts.battery,'Right lithium-ion battery',W*.29,H*.43,2.1,W*.18,0,0,battery);
    }else{
      const bw=era==='legacy'?W*.58:W*.67,bh=era==='modern'?H*.52:H*.48;
      makeBox(parts.battery,'Lithium-ion battery',bw,bh,2.1,-W*.035,-H*.025,0,battery);
      if(era==='modern'&&/Pro|Air/.test(d.name))makeBox(parts.battery,'Auxiliary battery lobe',W*.16,H*.18,2.1,W*.31,-H*.16,0,battery);
    }
    makeBox(parts.battery,'Battery foil label',W*.42,H*.24,.08,0,0,1.1,mat('#5c626b',.15,.72));
    for(let i=0;i<3;i++)makeBox(parts.battery,'Battery cell seam',W*.48,.18,.1,0,-H*.12+i*H*.12,1.18,mat('#a0a5ab',.25,.55));
    // Logic board size and location follow the major exterior generations.
    const boardW=era==='legacy'?W*.46:era==='classic'?W*.42:W*.38;
    const boardH=era==='legacy'?H*.38:era==='modern'?H*.43:H*.49;
    const boardX=era==='legacy'?W*.02:W*.19,boardY=era==='legacy'?H*.27:H*.13;
    parts.board=new T.Group();parts.board.name='Logic board assembly';parts.board.position.set(boardX,boardY,4.8);parts.board.userData.component='board';parts.board.userData.baseZ=4.8;scene.add(parts.board);
    makeBox(parts.board,'Logic board',boardW,boardH,1.1,0,0,0,pcb);
    makeBox(parts.board,'SoC package',W*.22,H*.19,.8,0,H*.07,.85,dark);
    makeBox(parts.board,'Memory package',W*.16,H*.11,.65,-W*.08,-H*.11,.82,steel);
    makeBox(parts.board,'RF shield',W*.3,H*.13,.5,W*.025,-H*.17,.85,shield);
    makeBox(parts.board,'Baseband shield',W*.18,H*.1,.5,-W*.08,H*.2,.85,shield);
    for(let i=0;i<10;i++)makeBox(parts.board,'Board connector',1.5,2.3,.45,-W*.17+i*W*.035,-H*.22,1.0,gold);
    // Individually removable IC packages. Package families are selected from each
    // device's own published SoC / memory / radio / connector generation.
    parts.chips=new T.Group();parts.chips.name='Logic board IC packages';parts.chips.position.set(boardX,boardY,parts.board.userData.baseZ);scene.add(parts.chips);
    const chipDefs=[
      {key:'soc',label:d.chip||'Apple application processor',kind:'应用处理器 / SoC',x:0,y:H*.065,w:W*.17,h:H*.105,z:1.55,c:'#20252c'},
      {key:'ram',label:'系统内存 '+(d.ram||'型号资料未注明'),kind:'RAM 内存',x:-W*.105,y:-H*.055,w:W*.115,h:H*.075,z:1.5,c:'#303943'},
      {key:'nand',label:'NAND '+(d.storage||'闪存配置'),kind:'NAND 闪存',x:W*.105,y:-H*.055,w:W*.115,h:H*.075,z:1.5,c:'#252b32'},
      {key:'pmic',label:'Power Management IC',kind:'电源管理芯片',x:-W*.12,y:H*.17,w:W*.09,h:H*.065,z:1.48,c:'#42464b'},
      {key:'baseband',label:'Baseband / Modem',kind:'基带芯片',x:W*.12,y:H*.17,w:W*.09,h:H*.065,z:1.48,c:'#313c48'},
      {key:'rf',label:'RF Transceiver',kind:'射频收发器',x:-W*.13,y:-H*.17,w:W*.085,h:H*.06,z:1.48,c:'#45413a'},
      {key:'wifi',label:'Wi-Fi / Bluetooth',kind:'无线连接芯片',x:W*.13,y:-H*.17,w:W*.085,h:H*.06,z:1.48,c:'#394b43'},
      {key:'audio',label:'Audio Codec',kind:'音频编解码器',x:0,y:-H*.22,w:W*.09,h:H*.055,z:1.48,c:'#51463b'},
      {key:'nfc',label:'NFC Controller',kind:'NFC 控制器',x:W*.02,y:H*.23,w:W*.075,h:H*.05,z:1.48,c:'#3c4249'}
    ];
    parts.chipDefs=chipDefs;parts.chipObjects={};
    chipDefs.forEach((c,i)=>{
      const g=new T.Group();g.name=c.kind+' · '+c.label;g.userData.component='chip:'+c.key;g.userData.chipLabel=c.label;g.userData.chipKind=c.kind;g.position.set(c.x,c.y,c.z);parts.chips.add(g);
      const pkg=makeBox(g,c.label,c.w,c.h,1.15,0,0,0,mat(c.c,.48,.34));pkg.userData.component='chip:'+c.key;
      const cap=makeBox(g,'IC laser marking surface',c.w*.72,c.h*.62,.08,0,0,.62,mat('#6b7075',.28,.48));cap.userData.component='chip:'+c.key;
      const pinMat=gold;
      for(let n=0;n<4;n++){
        const xx=-c.w*.34+n*c.w*.225;
        makeBox(g,'IC contact '+(n+1),c.w*.08,.48,.16,xx,-c.h*.53,.05,pinMat,.05);
        makeBox(g,'IC contact '+(n+5),c.w*.08,.48,.16,xx,c.h*.53,.05,pinMat,.05);
      }
      parts.chipObjects[c.key]=g;
    });
    // Camera blocks at top edge
    parts.camera=new T.Group();parts.camera.name='Camera module';parts.camera.position.set(-W*.24,H*.37,4.6);parts.camera.userData.component='camera';parts.camera.userData.baseZ=4.6;scene.add(parts.camera);
    const lensCount=Math.max(1,d.rear?.lenses?.length||1);
    const lensPositions=lensCount>=4?[[0,4],[6,4],[0,-4],[6,-4]]:lensCount===3?[[0,4],[6,0],[0,-4]]:lensCount===2?[[0,0],[6,0]]:[[0,0]];
    for(let i=0;i<lensCount;i++){const [x,y]=lensPositions[i];const lens=new T.Mesh(new T.CylinderGeometry(3.2,3.2,2,32),mat('#11161d',.55,.22));lens.rotation.x=Math.PI/2;lens.position.set(x,y,0);parts.camera.add(lens);const glass=new T.Mesh(new T.CircleGeometry(2.4,32),mat('#273c55',.65,.12));glass.position.set(x,y,1.1);parts.camera.add(glass);}
    // Bottom acoustic / haptic / charging flex assemblies
    parts.speaker=makeBox(scene,'Loudspeaker module',W*.32,9,3,-W*.29,-H*.43,4.8,dark);parts.speaker.userData.baseZ=4.8;parts.speaker.userData.component='speaker';
    parts.taptic=makeBox(scene,'Taptic Engine',W*.22,12,4,W*.25,-H*.34,2.8,mat('#555b63',.8,.3));parts.taptic.userData.baseZ=2.8;parts.taptic.userData.component='taptic';
    parts.port=makeBox(scene,'Charging port flex',W*.3,7,2,0,-H*.45,4.8,flex);parts.port.userData.baseZ=4.8;parts.port.userData.component='port';
    makeBox(parts.port,'Connector tongue',d.port==='usbc'?9:7,2,.5,0,-1,1,gold);
    // Antenna and flex ribbons
    flexes.push(curveTube(scene,[[-W*.1,H*.36,3.5],[-W*.02,H*.24,3.8],[W*.18,H*.18,3.8]],.55,flex));
    flexes.push(curveTube(scene,[[W*.34,H*.22,3.5],[W*.28,H*.05,3.8],[W*.12,-H*.05,3.8]],.5,flex));
    // Screen FPC: remains attached and visible while the screen is lifted.
    parts.screenFlex=curveTube(scene,[[W*.25,H*.36,4],[W*.42,H*.3,6],[W*.38,H*.12,5],[W*.22,H*.1,3.8]],.72,flex);
    parts.screenFlex.name='Display flex cable';parts.screenFlex.userData.component='screenFlex';
    // Battery connector and adhesive pull tabs
    parts.batteryFlex=curveTube(scene,[[W*.23,-H*.31,3.6],[W*.30,-H*.29,3.6],[W*.36,-H*.27,3.6]],.9,gold);parts.batteryFlex.name='Battery connector flex';parts.batteryFlex.userData.component='batteryFlex';
    for(let i=0;i<2;i++){const tab=makeBox(parts.battery,'Stretch-release adhesive tab',2,H*.22,.25,-W*.25+i*W*.5,-H*.34,1.3,mat('#e0c9a0',.05,.7));tab.rotation.z=(i?1:-1)*.16;}
    // Shield plate is an actual removable mesh with visible fasteners.
    parts.shield=makeBox(scene,'Connector shield plate',W*.34,H*.2,.8,W*.19,H*.1,7.4,shield);parts.shield.userData.component='shield';parts.shield.userData.baseZ=7.4;
    parts.shieldScrews=[];for(let i=0;i<4;i++)parts.shieldScrews.push(makeScrew(scene,W*.19+(i%2?1:-1)*W*.14,H*.1+(i<2?1:-1)*H*.08,8.0,.72));
    // Display carrier and glass frame. Move the original live screen as a hinged component.
    parts.displayFrame=makeBox(scene,'Display carrier',W-3,H-3,.65,0,0,5.2,mat('#161a20',.72,.25));
    parts.displayFrame.visible=false;
    // The two bottom pentalobe-style fasteners are the only screws exposed in step 1.
    screws.push(makeScrew(scene,-W*.22,-H*.48,5.7,.82),makeScrew(scene,W*.22,-H*.48,5.7,.82));
    screws.forEach((s,i)=>s.name='Bottom pentalobe screw '+(i+1));
    parts.shieldScrews.forEach((s,i)=>s.name='Shield plate screw '+(i+1));
    scene.visible=false;
  }
  function setScreenLift(lift){
    screenMeshes.forEach((m,i)=>{m.position.copy(screenBase[i].position);m.rotation.copy(screenBase[i].rotation);if(lift)m.position.z+=13;});
    if(parts.displayFrame)parts.displayFrame.visible=false;
  }
  function setLighterStatus(msg){const el=$('tearLighterStatus');if(el)el.textContent=msg;}
  function buildLighter(){
    if(lighterGroup||!scene)return;
    const Tm=mat('#aeb5bd',.92,.2),caseMat=mat('#b7bec5',.88,.22),black=mat('#16191d',.45,.28),gold=mat('#c49a52',.82,.22);
    lighterGroup=new T.Group();lighterGroup.name='Pocket lighter';lighterGroup.userData.lighter=true;scene.add(lighterGroup);
    const w=current.d.windowsPC?18:current.d.dims[1]*.17,h=current.d.windowsPC?82:current.d.dims[0]*.245;
    makeBox(lighterGroup,'Lighter metal body',w,h,w*.36,0,0,0,caseMat,.5);
    makeBox(lighterGroup,'Lighter front inset',w*.76,h*.78,w*.025,0,-h*.015,w*.2,black,.2);
    const cap=new T.Group();cap.name='Hinged lighter lid';cap.position.set(0,h*.49,0);lighterGroup.add(cap);
    makeBox(cap,'Lighter lid',w*1.02,h*.19,w*.4,0,h*.09,0,Tm,.35);
    const hinge=new T.Mesh(new T.CylinderGeometry(w*.055,w*.055,h*.28,20),gold);hinge.rotation.z=Math.PI/2;hinge.position.set(w*.38,h*.02,0);cap.add(hinge);
    const wheel=new T.Mesh(new T.CylinderGeometry(w*.13,w*.13,w*.08,24),Tm);wheel.rotation.z=Math.PI/2;wheel.position.set(w*.28,h*.31,w*.22);lighterGroup.add(wheel);
    const flint=new T.Mesh(new T.CylinderGeometry(w*.035,w*.035,h*.08,12),gold);flint.position.set(w*.08,h*.3,w*.2);lighterGroup.add(flint);
    const wick=makeBox(lighterGroup,'Lighter wick',w*.08,h*.035,w*.07,0,h*.34,w*.2,mat('#29221b',.05,.95),.05);
    lighterFlame=new T.Group();lighterFlame.name='Lighter flame';lighterFlame.position.set(0,h*.49,w*.18);lighterGroup.add(lighterFlame);
    const flame=new T.Mesh(new T.ConeGeometry(w*.105,h*.42,18),new T.MeshBasicMaterial({color:'#ff7a18',transparent:true,opacity:.92}));flame.position.y=h*.22;lighterFlame.add(flame);
    const core=new T.Mesh(new T.ConeGeometry(w*.047,h*.25,14),new T.MeshBasicMaterial({color:'#fff0a0'}));core.position.y=h*.13;lighterFlame.add(core);
    lighterFlame.visible=false;lighterGroup.userData.cap=cap;lighterGroup.userData.bodyHeight=h;
    lighterGroup.position.set(current.d.dims[1]*.72,-current.d.dims[0]*.22,12);
    lighterGroup.rotation.z=-.12;
  }
  function setLighter(){
    if(!current||!scene)build(current);
    if(!scene)return;
    buildLighter();
    lighterGroup.visible=true;
    setLighterStatus('打火机已取出。可打开上盖、点火；开启虚拟烧灼模式后，点击手机屏幕或内部零件留下烧灼痕迹。');
  }
  function burnAt(hit){
    if(!hit||!hit.object||hit.object.userData.lighter)return;
    const target=hit.object;
    const local=target.worldToLocal(hit.point.clone());
    const normal=target.worldToLocal(hit.point.clone().add(hit.face?.normal?.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(target.matrixWorld))||new T.Vector3(0,0,1))).sub(local).normalize();
    const mark=new T.Group();mark.name='virtual-burn-mark';mark.position.copy(local);mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);target.add(mark);
    const scale=Math.max(.8,Math.min(4,current.d.dims[1]*.035));
    const soot=new T.Mesh(new T.CircleGeometry(scale,36),new T.MeshBasicMaterial({color:'#090909',transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide}));soot.position.z=.025;mark.add(soot);
    const halo=new T.Mesh(new T.RingGeometry(scale*.72,scale*1.18,36),new T.MeshBasicMaterial({color:'#7c321b',transparent:true,opacity:.58,depthWrite:false,side:T.DoubleSide}));halo.position.z=.03;mark.add(halo);
    const ember=new T.Mesh(new T.CircleGeometry(scale*.24,24),new T.MeshBasicMaterial({color:'#b84c20',transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}));ember.position.set(scale*.16,-scale*.1,.035);mark.add(ember);
    burnEffects.push(mark);
    burnHistory.push({mark,target,hadOwn:Object.prototype.hasOwnProperty.call(target.userData,'burned'),previous:target.userData.burned});
    const screen=screenMeshes.includes(target)||target.userData.part==='screen';
    if(screen){target.userData.burned=true;setLighterStatus('屏幕已出现局部烧灼痕迹；该区域在本次实验中标记为不可触摸。');}
    else setLighterStatus('已在 '+(target.name||'内部配件')+' 上留下虚拟烧灼痕迹。再次点击可继续增加烧灼区域。');
  }
  function setKnifeStatus(msg){const el=$('tearKnifeStatus');if(el)el.textContent=msg;}
  function buildKnife(){
    if(knifeGroup||!scene)return;
    knifeGroup=new T.Group();knifeGroup.name='Realistic kitchen knife';knifeGroup.userData.tool='knife';scene.add(knifeGroup);
    const W=current.d.dims[1],H=current.d.dims[0],pc=!!current.d.windowsPC,bladeW=pc?46:W*.12,bladeH=pc?190:H*.47,handleH=pc?112:H*.27;
    const steel=new T.MeshStandardMaterial({color:'#bfc7ce',metalness:.94,roughness:.19});
    const edge=new T.MeshStandardMaterial({color:'#eef2f5',metalness:.98,roughness:.12});
    const handle=new T.MeshStandardMaterial({color:'#24282d',metalness:.18,roughness:.42});
    const blade=new T.Mesh(new T.BoxGeometry(bladeW,bladeH,.34),steel);blade.position.set(0,pc?45:H*.22,0);knifeGroup.add(blade);
    const bevel=new T.Mesh(new T.BoxGeometry(bladeW*.96,bladeH*.94,.08),edge);bevel.position.set(0,pc?45:H*.22,.2);knifeGroup.add(bevel);
    const spine=new T.Mesh(new T.BoxGeometry(bladeW*1.04,bladeH,.08),steel);spine.position.set(0,pc?45:H*.22,-.2);knifeGroup.add(spine);
    const grip=new T.Mesh(new T.BoxGeometry(bladeW*1.16,handleH,.52),handle);grip.position.set(0,pc?-100:-H*.16,0);knifeGroup.add(grip);
    for(let n=0;n<3;n++){const pin=new T.Mesh(new T.CylinderGeometry(W*.012,W*.012,.06,16),edge);pin.rotation.x=Math.PI/2;pin.position.set(0,pc?-62-n*22:-H*.08-n*H*.07,.29);knifeGroup.add(pin);}
    const bolster=new T.Mesh(new T.BoxGeometry(bladeW*1.2,pc?14:H*.045,.58),steel);bolster.position.set(0,pc?-48:-H*.005,0);knifeGroup.add(bolster);
    knifeGroup.position.set(W*.78,-H*.1,13);knifeGroup.rotation.z=-.18;
  }
  function clipPolygon(poly,axis,offset,keepPositive,intersections){
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=a[axis]-offset,db=b[axis]-offset;
      const ina=keepPositive?da>=-1e-6:da<=1e-6,inb=keepPositive?db>=-1e-6:db<=1e-6;
      if(ina)out.push(a);
      if(ina!==inb){
        const t=da/(da-db),p=a.clone().lerp(b,t);out.push(p);intersections.push(p);
      }
    }
    return out;
  }
  function uniquePoints(points){
    const out=[];points.forEach(p=>{if(!out.some(q=>q.distanceToSquared(p)<1e-8))out.push(p);});return out;
  }
  function buildClippedGeometry(source,axis,offset,positive,capPoints){
    const pos=source.attributes.position,idx=source.index,triCount=idx?idx.count/3:pos.count/3,verts=[];
    const read=i=>new T.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i));
    for(let t=0;t<triCount;t++){
      const ids=idx?[idx.getX(t*3),idx.getX(t*3+1),idx.getX(t*3+2)]:[t*3,t*3+1,t*3+2];
      const poly=clipPolygon(ids.map(read),axis,offset,positive,capPoints);
      for(let k=1;k<poly.length-1;k++)[poly[0],poly[k],poly[k+1]].forEach(v=>verts.push(v.x,v.y,v.z));
    }
    if(capPoints.length>=3){
      const pts=uniquePoints(capPoints),center=pts.reduce((a,p)=>a.add(p),new T.Vector3()).multiplyScalar(1/pts.length);
      const u=new T.Vector3(axis===0?0:1,axis===1?0:1,axis===2?0:1),v=new T.Vector3().crossVectors(new T.Vector3(axis===0?1:0,axis===1?1:0,axis===2?1:0),u).normalize();
      pts.sort((a,b)=>Math.atan2(a.clone().sub(center).dot(v),a.clone().sub(center).dot(u))-Math.atan2(b.clone().sub(center).dot(v),b.clone().sub(center).dot(u)));
      const cap=[...pts].reverse();
      for(let k=1;k<cap.length-1;k++)[cap[0],cap[k],cap[k+1]].forEach(p=>verts.push(p.x,p.y,p.z));
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
  function splitMeshAtLocalPlane(mesh,localPoint){
    if(!mesh?.isMesh||!mesh.geometry?.attributes?.position)return null;
    const geometry=mesh.geometry.clone();if(geometry.index)geometry.toNonIndexed();
    const box=new T.Box3().setFromBufferAttribute(geometry.attributes.position),size=box.getSize(new T.Vector3());
    const axis=size.x>=size.y&&size.x>=size.z?0:size.y>=size.z?1:2,offset=localPoint.getComponent(axis);
    const plusHits=[],minusHits=[];
    const plus=buildClippedGeometry(geometry,axis,offset,true,plusHits),minus=buildClippedGeometry(geometry,axis,offset,false,minusHits);
    geometry.dispose();
    if(plus.attributes.position.count<3||minus.attributes.position.count<3){plus.dispose();minus.dispose();return null;}
    const parent=mesh.parent;if(!parent){plus.dispose();minus.dispose();return null;}
    const make=(geo,suffix,shift)=>{
      const obj=new T.Mesh(geo,Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone());
      obj.name=mesh.name+' · cut '+suffix;obj.position.copy(mesh.position);obj.quaternion.copy(mesh.quaternion);obj.scale.copy(mesh.scale);obj.castShadow=true;obj.receiveShadow=true;
      obj.userData={...mesh.userData,cutFragment:true};obj.position.setComponent(axis,obj.position.getComponent(axis)+shift);parent.add(obj);return obj;
    };
    const span=size.getComponent(axis),a=make(plus,'A',-span*.018),b=make(minus,'B',span*.018);
    parent.remove(mesh);mesh.visible=false;
    return {a,b,axis,offset,original:mesh,parent};
  }
  function cutAt(hit){
    if(!hit?.object||hit.object===knifeGroup||knifeGroup?.getObjectById(hit.object.id))return;
    let target=hit.object;
    while(target&&!target.isMesh)target=target.parent;
    if(!target||!target.geometry?.attributes?.position){setKnifeStatus('这个对象没有可切割的网格几何。');return;}
    const local=target.worldToLocal(hit.point.clone());
    const result=splitMeshAtLocalPlane(target,local);
    if(!result){setKnifeStatus('切割位置未能将该网格分成两部分，请换一个位置再试。');return;}
    cutHistory.push(result);cutMarks.push(result.a,result.b);
    $('tearKnifeReset').disabled=false;
    setKnifeStatus('已执行真实网格剖分：原网格被替换为 A / B 两个独立 3D 几何片段。可分别选中观察；复杂多材质模型的切面封口目前为简化处理。');
  }
  function applyWindows(){
    if(!current)return;
    const p=current.model,b=parts.towerBounds,show=(o,on)=>{if(o)o.visible=!!on};
    scene.visible=step>0;window.__teardownActive=step>0;
    chassisParts.forEach(o=>show(o,step>=2));
    original.forEach(x=>{
      const m=x.mesh,pos=m.position;
      const inTower=pos.x>b.x0&&pos.x<b.x1&&pos.y>b.y0&&pos.y<b.y1&&pos.z>b.z0&&pos.z<b.z1;
      if(screenMeshes.includes(m))m.visible=screenDetached||step<4&&!removedComponents.has('screenFlex');
      else m.visible=inTower?step<2:x.visible;
    });
    if(step<4)restoreScreenParent();
    if(step>=4&&!screenDetached){
      current.model.root.updateMatrixWorld(true);screenMeshes.forEach(m=>scene.attach(m));
      screenMeshes.forEach(m=>{m.position.x+=current.d.dims[1]*.95;m.position.z+=12;m.visible=true;});screenDetached=true;
    }
    screenMeshes.forEach(m=>m.visible=screenDetached||step<4&&!removedComponents.has('screenFlex'));
    show(parts.sidePanel,step>=2);
    if(parts.sidePanel){const base=parts.sidePanel.userData.base;parts.sidePanel.position.copy(base);if(step>=2){parts.sidePanel.position.x-=b.tw*.72;parts.sidePanel.position.z+=b.td*.12;}}
    screws.forEach((s,i)=>show(s,step===1&&!removedBottom.has(i)));
    if(parts.shieldScrews)parts.shieldScrews.forEach((s,i)=>show(s,step===5&&!removedShield.has(i)));
    show(parts.screenFlex,step>=2&&step<=3&&!removedComponents.has('screenFlex'));
    show(parts.shield,step>=4&&step<=5&&!removedComponents.has('shield'));
    show(parts.batteryFlex,step>=4&&step<=6&&!removedComponents.has('batteryFlex'));
    show(parts.battery,step>=4&&!removedComponents.has('battery'));
    if(parts.battery)parts.battery.position.copy(removedComponents.has('battery')?parts.battery.userData.base.clone().add(new T.Vector3(b.tw*.75,0,18)):parts.battery.userData.base);
    show(parts.board,step>=4&&!removedComponents.has('board'));
    if(parts.board)parts.board.position.copy(removedComponents.has('board')?parts.board.userData.base.clone().add(new T.Vector3(-b.tw*.75,0,18)):parts.board.userData.base);
    show(parts.camera,step>=4&&!removedComponents.has('camera'));
    if(parts.camera)parts.camera.position.copy(removedComponents.has('camera')?parts.camera.userData.base.clone().add(new T.Vector3(b.tw*.8,-10,18)):parts.camera.userData.base);
    ['speaker','taptic','port'].forEach((k,i)=>{const o=parts[k],base=o?.userData.base;show(o,step>=4&&!removedComponents.has(k));if(o&&base)o.position.copy(removedComponents.has(k)?base.clone().add(new T.Vector3((i-1)*b.tw*.8,-b.th*.08,18)):base);});
    if(parts.chips)parts.chips.visible=step===10;
    if(parts.chipObjects)Object.values(parts.chipObjects).forEach(o=>o.visible=true);
    p.teardownDisconnected=false;
    const chipCount=Object.keys(parts.chipObjects||{}).length,removedChips=Object.keys(parts.chipObjects||{}).filter(k=>removedComponents.has('chip:'+k)).length;
    let status=steps[step-1]?.detail||'联想工作站完整。点击「开始拆机」后，按顺序拆卸显示器和主机组件。';
    if(step===1)status='已拆下 '+removedBottom.size+'/2 颗机箱侧板固定螺丝。请点击主机侧板上的两颗螺丝。';
    if(step===2)status='侧板已打开。现在可以看到主板托盘、ATX 电源、CPU散热、内存、显卡和存储设备。';
    if(step===3)status=removedComponents.has('screenFlex')?'显示器连接线已断开。':'请点击显示器与主机之间的视频/供电线束。';
    if(step===4)status='显示器面板已移出，主机内部组件可以独立拆卸。';
    if(step===5)status=removedComponents.has('shield')?'电源仓屏蔽盖已取下。':'已拆下 '+removedShield.size+'/4 颗螺丝；请拆完后点击电源仓屏蔽盖。';
    if(step===6)status=removedComponents.has('batteryFlex')?'ATX 主供电线已断开。':'请点击 24-pin ATX 主供电线束。';
    if(step===7)status=removedComponents.has('battery')?'ATX 电源已取出。':'请点击 ATX 电源模块，将它从机箱中取出。';
    if(step===8)status=(removedComponents.has('board')?'主板已取下。 ':'请点击主板。 ')+(removedComponents.has('camera')?'独立显卡已取下。':'请点击 PCIe 独立显卡。');
    if(step===9)status=['speaker','taptic','port'].every(k=>removedComponents.has(k))?'散热风扇、SSD/HDD 与光驱均已取下。':'请依次取下机箱风扇、SSD/HDD 和光驱。';
    if(step===10)status='已取出 '+removedChips+'/'+chipCount+' 个主板芯片封装。点击独立 CPU、内存、芯片组与控制器观察。';
    $('labRepairStatus').textContent=status;$('tearStepTitle').textContent=step===0?'准备拆机':steps[step-1].title;
    $('tearStepCount').textContent=step+' / '+steps.length;$('tearProgressFill').style.width=(step/steps.length*100)+'%';$('tearPrev').disabled=step===0;
    const blocked=(step===1&&removedBottom.size<2)||(step===3&&!removedComponents.has('screenFlex'))||(step===5&&(removedShield.size<4||!removedComponents.has('shield')))||(step===6&&!removedComponents.has('batteryFlex'))||(step===7&&!removedComponents.has('battery'))||(step===8&&(!removedComponents.has('board')||!removedComponents.has('camera')))||(step===9&&!['speaker','taptic','port'].every(k=>removedComponents.has(k)))||(step===10&&!Object.keys(parts.chipObjects||{}).every(k=>removedComponents.has('chip:'+k)));
    $('tearNext').disabled=step===steps.length||blocked;$('tearNext').textContent=step===0?'开始拆机':step===steps.length?'拆机完成':blocked?'先完成当前拆卸':'下一步';
    const labels={screenFlex:'显示器视频/供电线',shield:'电源仓屏蔽盖',batteryFlex:'ATX 主供电线',battery:'ATX 电源',board:'主板',camera:'独立显卡',speaker:'机箱风扇',taptic:'SSD / HDD',port:'光驱'};
    $('tearInventory').querySelector('div').textContent='已拆：'+Array.from(removedBottom).map(()=> '机箱螺丝').join(' · ')+(removedBottom.size?' · ':'')+Array.from(removedComponents).map(k=>k.startsWith('chip:')?'芯片 '+(parts.chipObjects?.[k.slice(5)]?.userData.chipKind||k.slice(5)):labels[k]||k).join(' · ');
    if(step===steps.length)$('labRepairStatus').textContent='联想工作站拆解完成：显示器、主机、电源、主板、显卡、散热与存储组件均已分离。';
  }
  function apply(){
    if(!current)return;
    if(current.d.windowsPC){applyWindows();return;}
    const p=current.model;
    scene.visible=step>0;
    chassisParts.forEach(o=>o.visible=step>=2);
    original.forEach(x=>{x.mesh.visible=step<=1?x.visible:screenMeshes.includes(x.mesh)?x.visible:false;});
    window.__teardownActive=step>0;
    const show=(o,on)=>{if(o)o.visible=!!on};
    screws.forEach((s,i)=>show(s,step===1&&!removedBottom.has(i)));
    if(parts.shieldScrews)parts.shieldScrews.forEach((s,i)=>show(s,step===5&&!removedShield.has(i)));
    if(step<4)restoreScreenParent();
    setScreenLift(step>=2&&step<=3);
    if(step>=4&&!screenDetached){
      current.model.root.updateMatrixWorld(true);
      screenMeshes.forEach(m=>scene.attach(m));
      screenMeshes.forEach(m=>{m.position.x+=current.d.dims[1]*1.45;m.position.z+=5;m.visible=true;});
      screenDetached=true;
    }
    screenMeshes.forEach(m=>m.visible=screenDetached||step<4);
    show(parts.screenFlex,step>=2&&step<=3&&!removedComponents.has('screenFlex'));
    show(parts.shield,step>=4&&step<=5&&!removedComponents.has('shield'));
    show(parts.batteryFlex,step>=4&&step<=6&&!removedComponents.has('batteryFlex'));
    show(parts.battery,step>=4&&!removedComponents.has('battery'));
    parts.battery.position.z=removedComponents.has('battery')?13:parts.battery.userData.baseZ;
    show(parts.board,step>=4&&!removedComponents.has('board'));
    if(parts.chips)parts.chips.visible=step===10||(step>=8&&!removedComponents.has('board'));
    if(parts.chipObjects)Object.entries(parts.chipObjects).forEach(([k,o])=>{o.visible=true;});

    parts.board.position.z=removedComponents.has('board')?14:parts.board.userData.baseZ;
    show(parts.camera,step>=4&&!removedComponents.has('camera'));
    parts.camera.position.z=removedComponents.has('camera')?14:parts.camera.userData.baseZ;
    ['speaker','taptic','port'].forEach(k=>{
      const o=parts[k],removed=removedComponents.has(k);
      show(o,step>=4&&!removed);if(o)o.position.z=removed?13:o.userData.baseZ;
    });
    show(parts.displayFrame,false);
    const disconnected=removedComponents.has('screenFlex');
    p.teardownDisconnected=disconnected;
    if(disconnected){p.os.go('off');}
    else if(p.osState&&p.os.state!==p.osState){p.os.go(p.osState);}

    let status=steps[step-1]?.detail||'设备完整。点击「开始拆机」后，按顺序逐件拆卸。';
    if(step===1)status=`已拆下 ${removedBottom.size}/2 颗底部螺丝。请点击机身底部两颗螺丝。`;
    if(step===3)status=disconnected?'屏幕排线已断开，屏幕熄灭。':'请点击 3D 视图中的屏幕柔性排线，断开后屏幕才会熄灭。';
    if(step===5)status=removedComponents.has('shield')?'屏蔽板已取下。':'已拆下 '+removedShield.size+'/4 颗螺丝；螺丝全部取下后，点击金属屏蔽板。';
    if(step===6)status=removedComponents.has('batteryFlex')?'电池连接器已断开。':'请点击电池排线连接器，断开主板供电。';
    if(step===7)status=removedComponents.has('battery')?'电池已取出。':'请点击电池组件，将电池从机身中取出。';
    if(step===8)status=(removedComponents.has('board')?'主板已取下。 ':'请点击主板。 ')+(removedComponents.has('camera')?'摄像头模组已取下。':'请点击摄像头模组。');
    if(step===9)status=['speaker','taptic','port'].every(k=>removedComponents.has(k))?'扬声器、Taptic Engine 与充电接口排线均已取下。':'请依次点击扬声器、Taptic Engine 和充电接口排线，将它们从机身中取出。';
    if(step===10)status='芯片已取出 '+Object.keys(parts.chipObjects||{}).filter(k=>removedComponents.has('chip:'+k)).length+'/'+Object.keys(parts.chipObjects||{}).length+' 颗。点击主板上的独立芯片即可取出并在机身旁观察。';
    $('labRepairStatus').textContent=status;
    $('tearStepTitle').textContent=step===0?'准备拆机':steps[step-1].title;
    $('tearStepCount').textContent=step+' / '+steps.length;
    $('tearProgressFill').style.width=(step/steps.length*100)+'%';
    $('tearPrev').disabled=step===0;
    const blocked=(step===1&&removedBottom.size<2)||(step===3&&!disconnected)||(step===5&&(removedShield.size<4||!removedComponents.has('shield')))||(step===6&&!removedComponents.has('batteryFlex'))||(step===7&&!removedComponents.has('battery'))||(step===8&&(!removedComponents.has('board')||!removedComponents.has('camera')))||(step===9&&!['speaker','taptic','port'].every(k=>removedComponents.has(k)))||(step===10&&!Object.keys(parts.chipObjects||{}).every(k=>removedComponents.has('chip:'+k)));
    $('tearNext').disabled=step===steps.length||blocked;
    $('tearNext').textContent=step===0?'开始拆机':step===steps.length?'拆机完成':blocked?'先完成当前拆卸':'下一步';
    $('tearInventory').querySelector('div').textContent='已拆：'+(removedBottom.size?'底部螺丝 ':'')+Array.from(removedComponents).map(k=>k.startsWith('chip:')?'芯片 '+(parts.chipObjects?.[k.slice(5)]?.userData.chipKind||k.slice(5)):({screenFlex:'屏幕排线',shield:'屏蔽板',batteryFlex:'电池连接器',battery:'电池',board:'主板',camera:'摄像头',speaker:'扬声器',taptic:'Taptic Engine',port:'充电接口排线'}[k]||k)).join(' · ');
    if(step===steps.length)$('labRepairStatus').textContent='拆机完成：主要组件已逐件分离。点击「上一步」按步骤装回，或点击「复原 / 重装」恢复整机。';
  }
  function start(){if(!current||current!==window.museum.current)build(window.museum.current);if(step===0)step=1;apply();}
  $('tearNext').addEventListener('click',()=>{if(!current||current!==window.museum.current)build(window.museum.current);if(step<steps.length)step++;apply();});
  $('tearPrev').addEventListener('click',()=>{
    if(step===1)removedBottom.clear();
    if(step===3)removedComponents.delete('screenFlex');
    if(step===5){removedComponents.delete('shield');removedShield.clear();}
    if(step===6)removedComponents.delete('batteryFlex');
    if(step===7)removedComponents.delete('battery');
    if(step===8){removedComponents.delete('board');removedComponents.delete('camera');}
    if(step===9){removedComponents.delete('speaker');removedComponents.delete('taptic');removedComponents.delete('port');}
    if(step===10){Object.keys(parts.chipObjects||{}).forEach(k=>removedComponents.delete('chip:'+k));}
    if(step>0)step--;apply();
  });
  $('tearReset').addEventListener('click',()=>{clear();$('labRepairStatus').textContent='已完成重装：机身外壳、显示屏与内部组件恢复原位。';$('tearStepTitle').textContent='准备拆机';$('tearStepCount').textContent='0 / 10';$('tearProgressFill').style.width='0%';$('tearPrev').disabled=true;$('tearNext').disabled=false;$('tearNext').textContent='开始拆机';});
  const canvas=document.querySelector('#stage canvas'), ray=new T.Raycaster(), pointer=new T.Vector2();
  function componentOf(obj){
    while(obj){if(obj.userData&&obj.userData.component)return obj.userData.component;obj=obj.parent;}
    return null;
  }
  if(canvas)canvas.addEventListener('pointerup',ev=>{
    if(knifeMode&&current&&scene&&window.__cam){
      const r=canvas.getBoundingClientRect();pointer.x=((ev.clientX-r.left)/r.width)*2-1;pointer.y=-((ev.clientY-r.top)/r.height)*2+1;
      ray.setFromCamera(pointer,window.__cam);
      current.model.root.updateMatrixWorld(true);window.__cam.updateMatrixWorld(true);
      const hits=ray.intersectObject(current.model.root,true).filter(h=>{let o=h.object;while(o&&o!==current.model.root){if(!o.visible)return false;o=o.parent;}return !knifeGroup||!knifeGroup.getObjectById(h.object.id);});
      if(hits.length){cutAt(hits[0]);return;}
    }
    if(burnMode&&lighterLit&&current&&scene&&window.__cam){
      const r=canvas.getBoundingClientRect();pointer.x=((ev.clientX-r.left)/r.width)*2-1;pointer.y=-((ev.clientY-r.top)/r.height)*2+1;
      ray.setFromCamera(pointer,window.__cam);
      const targets=[...screenMeshes,...scene.children.filter(o=>o!==lighterGroup)];
      const hits=ray.intersectObjects(targets,true).filter(h=>!lighterGroup||!lighterGroup.getObjectById(h.object.id));
      if(hits.length){burnAt(hits[0]);return;}
    }
    if(ev.button!==0||!current||current!==window.museum.current||!scene||!scene.visible||!window.__cam)return;
    const r=canvas.getBoundingClientRect();pointer.x=((ev.clientX-r.left)/r.width)*2-1;pointer.y=-((ev.clientY-r.top)/r.height)*2+1;
    window.__cam.updateMatrixWorld(true);current.model.root.updateMatrixWorld(true);
    ray.setFromCamera(pointer,window.__cam);
    if(step===1||(step===5&&removedShield.size<4)){
      const active=step===1?screws:parts.shieldScrews,removed=step===1?removedBottom:removedShield;
      // Exclude already removed screw groups from raycasting; Three.js can still
      // intersect descendants of an invisible group, which otherwise masks the next screw.
      const available=active.filter((obj,i)=>!removed.has(i)&&obj.visible);
      const hits=ray.intersectObjects(available,true);
      const candidate=hits.map(h=>{let owner=h.object;while(owner&&!available.includes(owner))owner=owner.parent;return {object:h.object,idx:active.indexOf(owner)};}).find(x=>x.idx>=0&&!removed.has(x.idx));
      if(!candidate)return;
      removed.add(candidate.idx);active[candidate.idx].visible=false;apply();return;
    }
    const hits=ray.intersectObject(current.model.root,true).filter(h=>{let o=h.object;while(o&&o!==current.model.root){if(!o.visible)return false;o=o.parent;}return true;});
    const allowed={3:['screenFlex'],5:['shield'],6:['batteryFlex'],7:['battery'],8:['board','camera'],9:['speaker','taptic','port'],10:Object.keys(parts.chipObjects||{}).map(k=>'chip:'+k)}[step]||[];
    const keys=hits.map(h=>componentOf(h.object));
    const key=keys.find(k=>allowed.includes(k)&&!removedComponents.has(k));
    if(!key)return;
    if(key==='shield'&&removedShield.size<4){$('labRepairStatus').textContent='请先拆完屏蔽板的四颗固定螺丝。';return;}
    removedComponents.add(key);
    if(key.startsWith('chip:')){
      const chipKey=key.slice(5),chip=parts.chipObjects[chipKey];
      if(chip&&chip.parent){scene.attach(chip);chip.position.x+=current.d.dims[1]*.62;chip.position.z+=9+Object.keys(parts.chipObjects).indexOf(chipKey)*.8;chip.rotation.y=.18;}
      $('labRepairStatus').textContent='已取出：'+(chip?.userData.chipKind||'芯片')+' · '+(chip?.userData.chipLabel||''); 
    }
    apply();
  });
  $('tearKnifeToggle')?.addEventListener('click',()=>{
    if(!current||current!==window.museum.current)build(window.museum.current);
    if(!current)return;
    if(knifeGroup?.visible){knifeGroup.visible=false;knifeMode=false;$('tearKnifeMode').disabled=true;$('tearKnifeReset').disabled=true;$('tearKnifeToggle').textContent='取出菜刀';$('tearKnifeMode').textContent='切割模式：关闭';setKnifeStatus('菜刀已收起。');return;}
    buildKnife();knifeGroup.visible=true;$('tearKnifeMode').disabled=false;$('tearKnifeReset').disabled=cutMarks.length===0;$('tearKnifeToggle').textContent='收起菜刀';setKnifeStatus('3D 菜刀已取出。开启切割模式后，点击手机表面或组件留下切痕。');
  });
  $('tearKnifeMode')?.addEventListener('click',()=>{
    if(!knifeGroup?.visible)return;
    knifeMode=!knifeMode;$('tearKnifeMode').textContent='切割模式：'+(knifeMode?'开启':'关闭');
    setKnifeStatus(knifeMode?'切割模式已开启：点击手机屏幕、后盖或内部组件添加局部切痕。':'切割模式已关闭。');
  });
  function disposeCutObject(g){
    if(!g)return;if(g.parent)g.parent.remove(g);
    g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m?.dispose());}});
  }
  function repairKnifeCuts(){
    // Reverse order is essential: a fragment may itself have been cut again.
    for(let i=cutHistory.length-1;i>=0;i--){
      const rec=cutHistory[i];disposeCutObject(rec.a);disposeCutObject(rec.b);
      if(rec.parent&&rec.original){rec.original.visible=true;rec.parent.add(rec.original);}
    }
    cutHistory=[];cutMarks=[];
    $('tearKnifeReset').disabled=true;setKnifeStatus('菜刀切割修复完成：所有切割片段已合并，还原为切割前的原始网格。');
  }
  $('tearKnifeReset')?.addEventListener('click',repairKnifeCuts);
  $('tearKnifeRepair')?.addEventListener('click',()=>{
    repairKnifeCuts();knifeMode=false;
    if(knifeGroup){knifeGroup.visible=true;knifeGroup.rotation.set(0,0,0);knifeGroup.position.set(current.d.dims[1]*.78,-current.d.dims[0]*.1,13);}
    $('tearKnifeMode').textContent='切割模式：关闭';$('tearKnifeMode').disabled=!knifeGroup?.visible;
    setKnifeStatus('菜刀已检修，切割网格也已全部修复，可以重新使用。');
  });
  function repairBurns(){
    burnHistory.forEach(rec=>{
      if(rec.mark?.parent)rec.mark.parent.remove(rec.mark);
      rec.mark?.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
      if(rec.target){if(rec.hadOwn)rec.target.userData.burned=rec.previous;else delete rec.target.userData.burned;}
    });
    burnHistory=[];burnEffects=[];
    setLighterStatus('烧灼修复完成：已清除所有焦痕，并恢复屏幕与配件原有状态。');
  }
  $('tearLighterRepair')?.addEventListener('click',()=>{
    repairBurns();lighterLit=false;burnMode=false;lighterOpen=false;
    if(lighterFlame)lighterFlame.visible=false;
    if(lighterGroup?.userData.cap){lighterGroup.userData.cap.rotation.set(0,0,0);}
    $('tearLighterOpen').textContent='打开打火机后盖';$('tearLighterIgnite').textContent='点火';
    $('tearLighterMode').textContent='烧灼模式：关闭';$('tearLighterMode').disabled=true;
    setLighterStatus('打火机已熄火、合盖并完成检修；手机烧灼痕迹已修复。');
  });
  $('tearLighterToggle')?.addEventListener('click',()=>{
    if(!current||current!==window.museum.current)build(window.museum.current);
    if(!current)return;
    if(lighterGroup?.visible){
      lighterGroup.visible=false;lighterLit=false;burnMode=false;
      if(lighterFlame)lighterFlame.visible=false;
      $('tearLighterOpen').disabled=true;$('tearLighterIgnite').disabled=true;$('tearLighterMode').disabled=true;
      $('tearLighterToggle').textContent='取出打火机';setLighterStatus('打火机已收起。');return;
    }
    setLighter();$('tearLighterOpen').disabled=false;$('tearLighterIgnite').disabled=false;
    $('tearLighterMode').disabled=true;$('tearLighterToggle').textContent='收起打火机';
  });
  $('tearLighterOpen')?.addEventListener('click',()=>{
    if(!lighterGroup)return;
    lighterOpen=!lighterOpen;const cap=lighterGroup.userData.cap;
    cap.rotation.x=lighterOpen?-1.05:0;cap.rotation.z=lighterOpen?-.18:0;
    $('tearLighterOpen').textContent=lighterOpen?'合上打火机后盖':'打开打火机后盖';
    setLighterStatus(lighterOpen?'打火机上盖已打开，可看到内部火石轮与棉芯结构。':'打火机上盖已合上。');
  });
  $('tearLighterIgnite')?.addEventListener('click',()=>{
    if(!lighterGroup)return;
    if(!lighterOpen){setLighterStatus('请先打开打火机上盖，再进行点火演示。');return;}
    lighterLit=!lighterLit;lighterFlame.visible=lighterLit;
    $('tearLighterIgnite').textContent=lighterLit?'熄火':'点火';
    $('tearLighterMode').disabled=!lighterLit;
    if(!lighterLit){burnMode=false;$('tearLighterMode').textContent='烧灼模式：关闭';}
    setLighterStatus(lighterLit?'已点燃虚拟火焰。点击“烧灼模式”后，再点击屏幕或配件进行虚拟烧灼。':'虚拟火焰已熄灭。');
  });
  $('tearLighterMode')?.addEventListener('click',()=>{
    if(!lighterLit)return;
    burnMode=!burnMode;$('tearLighterMode').textContent='烧灼模式：'+(burnMode?'开启':'关闭');
    setLighterStatus(burnMode?'烧灼模式已开启：点击屏幕或内部配件，生成局部烧灼痕迹。':'烧灼模式已关闭。');
  });
  $('tearLighterToggle')?.addEventListener('dblclick',()=>{
    if(lighterGroup)lighterGroup.visible=false;lighterLit=false;burnMode=false;
    if(lighterFlame)lighterFlame.visible=false;
    $('tearLighterOpen').disabled=true;$('tearLighterIgnite').disabled=true;$('tearLighterMode').disabled=true;
    $('tearLighterToggle').textContent='取出打火机';setLighterStatus('打火机已收起。');
  });
  // Build the service assembly only when the repair tab is opened.
  document.querySelector('[data-lab-tab=repair]').addEventListener('click',()=>{if(!current||current!==window.museum.current){clear();build(window.museum.current);apply();}});
  let last=null;function watch(){const e=window.museum.current;if(e!==last){if(current)clear();last=e;}requestAnimationFrame(watch);}requestAnimationFrame(watch);
  window.__teardown={
    reset:clear,
    cutAt,
    cutCount(){return cutHistory.length;},
    showKnife(show){
      if(!current||!scene)return false;
      if(!knifeGroup)buildKnife();
      if(!knifeGroup)return false;
      knifeGroup.visible=!!show;knifeMode=!!show;return true;
    },
    moveKnife(dx,dy){
      if(!knifeGroup)return false;
      const W=current?.d?.dims?.[1]||70,H=current?.d?.dims?.[0]||145;
      knifeGroup.position.x=Math.max(-W*.55,Math.min(W*.9,knifeGroup.position.x+dx*W*.07));
      knifeGroup.position.y=Math.max(-H*.48,Math.min(H*.48,knifeGroup.position.y+dy*H*.07));
      return true;
    },
    slashKnife(){
      if(!knifeGroup||!knifeGroup.visible||!current)return false;
      const start=knifeGroup.rotation.z,begin=performance.now(),duration=420;
      const animate=now=>{
        const t=Math.min(1,(now-begin)/duration);
        knifeGroup.rotation.z=start- Math.sin(Math.PI*t)*1.35;
        if(t<1)requestAnimationFrame(animate);else knifeGroup.rotation.z=start;
      };requestAnimationFrame(animate);
      return true;
    },
    getKnifePosition(){return knifeGroup?knifeGroup.position.clone():null;}
  };
})();