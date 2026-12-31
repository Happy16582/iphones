(() => {
  const T=window.THREE, canvas=document.querySelector('#stage canvas');
  if(!T||!canvas)return;
  const $=id=>document.getElementById(id);
  const state={owner:null,mode:null,progress:0,display:null,screen:null,touch:[],touchTiles:[],touchGroup:null,camera:[],cameraOriginal:[],screenWidth:0,screenHeight:0,back:null,backOriginalVisible:true,mouse:false,cursor:{x:0,y:0},cracks:null,originalScreenVisible:true};
  const ray=new T.Raycaster(),ndc=new T.Vector2();
  const cursor=document.createElement('div');cursor.className='tear-virtual-cursor';cursor.textContent='➤';cursor.hidden=true;document.body.appendChild(cursor);
  const device=()=>window.museum?.current;
  const status=s=>{if($('tearLayerStatus'))$('tearLayerStatus').textContent=s;};
  const getScreen=()=>device()?.model?.screen||null;
  function screenDimensions(e,screen=e?.model?.screen){
    const params=screen?.geometry?.parameters||{};
    let sw=e?.model?.sw||params.width,sh=e?.model?.sh||params.height;
    if(!(sw>0&&sh>0)){
      const pts=e?.d?.display?.pts||[e?.os?.W||320,e?.os?.H||480],ratio=pts[0]/Math.max(1,pts[1]),diagonal=(e?.d?.display?.inch||6)*25.4;
      sw=diagonal*ratio/Math.hypot(ratio,1);sh=diagonal/Math.hypot(ratio,1);
    }
    return {sw,sh};
  }
  function cleanupOwner(){if(state.owner&&state.owner!==device())reset(false);}
  function layerMesh(src,color,opacity=1){
    const m=new T.Mesh(src.geometry.clone(),new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity>=1}));
    m.position.copy(src.position);m.quaternion.copy(src.quaternion);m.scale.copy(src.scale);m.renderOrder=(src.renderOrder||0)+3;return m;
  }
  function ensure(){
    const e=device();if(!e?.model)return false;
    if(state.owner===e)return true;
    reset(false);state.owner=e;
    const screen=getScreen();
    if(screen){
      const dimensions=screenDimensions(e,screen);state.screenWidth=dimensions.sw;state.screenHeight=dimensions.sh;
      state.display=layerMesh(screen,'#ffffff',1);state.display.name='Peelable white display coating';e.model.root.add(state.display);state.display.position.z+=.075;state.display.visible=false;
      state.screen=layerMesh(screen,'#9ba3ad',.22);state.screen.name='Peelable screen glass';e.model.root.add(state.screen);state.screen.position.z+=.11;state.screen.visible=false;
      state.touchGroup=new T.Group();state.touchGroup.name='Peelable capacitive touch layer';e.model.root.add(state.touchGroup);
      for(let i=0;i<16;i++){
        const col=i%4,row=Math.floor(i/4),tile=new T.Mesh(
          new T.PlaneGeometry(state.screenWidth/4,state.screenHeight/4),
          new T.MeshBasicMaterial({color:'#77cfff',transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false})
        );
        tile.name='Touch layer tile '+(i+1);tile.position.set(-state.screenWidth/2+(col+.5)*state.screenWidth/4,screen.position.y+state.screenHeight/2-(row+.5)*state.screenHeight/4,screen.position.z+.13);
        tile.renderOrder=(screen.renderOrder||0)+4;tile.visible=false;state.touchGroup.add(tile);state.touchTiles.push(tile);
      }
    }
    const back=e.model.backPlate;
    if(back){state.backOriginalVisible=back.visible;state.back=layerMesh(back,'#8b929a',.2);state.back.name='Peelable rear cover film';e.model.root.add(state.back);state.back.position.z-=.08;state.back.visible=false;}
    state.originalScreenVisible=screen?screen.visible:true;
    return true;
  }
  function reset(update=true){
    const e=state.owner;
    [state.display,state.screen,state.back].forEach(o=>{if(o?.parent)o.parent.remove(o);if(o?.geometry)o.geometry.dispose();if(o?.material)o.material.dispose();});
    if(state.cracks){state.cracks.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});if(state.cracks.parent)state.cracks.parent.remove(state.cracks);}
    if(state.touchGroup){state.touchGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});if(state.touchGroup.parent)state.touchGroup.parent.remove(state.touchGroup);}
    if(e?.model?.screen)e.model.screen.visible=true;
    if(e?.model?.backPlate)e.model.backPlate.visible=state.backOriginalVisible;
    state.cameraOriginal.forEach(([o,m])=>{if(o){if(o.material&&o.material!==m){const list=Array.isArray(o.material)?o.material:[o.material];list.forEach(mat=>mat?.dispose());}o.material=m;}});
    if(e?.os){e.os.cameraLensRemoved=false;e.os.dirtyOff=true;e.os.lastDraw=-1;}
    window.__tearAllMouseActive=false;cursor.hidden=true;state.owner=null;state.mode=null;state.progress=0;state.display=null;state.screen=null;state.screenWidth=0;state.screenHeight=0;state.touchGroup=null;state.touchTiles=[];state.back=null;state.camera=[];state.cameraOriginal=[];state.cracks=null;state.touch=[];state.mouse=false;
    window.__tearAllTouchDisabled=null;
    if(update){status('所有层已恢复：显示、屏幕、触摸、摄像头镜片和后盖回到完整状态。');$('tearMouseToggle').textContent='鼠标：关闭';$('tearLayerProgress').style.width='0%';document.querySelectorAll('[data-tear-layer]').forEach(b=>b.classList.remove('active'));}
  }
  function makeCracks(){
    if(state.cracks)return;
    const e=device(),s=getScreen();if(!e||!s)return;
    const group=new T.Group();group.name='Progressive screen cracks';group.position.copy(s.position);group.position.z+=.16;e.model.root.add(group);
    const {sw:w,sh:h}=screenDimensions(e,s);
    const mat=new T.LineBasicMaterial({color:'#dce8f5',transparent:true,opacity:.9});
    for(let n=0;n<18;n++){
      const x=(Math.sin(n*12.37)*.42)*w,y=(Math.cos(n*7.11)*.42)*h;
      const pts=[new T.Vector3(x,y,0)];
      let px=x,py=y;
      for(let j=0;j<5;j++){px+=(Math.sin(n*4+j*9.1))*.12*w;py+=(Math.cos(n*3+j*5.7))*.1*h;pts.push(new T.Vector3(px,py,0));}
      group.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),mat));
    }
    state.cracks=group;
  }
  function applyProgress(){
    const e=device();if(!e||!ensure())return;
    const p=state.progress,screen=getScreen();
    state.touchTiles.forEach((tile,i)=>{tile.visible=state.mode==='touch'&&i>=Math.ceil(p/100*16);});
    $('tearLayerProgress').style.width=p+'%';
    if(state.display)state.display.visible=state.mode==='display'&&p>0;
    if(state.screen){state.screen.visible=state.mode==='screen'&&p<100;if(state.mode==='screen'){const remain=Math.max(.001,1-p/100);state.screen.scale.y=remain;state.screen.position.y=(screen?.position.y||0)-(1-remain)*(state.screenHeight||e.d.dims[0]*.7)*.5;}}
    if(state.back)state.back.visible=state.mode==='back'&&p<100;
    if(state.mode==='display'&&state.display){
      state.display.visible=p>0;state.display.scale.y=Math.max(.001,p/100);state.display.position.y=(screen?.position.y||0)+(1-state.display.scale.y)*(state.screenHeight||e.d.dims[0]*.7)*.5;
      status(p>=100?'显示层已完全剥离：显示层下方呈白色，但系统仍在运行，触摸操作仍然有效。':'显示层剥离 '+p+'%：已剥离区域逐渐露出白色底层，系统仍可继续操作。');
    }else if(state.mode==='screen'&&screen){
      if(p>=25)makeCracks();
      if(state.cracks)state.cracks.children.forEach((line,i)=>{line.visible=p>=25+i%5*12;});
      if(p>=100){screen.visible=false;if(state.screen)state.screen.visible=false;if(state.cracks)state.cracks.visible=false;}
      status(p>=100?'屏幕玻璃已碎裂并取下：显示面板已暴露，系统仍运行但没有实体屏幕。':'屏幕撕除 '+p+'%：裂纹正在逐渐增多。');
    }else if(state.mode==='touch'){
      const count=Math.ceil(p/100*16),w=e.os.W,h=e.os.H;
      state.touch=Array.from({length:count},(_,i)=>({x:(i%4)*w/4,y:Math.floor(i/4)*h/4,w:w/4,h:h/4}));
      state.touchTiles.forEach((tile,i)=>{tile.visible=state.mode==='touch'&&i>=count;});
      window.__tearAllTouchDisabled=(model,mesh,pt)=>model===e.model&&state.mode==='touch'&&state.touch.some(r=>pt&&pt.x>=r.x&&pt.x<=r.x+r.w&&pt.y>=r.y&&pt.y<=r.y+r.h);
      status('触摸层已剥离 '+p+'%：灰色区域无法触摸；开启鼠标后可用右键点击、按住拖动，滚轮滚动。');
    }else if(state.mode==='camera'){
      const cams=[];e.model.root.traverse(o=>{if(o.isMesh&&/camera|lens|镜头|摄像/i.test((o.name||'')+' '+(o.userData?.part||'')))cams.push(o);});
      state.camera=cams;
      cams.forEach((o,i)=>{if(!state.cameraOriginal.some(x=>x[0]===o))state.cameraOriginal.push([o,o.material]);if(o.material&&!state.cameraOriginal.some(x=>x[0]===o&&x[1]===o.material)){const previous=Array.isArray(o.material)?o.material:[o.material];previous.forEach(mat=>mat?.dispose());}const dark=new T.MeshBasicMaterial({color:'#000000',transparent:true,opacity:Math.max(.12,p/100)});o.material=dark;});
      status('摄像头镜片已剥离 '+p+'%：镜头逐渐变黑，达到 100% 后相机画面为黑色。');
      if(p>=100)e.os.cameraLensRemoved=true;else e.os.cameraLensRemoved=false;
      e.os.dirtyOff=true;e.os.lastDraw=-1;
    }else if(state.mode==='back'&&state.back){
      state.back.visible=p<100;state.back.position.z=(e.model.backPlate?.position.z||0)-.08-p*.04;
      if(p>=100&&e.model.backPlate)e.model.backPlate.visible=false;
      status(p>=100?'后盖已完全取下：内部结构暴露。':'后盖剥离 '+p+'%：后盖逐渐翘起并离开机身。');
    }
    if(state.mouse)drawMouse();
  }
  function screenCoords(ev){
    const e=device(),screen=e?.model?.screen;
    if(!e||!screen||!window.__cam)return null;
    const rect=canvas.getBoundingClientRect();
    ndc.set(((ev.clientX-rect.left)/rect.width)*2-1,-((ev.clientY-rect.top)/rect.height)*2+1);
    window.__cam.updateMatrixWorld(true);screen.updateMatrixWorld(true);
    ray.setFromCamera(ndc,window.__cam);
    const inv=screen.matrixWorld.clone().invert(),local=ray.ray.clone().applyMatrix4(inv);
    if(Math.abs(local.direction.z)<1e-7)return null;
    const distance=-local.origin.z/local.direction.z;
    if(distance<0)return null;
    const p=local.origin.clone().addScaledVector(local.direction,distance);
    const {sw,sh}=screenDimensions(e,screen),u=(p.x+sw/2)/sw,v=(p.y+sh/2)/sh;
    if(u<0||u>1||v<0||v>1)return null;
    return {x:u*e.os.W,y:(1-v)*e.os.H};
  }
  function drawMouse(){
    const e=device();if(!e||!state.mouse)return;
    e.os.dirtyOff=true;e.os.lastDraw=-1;
  }
  document.querySelectorAll('[data-tear-layer]').forEach(btn=>btn.addEventListener('click',()=>{
    if(!ensure())return;
    state.mode=btn.dataset.tearLayer;state.progress=0;
    document.querySelectorAll('[data-tear-layer]').forEach(b=>b.classList.toggle('active',b===btn));
    if(state.mode==='touch')window.__tearAllTouchDisabled=()=>false;
    applyProgress();
    status('已选择'+btn.textContent+'。点击「继续撕开」逐步剥离。');
  }));
  $('tearLayerPull')?.addEventListener('click',()=>{
    if(!ensure()||!state.mode){status('请先选择要撕掉的层。');return;}
    state.progress=Math.min(100,state.progress+10);applyProgress();
  });
  $('tearLayerReset')?.addEventListener('click',()=>reset(true));
  $('tearMouseToggle')?.addEventListener('click',()=>{
    if(!ensure())return;state.mouse=!state.mouse;window.__tearAllMouseActive=state.mouse;cursor.hidden=!state.mouse;$('tearMouseToggle').textContent='鼠标：'+(state.mouse?'开启':'关闭');
    status(state.mouse?'鼠标已开启：右键点击模拟触摸；按住右键并移动模拟滑动；左键退出当前软件；滚轮模拟页面滚动。':'鼠标已关闭。');
  });
  canvas.addEventListener('contextmenu',ev=>{if(state.mouse){ev.preventDefault();}});
  canvas.addEventListener('pointerdown',ev=>{
    if(!state.mouse||!device()||!state.owner)return;
    cursor.style.left=ev.clientX+'px';cursor.style.top=ev.clientY+'px';
    if(ev.button===0){const e=device();if(e.os.state==='app')e.os.go('home');else e.os.go('home');ev.preventDefault();return;}
    if(ev.button===2){ev.preventDefault();const pt=screenCoords(ev);if(!pt)return;device().os.pointer('down',pt.x,pt.y);state.cursor=pt;}
  },true);
  canvas.addEventListener('pointermove',ev=>{
    if(!state.mouse)return;cursor.style.left=ev.clientX+'px';cursor.style.top=ev.clientY+'px';if(!ev.buttons||!(ev.buttons&2))return;
    const pt=screenCoords(ev);if(!pt)return;
    device().os.pointer('move',pt.x,pt.y);state.cursor=pt;
  },true);
  canvas.addEventListener('pointerup',ev=>{
    if(!state.mouse||ev.button!==2)return;
    const pt=screenCoords(ev)||state.cursor;
    device().os.pointer('up',pt.x,pt.y);
  },true);
  canvas.addEventListener('wheel',ev=>{if(!state.mouse)return;ev.preventDefault();const e=device(),pt=screenCoords(ev);if(!pt)return;e.os.pointer('down',pt.x,pt.y);e.os.pointer('move',pt.x,pt.y-(ev.deltaY>0?80:-80));e.os.pointer('up',pt.x,pt.y-(ev.deltaY>0?80:-80));},{capture:true,passive:false});
  const obs=new MutationObserver(()=>cleanupOwner());obs.observe(document.body,{attributes:true,attributeFilter:['class']});
  state.screenCoords=screenCoords;window.__tearAllReset=()=>reset(true);window.__tearAllState=state;
})();