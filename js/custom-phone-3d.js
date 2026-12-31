/* 3D custom-phone preview. Uses the museum's Three.js renderer stack and PhoneOS canvas. */
(() => {
'use strict';
const T=window.THREE;
if(!T)return;
const instances=new WeakMap();
function roundedShape(w,h,r){
 const x=-w/2,y=-h/2,s=new T.Shape();
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function makeSystemCanvas(d){
 const c=document.createElement('canvas');c.width=720;c.height=1440;const x=c.getContext('2d');
 const wall=d.wallpaperData&&d.wallpaper==='photo'?null:d.wallpaper==='solid'?d.wallColor:d.wallpaper==='purple'?'#513078':d.wallpaper==='black'?'#050608':d.wallpaper==='museum'?(window.PHONES.find(p=>p.id===d.wallpaperDevice)?.colors?.[0]?.back||'#304d75'):'#254d80';
 if(wall){const g=x.createLinearGradient(0,0,720,1440);g.addColorStop(0,wall);g.addColorStop(1,'#080c18');x.fillStyle=g;x.fillRect(0,0,720,1440);}else{const im=new Image();im.src=d.wallpaperData;try{x.drawImage(im,0,0,720,1440)}catch{ x.fillStyle='#18233c';x.fillRect(0,0,720,1440);}}
 const chosen=String(d.system||'').replace(/^museum:/,'');
 const customSystem=chosen.startsWith('custom:')?(window.PhoneStudio?.systems||[]).find(x=>x.id===chosen.slice(7)):null;const device=customSystem?(window.PHONES||[]).find(p=>p.id===customSystem.baseDeviceId):(window.PHONES||[]).find(p=>String(p.os||p.osv||'')===chosen);
 if(device&&window.PhoneOS){try{const os=new window.PhoneOS(device);if(device.nativeAndroid)os.setAndroidMode(device.androidVersion);os.state='home';os.dirtyOff=true;os.lastDraw=-1;os.draw();x.drawImage(os.cv,0,0,720,1440);os.texture?.dispose?.();return c;}catch(e){}}
 x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,720,1440);x.fillStyle='#fff';x.font='bold 34px system-ui';x.fillText(chosen||'自定义系统',42,100);x.font='72px system-ui';x.fillText('9:41',42,260);x.font='28px system-ui';x.fillText('系统桌面预览',42,320);return c;
}
function mount(host,d){
 if(!host)return;
 let old=instances.get(host);if(old){old.dispose();instances.delete(host);}
 const scene=new T.Scene();scene.background=new T.Color('#090c12');
 const camera=new T.PerspectiveCamera(32,1,.01,10000);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 host.innerHTML='';host.append(renderer.domElement);renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none;border-radius:16px;';
 const controls=new T.OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.enablePan=false;
 scene.add(new T.HemisphereLight(0xffffff,0x202638,1.25));
 const key=new T.DirectionalLight(0xffffff,2.1);key.position.set(3,4,5);scene.add(key);
 const rim=new T.DirectionalLight(0x8aaeff,1.2);rim.position.set(-4,1,-4);scene.add(rim);
 const group=new T.Group();scene.add(group);
 const width=Math.max(.001,Number(d.width)||72)/1000,height=Math.max(.001,Number(d.height)||155)/1000,thick=Math.max(.0001,Number(d.thickness)||8.5)/1000;
 const radius=Math.max(0,Number(d.radius)||24)/1000,bezel=Math.max(0,Number(d.bezel)||2)/1000;
 const appearanceDevice=(window.PHONES||[]).find(p=>p.id===d.appearanceDeviceId);const fold=!!d.fold,nonFullExtra=d.screenType==='nonfull'?width*.085:0,screenW=Math.max(.0001,width-2*bezel),screenH=Math.max(.0001,height-2*bezel-2*nonFullExtra);
 const frameColor=d.activeColor||d.colors?.[0]||'#303b50';
 const bodyMat=new T.MeshPhysicalMaterial({color:frameColor,metalness:.78,roughness:.24,clearcoat:1,clearcoatRoughness:.16});
 const backMat=new T.MeshPhysicalMaterial({color:frameColor,metalness:.28,roughness:.19,clearcoat:1});
 const glassMat=new T.MeshPhysicalMaterial({color:'#07090e',metalness:.16,roughness:.08,clearcoat:1,clearcoatRoughness:.04});
 const body=new T.Mesh(new T.ExtrudeGeometry(roundedShape(width,height,Math.min(radius,width*.48,height*.48)),{depth:thick,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:Math.min(.00065,thick*.12),bevelThickness:Math.min(.00065,thick*.12),curveSegments:16}),bodyMat);body.position.z=-thick/2;group.add(body);
 const back=new T.Mesh(new T.ShapeGeometry(roundedShape(width-.001,height-.001,Math.max(0,radius-.0005)),32),backMat);back.position.z=thick/2+.0001;group.add(back);
 const screenCanvas=makeSystemCanvas(d),customSystem=String(d.system||'').startsWith('custom:')?(window.PhoneStudio?.systems||[]).find(x=>x.id===String(d.system).slice(7)):null,systemDevice=customSystem?(window.PHONES||[]).find(p=>p.id===customSystem.baseDeviceId):(window.PHONES||[]).find(p=>String(p.os||p.osv||'')===String(d.system||'').replace(/^museum:/,''));let liveOS=null;if(systemDevice&&window.PhoneOS){try{liveOS=new window.PhoneOS(systemDevice);if(systemDevice.nativeAndroid)liveOS.setAndroidMode(systemDevice.androidVersion);liveOS.state='home';liveOS.dirtyOff=true;liveOS.lastDraw=-1;liveOS.draw();}catch(e){liveOS=null;}}const screenTexture=new T.CanvasTexture(liveOS?.cv||screenCanvas);screenTexture.encoding=T.sRGBEncoding;screenTexture.anisotropy=4;
 const screen=new T.Mesh(new T.PlaneGeometry(screenW,screenH),new T.MeshBasicMaterial({map:screenTexture,side:T.DoubleSide}));screen.position.z=-thick/2-.0008;group.add(screen);
 const bezelMat=new T.MeshStandardMaterial({color:'#090b10',metalness:.2,roughness:.28});
 const screenFrame=new T.Mesh(new T.ShapeGeometry(roundedShape(screenW+.0006,screenH+.0006,Math.max(.0002,radius*.78)),24),bezelMat);screenFrame.position.z=-thick/2-.00045;group.add(screenFrame);screen.position.z=screenFrame.position.z-.0001;
 const frontCut=new T.Mesh(new T.ShapeGeometry(roundedShape(screenW,screenH,Math.max(.0002,radius*.7)),24),new T.MeshBasicMaterial({color:'#11141a'}));frontCut.position.z=-thick/2-.0003;group.add(frontCut);
 // Rendered display remains a separate interactive-looking screen layer above the glass bezel.
 screen.position.z=frontCut.position.z-.0002;
 const style=d.screenStyle||d.dynamic||'island';
 if(style==='notch'||style==='island'){
  const nw=style==='notch'?screenW*.34:screenW*.19,nh=style==='notch'?Math.min(.008,screenH*.025):Math.min(.0035,screenH*.012);
  const n=new T.Mesh(new T.ShapeGeometry(roundedShape(nw,nh,nw*.18),16),new T.MeshBasicMaterial({color:'#020307'}));n.position.set(0,screenH/2-nh/2,-thick/2-.0014);group.add(n);
 }else if(style==='hole'||style==='punch'){
  const hole=new T.Mesh(new T.CircleGeometry(Math.min(screenW,screenH)*.018,32),new T.MeshBasicMaterial({color:'#020307'}));hole.position.set(0,screenH*.43,-thick/2-.0014);group.add(hole);
 }else if(style==='under'){
  const hole=new T.Mesh(new T.CircleGeometry(Math.min(screenW,screenH)*.016,32),new T.MeshBasicMaterial({color:'#131827',transparent:true,opacity:.5}));hole.position.set(0,screenH*.43,-thick/2-.0014);group.add(hole);
 }
 const lensMat=new T.MeshPhysicalMaterial({color:'#080c18',metalness:.7,roughness:.1,clearcoat:1,iridescence:.8});
 const lensCount=Math.max(1,Math.min(12,Number(d.cameraCount)||2));
 const camX=(Number(d.camX)||14)/100*width-width/2,camY=height/2-(Number(d.camY)||12)/100*height;
 const positions=[];if(appearanceDevice?.rear?.lenses?.length&&appearanceDevice.dims){for(const l of appearanceDevice.rear.lenses.slice(0,lensCount)){positions.push([(Number(l.x)||0)/appearanceDevice.dims[1]*width-width/2,height/2-(Number(l.y)||0)/appearanceDevice.dims[0]*height]);}}if(!positions.length){for(let i=0;i<lensCount;i++){const col=i%3,row=Math.floor(i/3);positions.push([camX+(col-1)*Math.min(.006,width*.09),camY-row*Math.min(.006,width*.09)]);}}
 if(d.ultra){positions.push([width/2-width*(Number(d.ultraX)||24)/100,height/2-height*(Number(d.ultraY)||12)/100]);}
 positions.forEach(([x,y])=>{const r=Math.min(width,height)*.035;const ring=new T.Mesh(new T.CylinderGeometry(r,r,.0008,32),bodyMat);ring.rotation.x=Math.PI/2;ring.position.set(x,y,thick/2+.0007);group.add(ring);const lens=new T.Mesh(new T.CircleGeometry(r*.72,32),lensMat);lens.position.set(x,y,thick/2+.0012);group.add(lens);});
 const logo=d.logo==='none'?'':String(d.brand||'MY PHONE');if(logo){const cv=document.createElement('canvas');cv.width=512;cv.height=128;const cx=cv.getContext('2d');cx.fillStyle='#ffffff';cx.font='bold 48px system-ui';cx.textAlign='center';cx.fillText(logo.slice(0,20),256,78);const tex=new T.CanvasTexture(cv);const mark=new T.Mesh(new T.PlaneGeometry(width*.55,.012),new T.MeshBasicMaterial({map:tex,transparent:true}));mark.position.set(0,-height*.27,thick/2+.001);group.add(mark);}
 if(appearanceDevice?.front?.home){const homeR=Math.min(width,height)*(appearanceDevice.front.home==='square'?.045:.038);const home=new T.Mesh(appearanceDevice.front.home==='square'?new T.BoxGeometry(homeR*2,homeR*2,.001):new T.CircleGeometry(homeR,40),new T.MeshStandardMaterial({color:'#aeb3bc',metalness:.35,roughness:.32}));home.position.set(0,-height*.43,-thick/2-.0015);group.add(home);}
 // Physical side buttons and ports.
 const buttonMat=new T.MeshStandardMaterial({color:'#c4c8d0',metalness:.8,roughness:.25});
 const sideBtn=(y,len=.012)=>{const m=new T.Mesh(new T.BoxGeometry(.0018,len,.0022),buttonMat);m.position.set(width/2+.0008,y,0);group.add(m);};
 if(d.powerButton!==false)sideBtn(height*.28,.014);
 if(d.volumeButtons!==false){sideBtn(height*.12,.022);sideBtn(height*.04,.022);}
 if(d.muteButton)sideBtn(-height*.05,.009);
 if(d.headphoneJack){const jack=new T.Mesh(new T.CylinderGeometry(.0018,.0018,.0018,24),new T.MeshStandardMaterial({color:'#050608',metalness:.35,roughness:.3}));jack.position.set(0,-height/2-.0005,0);group.add(jack);}
 if(d.clickWheel){const wheel=new T.Mesh(new T.TorusGeometry(Math.min(width,height)*.12,.0015,8,64),buttonMat);wheel.position.set(0,-height*.23,-thick/2-.001);group.add(wheel);const center=new T.Mesh(new T.CircleGeometry(Math.min(width,height)*.075,32),buttonMat);center.position.copy(wheel.position);center.position.z-=.0001;group.add(center);}
 if(d.legacyKeys){for(let row=0;row<4;row++)for(let col=0;col<3;col++){const k=new T.Mesh(new T.BoxGeometry(width*.16,.009,.002),buttonMat);k.position.set((col-1)*width*.2,-height*.22-row*.015,-thick/2-.001);group.add(k);}}
 if(d.pcKeys){for(let i=0;i<3;i++){const k=new T.Mesh(new T.BoxGeometry(.006,.012,.002),buttonMat);k.position.set((i-1)*.012,-height*.34,-thick/2-.001);group.add(k);}}
 if(d.fold){const seam=new T.Mesh(new T.BoxGeometry(.0012,height*.94,thick*.9),new T.MeshStandardMaterial({color:'#11151c',metalness:.8}));seam.position.z=0;group.add(seam);}
 const floor=new T.Mesh(new T.CircleGeometry(Math.max(width,height)*1.4,64),new T.MeshBasicMaterial({color:'#0c111b',transparent:true,opacity:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-height*.62;scene.add(floor);
 const target=Math.max(width,height,thick)*1.65;camera.position.set(target*.65,target*.45,-target*2.5);controls.target.set(0,0,0);controls.minDistance=target*.9;controls.maxDistance=target*12;controls.update();
 const raycaster=new T.Raycaster(),pointer=new T.Vector2();let screenPressed=false;function screenPoint(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(screen,false)[0];if(!hit)return null;return {x:Math.max(0,Math.min(liveOS.W-1,Math.round(hit.uv.x*liveOS.W))),y:Math.max(0,Math.min(liveOS.H-1,Math.round((1-hit.uv.y)*liveOS.H)))};}function osPointer(type,e){if(!liveOS)return false;const pt=screenPoint(e);if(!pt)return false;liveOS.pointer(type,pt.x,pt.y);screenTexture.needsUpdate=true;return true;}renderer.domElement.addEventListener('pointerdown',e=>{if(osPointer('down',e)){screenPressed=true;controls.enabled=false;}});renderer.domElement.addEventListener('pointerup',e=>{if(screenPressed){osPointer('up',e);screenPressed=false;controls.enabled=true;screenTexture.needsUpdate=true;}});renderer.domElement.addEventListener('pointercancel',()=>{if(screenPressed){screenPressed=false;controls.enabled=true;}});let raf=0,disposed=false;
 function resize(){if(disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 function loop(now){if(disposed)return;raf=requestAnimationFrame(loop);controls.update();if(liveOS){liveOS.tick?.(now);screenTexture.needsUpdate=true;}renderer.render(scene,camera);}
 loop();
 const api={dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();controls.dispose();liveOS?.destroy?.();scene.traverse(o=>{o.geometry?.dispose?.();if(o.material){for(const v of(Array.isArray(o.material)?o.material:[o.material])){v.map?.dispose?.();v.dispose?.();}}});renderer.dispose();renderer.domElement.remove();}};
 instances.set(host,api);return api;
}
window.CustomPhone3D={mount};
})();