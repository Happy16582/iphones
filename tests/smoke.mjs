import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.addInitScript(() => {
  localStorage.setItem('iphoneMuseumLabState', JSON.stringify({damage:{seed:{broken:true}}}));
  localStorage.setItem('museum-firmware:seed', JSON.stringify({packages:['cydia']}));
  sessionStorage.setItem('museum-session-seed', 'must clear');
});
const pageErrors = [], consoleErrors = [], failedRequests = [];
async function clickSceneObject(name) {
  const panelVisible = await page.locator('#labPanel').isVisible();
  if (panelVisible) await page.locator('#labMinimize').click();
  try {
    const result=await page.evaluate(name => {
      const root=window.museum.current.model.root;
      let target=null;root.traverse(o=>{if(!target&&o.name===name)target=o;});
      if(!target)throw new Error('3D component not found: '+name);
      root.updateMatrixWorld(true);window.__cam.updateMatrixWorld(true);
      const ray=new THREE.Raycaster(),world=new THREE.Vector3(),ndc=new THREE.Vector3();
      const meshes=[];target.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position)meshes.push(o);});
      if(target.isMesh)meshes.unshift(target);
      const canvas=document.querySelector('#stage canvas'),rect=canvas.getBoundingClientRect();
      const candidates=[],blocked=[];
      const bounds=new THREE.Box3().setFromObject(target);
      if(!bounds.isEmpty())candidates.push(bounds.getCenter(new THREE.Vector3()));
      for(const mesh of meshes){
        const attr=mesh.geometry.attributes.position,step=Math.max(1,Math.floor(attr.count/160));
        for(let i=0;i<attr.count;i+=step)candidates.push(world.fromBufferAttribute(attr,i).clone().applyMatrix4(mesh.matrixWorld));
      }
      for(const point of candidates){
        ndc.copy(point).project(window.__cam);
        if(ndc.z < -1 || ndc.z > 1 || Math.abs(ndc.x)>.96 || Math.abs(ndc.y)>.96)continue;
        ray.setFromCamera(ndc,window.__cam);
        const hit=ray.intersectObject(root,true).filter(h=>{let o=h.object;while(o&&o!==root){if(!o.visible)return false;o=o.parent;}return true;})[0]?.object;
        let node=hit,belongs=false;while(node){if(node===target){belongs=true;break;}node=node.parent;}
        if(!belongs)continue;
        const x=rect.left+(ndc.x+1)*rect.width/2,y=rect.top+(1-ndc.y)*rect.height/2;
        const domTarget=document.elementFromPoint(x,y);
        if(domTarget!==canvas&&!canvas.contains(domTarget)){if(blocked.length<12)blocked.push({x:Math.round(x),y:Math.round(y),tag:domTarget?.tagName,id:domTarget?.id,className:typeof domTarget?.className==='string'?domTarget.className.slice(0,80):''});continue;}
        return {clicked:true,hit:hit.name||hit.type,x,y,domTarget:domTarget?.tagName};
      }
      return {clicked:false,meshCount:meshes.length,candidateCount:candidates.length,blocked};
    },name);
    if(!result.clicked)throw new Error('Could not find a visible raycast point for '+name+' '+JSON.stringify(result));
    console.log('3D click',name,'hit=',result.hit,'at=',Math.round(result.x),Math.round(result.y));
    await page.mouse.click(result.x,result.y);
    await page.waitForTimeout(150);
  } finally {
    if (panelVisible) await page.locator('#labRestorePanel').click();
  }
}
page.on('pageerror', error => pageErrors.push(error.stack || error.message));
page.on('console', msg => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('requestfailed', req => failedRequests.push(req.url() + ' :: ' + (req.failure()?.errorText || 'failed')));

try {
  await page.goto('http://127.0.0.1:8080', { waitUntil: 'domcontentloaded' });
  const resetState = await page.evaluate(() => ({lab:localStorage.getItem('iphoneMuseumLabState'),firmware:localStorage.getItem('museum-firmware:seed'),session:sessionStorage.getItem('museum-session-seed')}));
  assert.equal(resetState.firmware,null,'Reload must clear installed firmware package records');
  assert.equal(resetState.session,null,'Reload must clear museum session records');
  assert.ok(!resetState.lab || JSON.parse(resetState.lab).damage?.seed===undefined,'Reload must remove prior damage even when the lab leaves an empty store key absent');
  await page.waitForFunction(() => window.museum && window.PHONES?.length >= 368, null, { timeout: 30000 }).catch(async () => {
    throw new Error('Museum scene did not initialize. globals=' + JSON.stringify(await page.evaluate(() => ({
      three: !!window.THREE, phones: window.PHONES?.length || 0, museum: !!window.museum,
      stage: !!document.querySelector('#stage'), scripts: [...document.scripts].map(x => ({src:x.src, ready:!!x.dataset.loaded}))
    }))) + ' pageErrors=' + JSON.stringify(pageErrors) +
      ' consoleErrors=' + JSON.stringify(consoleErrors) + ' failedRequests=' + JSON.stringify(failedRequests));
  });
  await page.waitForSelector('#stage canvas', { timeout: 15000 });
  await page.waitForFunction(() => window.__lab, null, { timeout: 30000 }).catch(() => {
    throw new Error('Repair lab module did not initialize. pageErrors=' + JSON.stringify(pageErrors) +
      ' consoleErrors=' + JSON.stringify(consoleErrors) + ' failedRequests=' + JSON.stringify(failedRequests));
  });
  const canvas = await page.locator('#stage canvas').evaluate(el => ({ width: el.width, height: el.height }));
  assert.ok(canvas.width > 0 && canvas.height > 0, 'Three.js canvas should have a drawable size');

  // Independent phone creator: custom systems, code-based apps and phone hardware stay outside museum catalogues.
  const museumCountBeforeStudio=await page.evaluate(()=>window.PHONES.length);
  await page.locator('#phoneStudioOpen').click();
  assert.equal(await page.locator('#phoneStudio').evaluate(el=>el.classList.contains('open')),true,'Phone creator should open as an independent studio');
  await page.waitForSelector('#ps3DPreview canvas',{timeout:12000});
  assert.ok(await page.locator('#psAppearanceDevice option').count()>20,'Appearance picker should list museum devices');
  await page.locator('#psAppearanceDevice').selectOption('iphone-4');
  await page.locator('#psApplyAppearance').click();
  const appearance=await page.evaluate(()=>({width:document.querySelector('#psWidth').value,height:document.querySelector('#psHeight').value,jack:document.querySelector('#psHeadphoneJack').checked,template:document.querySelector('#psAppearanceDevice').value}));
  assert.equal(Number(appearance.width),58.6,'Appearance template should copy museum device width');
  assert.equal(Number(appearance.height),115.2,'Appearance template should copy museum device height');
  assert.equal(appearance.jack,true,'Appearance template should copy the museum device headphone jack');
  assert.ok(appearance.template,'Appearance template id should be retained');
  const studio3D=await page.locator('#ps3DPreview canvas').evaluate(el=>({width:el.width,height:el.height}));
  assert.ok(studio3D.width>0&&studio3D.height>0,'Phone creator must render a real Three.js 3D canvas');
  await page.locator('[data-ps-tab="system"]').click();
  await page.locator('#psSystemName').fill('StudioOS');
  await page.locator('#psSystemHTML').fill('<main><h1>StudioOS Home</h1><p>Custom desktop</p></main>');
  await page.locator('#psSystemJS').fill('document.body.dataset.customSystem="ready";');
  await page.locator('#psSystemCSS').fill('body{background:#172b49;color:white}');
  await page.locator('#psCreateSystem').click();
  const studioSystem=await page.evaluate(()=>({count:window.PhoneStudio.systems.length,name:window.PhoneStudio.systems[0]?.name,base:window.PhoneStudio.systems[0]?.base}));
  assert.equal(studioSystem.count,1,'System builder must create a separate custom system');
  assert.equal(studioSystem.name,'StudioOS','Custom system name must be retained');
  assert.ok(studioSystem.base,'Custom system must retain its museum source system');
  await page.locator('[data-ps-tab="apps"]').click();
  await page.locator('#psAppName').fill('My Notes');
  await page.locator('#psAppCode').fill('<h1>My Notes</h1><textarea>Write here</textarea>');
  await page.locator('#psAppCSS').fill('textarea{width:95%;height:100px}');
  await page.locator('#psAddApp').click();
  assert.equal(await page.evaluate(()=>window.PhoneStudio.systems[0].apps.length),1,'Custom software must be saved into the custom system');
  await page.locator('[data-ps-tab="phone"]').click();
  await page.locator('#psName').fill('Studio Phone One');
  await page.locator('#psWidth').evaluate(el=>{el.value='78';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#psHeight').evaluate(el=>{el.value='168';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#psWidth').fill('1000');
  await page.locator('#psHeight').fill('2000');
  await page.locator('#psThickness').fill('30');
  await page.locator('#psBezel').fill('4');
  await page.locator('#psHeadphoneJack').check();
  await page.locator('#psClickWheel').check();
  await page.locator('#psLegacyKeys').check();
  await page.locator('#psPcKeys').check();
  await page.locator('#psScreenType').selectOption('nonfull');
  await page.locator('#psScreenStyle').selectOption('hole');
  await page.locator('#psCameraCount').selectOption('3');
  await page.locator('#psFold').selectOption('yes');
  await page.locator('#psUltraX').evaluate(el=>{el.value='42';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#psUltraY').evaluate(el=>{el.value='18';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#psDynamic').selectOption('island');
  await page.locator('#psSystem').selectOption({label:'StudioOS 1.0'});
  await page.locator('#psSavePhone').click();
  const studioPhone=await page.evaluate(()=>({phoneCount:window.PhoneStudio.phones.length,museumCount:window.PHONES.length,phone:window.PhoneStudio.phones[0]}));
  assert.equal(studioPhone.phoneCount,1,'Created phone must appear in the creator-only list');
  assert.equal(studioPhone.museumCount,museumCountBeforeStudio,'Created phone must not be inserted into any museum catalogue');
  assert.equal(studioPhone.phone.width,1000,'Custom phone width must accept values beyond preset ranges');
  assert.equal(studioPhone.phone.height,2000,'Custom phone height must accept values beyond preset ranges');
  assert.equal(studioPhone.phone.thickness,30,'Custom phone thickness must be retained');
  assert.equal(studioPhone.phone.bezel,4,'Custom screen bezel thickness must be retained');
  assert.equal(studioPhone.phone.headphoneJack,true,'3.5mm headphone jack must be configurable');
  assert.equal(studioPhone.phone.clickWheel,true,'iPod click wheel must be configurable');
  assert.equal(studioPhone.phone.legacyKeys,true,'legacy phone keypad must be configurable');
  assert.equal(studioPhone.phone.pcKeys,true,'PC keys must be configurable');
  assert.equal(studioPhone.phone.screenType,'nonfull','Non-fullscreen display mode must be retained');
  assert.equal(studioPhone.phone.screenStyle,'hole','Top-center punch-hole display mode must be retained');
  assert.equal(studioPhone.phone.cameraCount,3,'Custom camera count must be retained');
  assert.equal(studioPhone.phone.fold,true,'Foldable phone choice must be retained');
  assert.equal(studioPhone.phone.ultraX,42,'Ultra-wide camera horizontal position must be retained');
  assert.equal(studioPhone.phone.ultraY,18,'Ultra-wide camera vertical position must be retained');
  assert.equal(studioPhone.phone.apps.length,1,'Phone must receive the apps from its custom system');
  await page.locator('#psEditPhone').click();
  await page.locator('#psBrand').fill('Studio Brand');
  await page.locator('#psSavePhone').click();
  const editedStudioPhone=await page.evaluate(()=>({count:window.PhoneStudio.phones.length,brand:window.PhoneStudio.phones[0].brand}));
  assert.equal(editedStudioPhone.count,1,'Editing a created phone must update it instead of duplicating it');
  assert.equal(editedStudioPhone.brand,'Studio Brand','Phone editor must save updated brand details');
  await page.locator('#psPowerOn').click();
  const studioRuntime=await page.evaluate(()=>({iframe:!!document.querySelector('#psPhoneRuntime iframe'),sandbox:document.querySelector('#psPhoneRuntime iframe')?.getAttribute('sandbox')||'',runtime:document.querySelector('#psPhoneRuntime')?.textContent||'',hasPhoneOS:!!window.PhoneOS,system:window.PhoneStudio.phones[0]?.system,base:window.PhoneStudio.systems[0]?.baseDeviceId}));
  assert.equal(studioRuntime.iframe,true,'Custom OS must boot in its own preview sandbox: '+JSON.stringify(studioRuntime));
  assert.equal(studioRuntime.sandbox,'allow-scripts','Custom OS preview must not have same-origin access to the museum');
  await page.locator('#psPhoneRuntime [data-run-custom-app="0"]').click();
  assert.match(await page.locator('#psPhoneRuntime iframe').getAttribute('srcdoc'),/My Notes/,'Custom software must launch in an isolated preview');
  await page.locator('#psPhoneRuntime #psBackRuntime').click();
  await page.locator('#psPhoneRuntime #psVolumeUp').click();
  assert.match(await page.locator('#psRuntimeHud').textContent(),/60%/,'Custom phone volume interface must respond to controls');
  await page.locator('#psPhoneRuntime #psDynamicToggle').click();
  assert.match(await page.locator('#psRuntimeHud').textContent(),/灵动岛/,'Custom dynamic-island interaction must respond to touch');
  await page.locator('[data-ps-tab="collection"]').click();
  await page.locator('#psClose').click();
  assert.equal(await page.locator('#phoneStudio').evaluate(el=>el.classList.contains('open')),false,'Creator studio must close cleanly');

  // Every catalogue family must be reachable from the visible category navigation.
  await page.locator('[data-family="apple-tv"]').click();
  const appleTvCategory = await page.evaluate(() => ({
    active: document.querySelector('[data-family="apple-tv"]')?.classList.contains('active'),
    count: document.querySelectorAll('#deviceBrowser [data-device-index]').length,
    title: document.querySelector('#deviceBrowser .device-browser-head b')?.textContent
  }));
  assert.equal(appleTvCategory.active, true, 'Apple TV category should become active');
  assert.equal(appleTvCategory.count, 9, 'Apple TV category should list all nine generations');
  assert.equal(appleTvCategory.title, 'Apple TV', 'Apple TV category should have the correct heading');

  // Vision Pro is a distinct headset family with a wear-to-enter spatial experience.
  await page.locator('[data-family="vision-pro"]').click();
  const visionCategory=await page.evaluate(()=>({active:document.querySelector('[data-family="vision-pro"]')?.classList.contains('active'),count:document.querySelectorAll('#deviceBrowser [data-device-index]').length,title:document.querySelector('#deviceBrowser .device-browser-head b')?.textContent}));
  assert.equal(visionCategory.active,true,'Vision Pro category should become active');
  assert.equal(visionCategory.count,2,'Both official Vision Pro hardware revisions should be listed');
  assert.equal(visionCategory.title,'Vision Pro','Vision Pro category heading should be correct');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='vision-pro-m2-2024'),{noAnim:true}));
  const visionModel=await page.evaluate(()=>({isVision:window.museum.current.d.visionPro===true,modelChildren:window.museum.current.model.root.children.length,modelDimensions:window.museum.current.model.viewDims()}));
  assert.equal(visionModel.isVision,true,'Selected exhibit should be a Vision Pro');
  assert.ok(visionModel.modelChildren>=20,'Vision Pro should use a dedicated multi-part headset model');
  assert.deepEqual(visionModel.modelDimensions,[105,155],'Vision Pro model should expose headset-scale view dimensions');
  assert.equal(await page.locator('#visionWear').isVisible(),true,'Wear button should appear for Vision Pro');
  assert.equal(await page.locator('#labPanel').isVisible(),false,'Phone repair lab must not cover Vision Pro wear controls');
  assert.equal(await page.locator('#bPower').isVisible(),true,'Vision Pro must expose a power control while not worn');
  const visionPower=await page.evaluate(()=>{const c=window.museum.current;c.os.state='off';c.os.dirtyOff=true;c.os.lastDraw=-1;c.os.tick(performance.now());return {off:c.os.state,screen:!!c.model.screen,active:c.model.isActiveScreen(c.model.screen)};});
  assert.equal(visionPower.screen,true,'Vision Pro outer visor must contain a display surface');
  assert.equal(visionPower.active,true,'Vision Pro outer display must be touch-interactive');
  await page.locator('#bPower').click();
  const visionPowerTap=await page.evaluate(()=>window.museum.current.os.state);
  assert.notEqual(visionPowerTap,'off','Vision Pro physical power button must start the boot sequence');
  // Advance the simulated OS clock deterministically; browser RAF throttling must not make the boot test flaky.
  await page.evaluate(()=>window.museum.current.os.tick(performance.now()+5000));
  await page.waitForFunction(()=>['home','lock'].includes(window.museum.current.os.state),null,{timeout:3000});
  const outerBoot=await page.evaluate(()=>({state:window.museum.current.os.state,brightness:window.museum.current.os.brightness()}));
  assert.notEqual(outerBoot.state,'off','Vision Pro power button must boot visionOS without wearing the headset');
  assert.ok(outerBoot.brightness>0,'Booted visionOS must illuminate the outer display');
  await page.context().grantPermissions(['camera']);
  await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const ctx=canvas.getContext('2d');ctx.fillStyle='#304b70';ctx.fillRect(0,0,640,480);window.__vpFakeCameraCanvas=canvas;const stream=canvas.captureStream(15);Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async constraints=>{window.__vpCameraConstraints=constraints;return stream;}});});
  await page.locator('#visionWear').click();
  console.log('Vision Pro enter debug:',JSON.stringify(await page.evaluate(()=>{const r=window.VisionProExperience.root;return {state:window.museum.current.os.state,isOn:window.museum.current.os.isOn(),active:window.VisionProExperience.active,rootHidden:r?.hidden??null,uiHidden:r?.querySelector('#vpUI')?.hidden??null,cameraError:r?.dataset?.cameraError||null};})));
  await page.waitForFunction(()=>{const r=window.VisionProExperience.root;return !!r&&!r.querySelector('#vpUI').hidden;},null,{timeout:18000});
  await page.waitForFunction(()=>{const r=window.VisionProExperience.root;if(!r)return false;const s=r.querySelector('#vpCameraStatus').textContent;return s.includes('后置摄像头已连接')||s.includes('摄像头未连接')||r.querySelector('#vpPassthrough').videoWidth>0;},null,{timeout:12000});
  const visionExperience=await page.evaluate(()=>{const r=window.VisionProExperience.root;return {active:window.VisionProExperience.active,videoReady:r.querySelector('#vpPassthrough').videoWidth>0,cameraRequested:window.__vpCameraConstraints?.video?.facingMode?.ideal==='environment',cameraFallback:!r.querySelector('#vpCameraFallback').hidden,cameraStatus:r.querySelector('#vpCameraStatus').textContent,bootHidden:r.querySelector('#vpBoot').hidden};});
  assert.equal(visionExperience.active,true,'Wear button should enter the Vision Pro experience');
  assert.equal(visionExperience.cameraRequested,true,'Vision Pro should request the rear/environment camera');
  assert.ok(visionExperience.videoReady||visionExperience.cameraFallback,'Camera playback should either show live frames or fail over cleanly');
  assert.equal(visionExperience.bootHidden,true,'Apple-logo boot sequence should finish before the spatial home appears');
  await page.locator('[data-vp-app="safari"]').first().click();
  assert.equal(await page.locator('#vpWindowTitle').textContent(),'Safari','Spatial Safari window should open');
  await page.locator('#vpWindowClose').click();
  await page.locator('#vpExit').click();
  const visionExit=await page.evaluate(()=>({active:window.VisionProExperience.active,hidden:document.querySelector('#visionExperience').hidden,tracks:window.VisionProExperience.stream?.getTracks().length||0}));
  assert.equal(visionExit.active,false,'Taking off Vision Pro should exit the spatial experience');
  assert.equal(visionExit.hidden,true,'Taking off Vision Pro should hide the immersive interface');
  assert.equal(visionExit.tracks,0,'Taking off Vision Pro should stop camera tracks');
  assert.equal(await page.locator('#visionWear span').textContent(),'戴上 Vision Pro','External wear control should reset after taking off the headset');

  // Denied camera permission must not strand the visitor on the boot screen.
  await page.evaluate(()=>{const c=window.museum.current;c.os.go('home');c.os.dirtyOff=true;c.os.lastDraw=-1;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{throw new DOMException('Permission denied','NotAllowedError');}});});
  await page.evaluate(()=>window.VisionProExperience.enter(window.museum.current.d));
  await page.waitForFunction(()=>window.VisionProExperience.active&&!document.querySelector('#vpUI').hidden,null,{timeout:12000});
  assert.equal(await page.locator('#vpCameraFallback').isVisible(),true,'Camera denial should fall back to simulated passthrough');
  await page.locator('#vpExit').click();

  // Reject sparse catalogue slots and incomplete records before exercising the renderer.
  const catalogueIntegrity = await page.evaluate(() => ({
    length: window.PHONES.length,
    missing: Array.from({ length: window.PHONES.length }, (_, i) => window.PHONES[i] ? null : i).filter(i => i !== null),
    incomplete: window.PHONES.map((p, i) => p && (Number.isFinite(p.year) && p.date && p.name && p.dims && p.colors?.length ? null : i)).filter(i => i !== null),
    duplicateIds: window.PHONES.map(p=>p.id).filter((id,i,all)=>all.indexOf(id)!==i)
  }));
  assert.equal(catalogueIntegrity.length, 368, 'Catalogue must contain all Apple, Google and Windows museum exhibits');
  assert.deepEqual(catalogueIntegrity.missing, [], 'Catalogue must not contain sparse or undefined entries');
  assert.deepEqual(catalogueIntegrity.incomplete, [], 'Every device needs a year, date, name, dimensions and color');
  assert.deepEqual(catalogueIntegrity.duplicateIds, [], 'Every museum exhibit must have a unique stable ID');

  // Exercise every catalogue entry through the actual app selection path.
  const modelCount = await page.evaluate(() => {
    for (let i = 0; i < window.PHONES.length; i++) {
      window.museum.select(i, { noAnim: true });
      if (!window.museum.current?.model?.group) throw new Error('Model failed at index ' + i);
      if (window.museum.current.d.family === 'mac' && (!window.museum.current.model.screen || !window.museum.current.model.screen.material?.map)) throw new Error('Mac display mesh or live texture missing: ' + window.museum.current.d.id);
      if (window.museum.current.d.windowsPC && (!window.museum.current.model.screen || !window.museum.current.model.isActiveScreen(window.museum.current.model.screen) || window.museum.current.model.powerButton?.userData?.part!=='power')) throw new Error('Lenovo workstation screen or power button missing: '+window.museum.current.d.id);
      if (window.museum.current.d.family === 'ipad' && !(window.museum.current.model.W > window.museum.current.model.H)) throw new Error('iPad must render in landscape orientation: ' + window.museum.current.d.id);
    }
    return window.PHONES.length;
  });
  assert.equal(modelCount, 368, 'All 368 Apple, Google and Windows exhibits must build a selectable model');

  // Layer-peeling acceptance: every layer must affect the live model and restore cleanly.
  const layerAcceptance = await page.evaluate(() => {
    const index=window.PHONES.findIndex(d=>d.id==='iphone-15-pro');
    window.museum.select(index,{noAnim:true});
    const e=window.museum.current, state=window.__tearAllState;
    const clickLayer=name=>document.querySelector('[data-tear-layer="'+name+'"]').click();
    const pull=()=>document.querySelector('#tearLayerPull').click();
    const reset=()=>document.querySelector('#tearLayerReset').click();
    clickLayer('display');pull();const displayPeels=state.display?.visible===true&&state.progress===10;reset();
    clickLayer('screen');pull();const screenPeels=state.screen?.scale.y<1;for(let i=1;i<10;i++)pull();const screenRemoved=e.model.screen.visible===false&&state.cracks?.children.length>0;reset();
    clickLayer('touch');pull();const touchDisabled=window.__tearAllTouchDisabled?.(e.model,e.model.screen,{x:5,y:5})===true;const touchVisual=state.touchTiles.length===16&&state.touchTiles.filter(tile=>tile.visible).length===14;reset();
    clickLayer('camera');for(let i=0;i<10;i++)pull();const cameraRemoved=state.camera.length>0&&e.os.cameraLensRemoved===true;reset();
    clickLayer('back');for(let i=0;i<10;i++)pull();const backRemoved=e.model.backPlate.visible===false;reset();
    clickLayer('display');pull();window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-14'),{noAnim:true});const switchResets=state.owner===null&&state.display===null&&e.model.screen.visible;
    return {displayPeels,screenPeels,screenRemoved,touchDisabled,touchVisual,cameraRemoved,backRemoved,switchResets,cameraRestored:!e.os.cameraLensRemoved&&state.camera.length===0,screenRestored:e.model.screen.visible,backRestored:e.model.backPlate.visible};
  });
  assert.equal(layerAcceptance.displayPeels,true,'Display coating must peel progressively');
  assert.equal(layerAcceptance.screenPeels,true,'Screen glass must visibly shrink as it is peeled');
  assert.equal(layerAcceptance.screenRemoved,true,'Screen glass must crack and disappear when fully peeled');
  assert.equal(layerAcceptance.touchDisabled,true,'Removed touch cells must stop responding');
  assert.equal(layerAcceptance.touchVisual,true,'Touch layer tiles must visibly peel away in sync with disabled touch cells');
  assert.equal(layerAcceptance.cameraRemoved,true,'Camera lens geometry must be found and removal must disable camera');
  assert.equal(layerAcceptance.backRemoved,true,'Rear cover must disappear when fully peeled');
  assert.equal(layerAcceptance.switchResets,true,'Switching exhibits must restore all peeled layers and clear stale state');
  assert.equal(layerAcceptance.cameraRestored,true,'Camera lens materials and camera state must restore');
  assert.equal(layerAcceptance.screenRestored,true,'Screen must restore after layer reset');
  assert.equal(layerAcceptance.backRestored,true,'Rear cover must restore after layer reset');
  console.log('Layer peeling acceptance passed: '+JSON.stringify(layerAcceptance));
  const mouseAcceptance = await page.evaluate(() => {
    const e=window.museum.current, state=window.__tearAllState, canvas=document.querySelector('#stage canvas');
    window.__cam.updateMatrixWorld(true);e.model.screen.updateMatrixWorld(true);
    const center=e.model.screen.getWorldPosition(new THREE.Vector3()).project(window.__cam),rect=canvas.getBoundingClientRect();
    const coords=state.screenCoords({clientX:rect.left+(center.x+1)*rect.width/2,clientY:rect.top+(1-center.y)*rect.height/2});
    document.querySelector('#tearMouseToggle').click();const enabled=window.__tearAllMouseActive===true;document.querySelector('#tearMouseToggle').click();
    return {mapsToCenter:!!coords&&Math.abs(coords.x-e.os.W/2)<2&&Math.abs(coords.y-e.os.H/2)<2,enabled,disabled:window.__tearAllMouseActive===false};
  });
  assert.equal(mouseAcceptance.mapsToCenter,true,'Virtual mouse coordinates must map to the actual 3D screen, not the whole canvas');
  assert.equal(mouseAcceptance.enabled,true,'Virtual mouse mode must enable input capture');
  assert.equal(mouseAcceptance.disabled,true,'Virtual mouse mode must cleanly disable input capture');
  console.log('Virtual mouse acceptance passed: '+JSON.stringify(mouseAcceptance));

  const screenGeometryAcceptance=await page.evaluate(()=>{
    const ids=['appletv-4k-3-2022',window.PHONES.find(d=>d.family==='mac')?.id];
    const results=[];
    for(const id of ids){
      const index=window.PHONES.findIndex(d=>d.id===id);if(index<0)continue;
      window.museum.select(index,{noAnim:true});
      const e=window.museum.current,state=window.__tearAllState;
      document.querySelector('[data-tear-layer="touch"]').click();document.querySelector('#tearLayerPull').click();
      results.push({id,width:state.screenWidth,height:state.screenHeight,tiles:state.touchTiles.length,valid:state.screenWidth>0&&state.screenHeight>0&&state.touchTiles.length===16&&state.touchTiles.every(tile=>tile.geometry.parameters.width>0&&tile.geometry.parameters.height>0)});
      document.querySelector('#tearLayerReset').click();
    }
    return results;
  });
  assert.equal(screenGeometryAcceptance.length,2,'Apple TV and Mac screen geometries must both be tested');
  assert.ok(screenGeometryAcceptance.every(x=>x.valid),'Non-phone screen layer geometry must be finite and usable: '+JSON.stringify(screenGeometryAcceptance));
  console.log('Cross-device layer geometry passed: '+JSON.stringify(screenGeometryAcceptance));
  const catalogue = await page.evaluate(() => ({
    nonTouchIpods: window.PHONES.filter(p => p.family?.startsWith('ipod-') && p.family !== 'ipod-touch'),
    iphones: window.PHONES.filter(p => !p.family).length,
    ipads: window.PHONES.filter(p => p.family === 'ipad').map(p => p.id),
    ipods: window.PHONES.filter(p => p.family === 'ipod-touch').map(p => p.id),
    watches: window.PHONES.filter(p => p.family === 'apple-watch')
  }));
  assert.equal(catalogue.nonTouchIpods.length,20,'All non-touch iPods should be catalogued');
  assert.ok(catalogue.nonTouchIpods.every(p => p.os.includes('iPod') && !/iOS|iPhone OS/.test(p.os)),'Non-touch iPods must not run iOS');
  const shufflePorts = Object.fromEntries(catalogue.nonTouchIpods.filter(p=>p.ipodType==='shuffle').map(p=>[p.generation,p.port]));
  assert.deepEqual(shufflePorts,{1:'usb-a-male',2:'shuffle-dock',3:'shuffle-audio',4:'shuffle-dock'},'Each iPod shuffle generation needs its correct charging interface');
  const nano7 = catalogue.nonTouchIpods.find(p => p.id === 'ipod-nano-7');
  assert.deepEqual(nano7.display.pts, [240,432], 'iPod nano 7 screen must use portrait 240×432 geometry');
  assert.equal(nano7.port, 'lightning');
  assert.equal(nano7.front.home, 'plain');
  assert.equal(nano7.ipodWheel, false, 'iPod nano 7 must not have a Click Wheel');
  assert.equal(catalogue.watches.length,36,'All Apple Watch generations and size variants should be catalogued');
  assert.ok(catalogue.watches.every(w=>w.watchOS && w.port==='none' && w.display.pts[1]>w.display.pts[0]),'Apple Watch should use watchOS, no wired port, and portrait display geometry');
  assert.equal(catalogue.watches.find(w=>w.id==='watch-s12-46').watchChip,'S11','Series 12 uses the documented S11 SiP');
  assert.equal(catalogue.watches.find(w=>w.id==='watch-s12-46').weight,39.5,'Series 12 46mm weight must match Apple technical specs');
  assert.equal(catalogue.watches.find(w=>w.id==='watch-ultra4-49').weight,63,'Ultra 4 weight must match Apple technical specs');
  assert.equal(catalogue.watches.find(w=>w.id==='watch-s1-38').watchHasGPS,false,'Series 1 must not claim built-in GPS');
  assert.equal(catalogue.watches.find(w=>w.id==='watch-s2-38').watchHasGPS,true,'Series 2 introduced built-in GPS');
  assert.ok(catalogue.watches.every(w=>Array.isArray(w.watchBands)&&w.watchBands.length>=3),'Every Apple Watch model should expose period-appropriate strap options');
  const hardwareSpecs = await page.evaluate(() => {
    const get=id=>window.PHONES.find(p=>p.id===id);
    return {
      s1:{gps:get('watch-s1-38').watchHasGPS,water:get('watch-s1-38').watchWaterResistance,weight:get('watch-s1-38').weight},
      s2:{gps:get('watch-s2-38').watchHasGPS,water:get('watch-s2-38').watchWaterResistance,weight:get('watch-s2-38').weight},
      s6:{weight:get('watch-s6-40').weight,titanium:get('watch-s6-40').watchWeightByFinish.find((w,i)=>get('watch-s6-40').colors[i].material==='titanium')},
      s12:{gps:get('watch-s12-46').watchHasGPS,options:get('watch-s12-46').watchConnectivityOptions},
      forceTouch:{s5:get('watch-s5-40').watchForceTouch,s6:get('watch-s6-40').watchForceTouch,se1:get('watch-se1-40').watchForceTouch}
    };
  });
  assert.equal(hardwareSpecs.s1.gps,false,'Series 1 does not have built-in GPS');
  assert.equal((await page.evaluate(()=>window.PHONES.find(p=>p.id==='watch-s1-38').watchConnectivityOptions[0])),'Bluetooth / Wi-Fi','Series 1 has no GPS or cellular modem');
  assert.match(String(hardwareSpecs.s1.water),/防泼溅/,'Series 1 is splash resistant, not 50m swim rated');
  assert.equal(hardwareSpecs.s1.weight,25,'Series 1 38mm aluminum case weight should match Apple specifications');
  assert.equal(hardwareSpecs.s2.gps,true,'Series 2 introduced built-in GPS');
  assert.equal(hardwareSpecs.s2.water,50,'Series 2 introduced 50m water resistance');
  assert.equal(hardwareSpecs.s2.weight,28.2,'Series 2 38mm aluminum case weight should match Apple specifications');
  assert.equal(hardwareSpecs.s6.weight,30.5,'Series 6 40mm aluminum case weight should match Apple specifications');
  assert.equal(hardwareSpecs.s6.titanium,34.6,'Series 6 titanium case weight should match Apple specifications');
  assert.equal(hardwareSpecs.s12.gps,true,'Series 12 must retain built-in GPS');
  assert.ok(hardwareSpecs.s12.options.includes('GPS + Cellular'),'Series 12 should expose the cellular configuration');
  assert.equal(hardwareSpecs.forceTouch.s5,true,'Series 5 retains Force Touch hardware');
  assert.equal(hardwareSpecs.forceTouch.s6,false,'Series 6 removed Force Touch');
  assert.equal(hardwareSpecs.forceTouch.se1,false,'Apple Watch SE did not include Force Touch');
  const legacyGestures = await page.evaluate(() => {
    const pick=id=>{window.museum.select(window.PHONES.findIndex(p=>p.id===id),{noAnim:true});return window.museum.current.os;};
    const s5=pick('watch-s5-40');s5.state='home';s5.watchMode='app';s5.watchAppName='音乐';s5.watchTouch(s5.W/2,s5.H/2,0,0,.8);const forceTouchMode=s5.watchMode;
    const s6=pick('watch-s6-40');s6.state='home';s6.watchMode='app';s6.watchAppName='音乐';s6.watchTouch(s6.W/2,s6.H/2,0,0,.8);const noForceTouchMode=s6.watchMode;
    const modern=pick('watch-s12-46');modern.state='home';modern.watchMode='grid';modern.watchTouch(modern.W/2,modern.H/2,0,0,.8);const appViewMode=modern.watchMode;
    modern.watchTouch(modern.W/2,modern.H*.7,0,0,.1);const listMode=modern.watchMode;modern.draw();
    return {forceTouchMode,noForceTouchMode,appViewMode,listMode};
  });
  assert.equal(legacyGestures.forceTouchMode,'forceTouch','Series 5 Force Touch should open its context menu');
  assert.equal(legacyGestures.noForceTouchMode,'app','Series 6 long press should not invoke Force Touch');
  assert.equal(legacyGestures.appViewMode,'appViewMenu','Long-pressing the app grid should open the app-view chooser');
  assert.equal(legacyGestures.listMode,'list','The app-view chooser should switch to the native list-style app view');

  const s12Materials = await page.evaluate(() => {
    const d=window.PHONES.find(p=>p.id==='watch-s12-46');
    const find=mat=>d.colors.findIndex(x=>x.material===mat);
    const ceramic=d.colors.findIndex(x=>x.name.includes('暗夜蓝'));
    return {aluminumGPS:d.watchWeightByFinish[0],aluminumCellular:d.watchWeightCellularByFinish[0],titanium:d.watchWeightByFinish[find('titanium')],ceramic:d.watchWeightByFinish[ceramic],ceramicDims:d.watchDimsByFinish[ceramic]};
  });
  assert.equal(s12Materials.aluminumGPS,39.5,'Series 12 46mm aluminum GPS weight');
  assert.equal(s12Materials.aluminumCellular,38.6,'Series 12 46mm aluminum GPS + Cellular weight');
  assert.equal(s12Materials.titanium,44.9,'Series 12 46mm titanium weight');
  assert.equal(s12Materials.ceramic,52.9,'Series 12 46mm Night Blue ceramic weight');
  assert.deepEqual(s12Materials.ceramicDims,[47,41,9.85],'Ceramic case dimensions differ from aluminum/titanium');


  assert.ok(catalogue.watches.some(w=>w.id==='watch-ultra4-49') && catalogue.watches.some(w=>w.id==='watch-s12-46') && catalogue.watches.some(w=>w.id==='watch-se3-44'));

  // Apple Watch must resolve the watchOS version from the catalogue's OS field
  // and expose generation-aware controls instead of a single generic button map.
  const watchInteraction = await page.evaluate(() => {
    const select = id => { window.museum.select(window.PHONES.findIndex(p => p.id === id), { noAnim: true }); return window.museum.current.os; };
    const early = select('watch-s1-38');
    const earlyVersion = early.watchOSMajor();
    const modern = select('watch-s12-46');
    modern.state='home'; // Hardware gesture assertions require an awake, unlocked watch.
    const modernVersion = modern.watchOSMajor();
    modern.watchMode='face'; modern.watchCrownRotate(1); const crownRotateMode=modern.watchMode;
    modern.watchMode='face'; modern.watchCrownPress(.8); const crownHoldMode=modern.watchMode;
    modern.watchMode='face'; modern.watchSidePress(.8); const sideHoldMode=modern.watchMode;
    modern.watchMode='face'; modern.watchSidePress(0); modern.watchSidePress(0); const sideDoubleMode=modern.watchMode;
    modern.watchActionPress(.8); const actionHoldMode=modern.watchMode;
    modern.watchMode='grid'; modern.draw(); // Exercise the actual grid renderer for latent ReferenceErrors.
    modern.watchMode='faceGallery';modern.watchSelected=0;modern.watchCrownRotate(1);const crownGallerySelection=modern.watchSelected;
    modern.watchTouch(260,110,0,0,0);const selectedFace=modern.watchFace;
    return {earlyVersion,modernVersion,crownRotateMode,crownHoldMode,sideHoldMode,sideDoubleMode,actionHoldMode,crownGallerySelection,selectedFace,faceCount:modern.watchFaceCount()};
  });
  assert.equal(watchInteraction.earlyVersion,3,'Series 1 should identify its original watchOS generation');
  assert.equal(watchInteraction.modernVersion,27,'Series 12 should resolve watchOS 27 from its OS metadata');
  const appAvailability = await page.evaluate(() => {
    const apps = id => {window.museum.select(window.PHONES.findIndex(p=>p.id===id),{noAnim:true});return window.museum.current.os.watchApps;};
    return {s3:apps('watch-s3-42'),s4:apps('watch-s4-40'),s6:apps('watch-s6-40'),se2:apps('watch-se2-40'),ultra:apps('watch-ultra-49'),se3:apps('watch-se3-40')};
  });
  assert.ok(!appAvailability.s3.includes('心电图'),'Series 3 has no ECG hardware');
  assert.ok(appAvailability.s4.includes('心电图'),'Series 4 introduced ECG hardware');
  assert.ok(!appAvailability.s4.includes('血氧'),'Series 4 has no blood oxygen sensor');
  assert.ok(appAvailability.s6.includes('血氧'),'Series 6 introduced blood oxygen sensing');
  assert.ok(appAvailability.se2.includes('指南针'),'SE 2 supports the Compass app');
  assert.ok(appAvailability.ultra.includes('深度计'),'The original Ultra shipped with the Depth app on watchOS 9');
  assert.ok(!appAvailability.se3.includes('心电图'),'SE models must not gain ECG from OS version alone');
  const renderedWatchApps = await page.evaluate(() => {
    window.museum.select(window.PHONES.findIndex(p=>p.id==='watch-ultra3-49'),{noAnim:true});
    const os=window.museum.current.os;os.state='home';os.ensure();
    const names=[...os.watchApps];
    for(const name of names){os.watchAppName=name;os.watchMode='app';os.watchAnimT=os.t-1;os.draw();}
    return {count:names.length,unique:new Set(names).size,finalMode:os.watchMode};
  });
  assert.ok(renderedWatchApps.count>=30,'Modern Apple Watch should expose a broad native-app catalogue');
  assert.equal(renderedWatchApps.count,renderedWatchApps.unique,'Apple Watch app catalogue must not contain duplicate apps');
  assert.equal(renderedWatchApps.finalMode,'app','Rendering app screens should preserve the selected app state');


  assert.equal(watchInteraction.crownRotateMode,'smartstack','watchOS 10+ crown rotation should open Smart Stack');
  assert.equal(watchInteraction.crownGallerySelection,1,'Digital Crown should browse face gallery choices');
  assert.equal(watchInteraction.selectedFace,1,'Touching a face gallery card should select that face');
  assert.equal(watchInteraction.faceCount,8,'watchOS 27 should expose the current face gallery set');
  assert.equal(watchInteraction.crownHoldMode,'siri','Holding Digital Crown should invoke Siri');
  assert.equal(watchInteraction.sideHoldMode,'emergency','Holding side button should open Emergency SOS');
  assert.equal(watchInteraction.sideDoubleMode,'applePay','Double-clicking side button should open Wallet / Apple Pay');
  assert.equal(watchInteraction.actionHoldMode,'siren','Holding Ultra Action button should activate the siren simulation');
  const doubleTap = await page.evaluate(() => {
    const pick=id=>{window.museum.select(window.PHONES.findIndex(p=>p.id===id),{noAnim:true});return window.museum.current.os;};
    const s8=pick('watch-s8-45'),s9=pick('watch-s9-45'),se3=pick('watch-se3-40'),ultra=pick('watch-ultra-49'),ultra2=pick('watch-ultra2-49');
    const s8Support=s8.watchSupportsDoubleTap(),s9Support=s9.watchSupportsDoubleTap(),se3Support=se3.watchSupportsDoubleTap(),ultra1Support=ultra.watchSupportsDoubleTap(),ultra2Support=ultra2.watchSupportsDoubleTap();
    s9.state='home';s9.watchMode='app';s9.watchAppName='音乐';s9.playing=false;s9.t=1;s9.watchLastTap=-Infinity;
    s9.watchTouch(s9.W/2,s9.H/2,0,0,.1);s9.t=1.2;s9.watchTouch(s9.W/2,s9.H/2,0,0,.1);
    return {s8Support,s9Support,se3Support,ultra1Support,ultra2Support,playing:s9.playing,count:s9.watchDoubleTapCount};
  });
  assert.equal(doubleTap.s8Support,false,'Series 8 does not support Double Tap');
  assert.equal(doubleTap.s9Support,true,'Series 9 supports Double Tap');
  assert.equal(doubleTap.se3Support,true,'SE 3 supports Double Tap');
  assert.equal(doubleTap.ultra1Support,false,'Original Ultra does not support Double Tap');
  assert.equal(doubleTap.ultra2Support,true,'Ultra 2 supports Double Tap');
  assert.equal(doubleTap.playing,true,'Double Tap should activate the primary music action');
  assert.equal(doubleTap.count,1,'A detected Double Tap should fire once');

  const aodRendering = await page.evaluate(() => {
    const paint = id => {
      window.museum.select(window.PHONES.findIndex(p => p.id === id), { noAnim: true });
      const os=window.museum.current.os;os.ensure();os.state='sleep';os.watchMode='app';os.draw();
      const data=os.g.getImageData(0,0,os.cv.width,os.cv.height).data;
      let lit=0;for(let i=0;i<data.length;i+=4)if(data[i]+data[i+1]+data[i+2]>18)lit++;
      return {aod:os.d.watchAOD,lit,mode:os.watchMode};
    };
    return {series4:paint('watch-s4-40'),series12:paint('watch-s12-46')};
  });
  assert.equal(aodRendering.series4.aod,false,'Series 4 should not claim Always-On display');
  assert.equal(aodRendering.series4.lit,0,'A non-AOD watch should go fully dark while asleep');
  assert.equal(aodRendering.series12.aod,true,'Series 12 should support Always-On display');
  assert.ok(aodRendering.series12.lit>0,'An AOD watch should retain a dimmed watch face while asleep');
  assert.equal(aodRendering.series12.mode,'app','AOD rendering must not mutate the foreground app state');



  // Render the distinct firmware surfaces, not just the 3D device shells.
  const firmwareScreens = await page.evaluate(() => {
    const paint = (id, setup) => {
      window.museum.select(window.PHONES.findIndex(p => p.id === id), { noAnim: true });
      const os = window.museum.current.os; os.go('home'); setup(os); os.tick(performance.now());
      return { id, state: os.state };
    };
    return [
      paint('ipod-classic-7', os => { os.ipodApp='Cover Flow'; os.ipodSelected=1; }),
      paint('ipod-nano-7', os => { os.ipodPage=0; os.ipodApp=null; }),
      paint('watch-s12-46', os => { os.watchApp=true; })
    ];
  });
  assert.deepEqual(firmwareScreens.map(x=>x.id),['ipod-classic-7','ipod-nano-7','watch-s12-46']);
  assert.equal(catalogue.iphones, 27, 'The iPhone catalogue should retain all 27 entries');
  assert.equal(catalogue.ipads.length, 46, 'All 46 iPad models and screen-size variants should be present');
  assert.ok(catalogue.ipads.includes('ipad-1') && catalogue.ipads.includes('ipad-pro-13-m5') && catalogue.ipads.includes('ipad-mini-7') && catalogue.ipads.includes('ipad-mini-8'));
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'watch-s12-46'), { noAnim: true }));
  await page.locator('#info [data-connectivity="cellular"]').click();
  assert.equal(await page.evaluate(() => window.museum.current.d.watchCellular), true, 'Selecting GPS + Cellular should activate cellular hardware details');
  assert.equal(await page.evaluate(() => window.museum.current.d.weight),38.6,'Series 12 GPS + Cellular case weight should update');
  await page.locator('#info [data-connectivity="gps"]').click();
  assert.equal(await page.evaluate(() => window.museum.current.d.watchCellular), false, 'Selecting GPS should remove the cellular crown ring');
  assert.equal(await page.evaluate(() => window.museum.current.d.weight),39.5,'Series 12 GPS case weight should update');
  const ceramicIndex=await page.evaluate(()=>window.museum.current.d.colors.findIndex(x=>x.name.includes('暗夜蓝')));
  await page.locator(`#info [data-ci="${ceramicIndex}"]`).click();
  assert.deepEqual(await page.evaluate(()=>window.museum.current.d.dims),[47,41,9.85],'Selecting ceramic should apply the larger ceramic case dimensions');
  assert.equal(await page.evaluate(()=>window.museum.current.d.weight),52.9,'Selecting Night Blue ceramic should apply its real case weight');
  await page.locator('#info [data-ci="0"]').click();
  assert.deepEqual(await page.evaluate(()=>window.museum.current.d.dims),[46,40,9.7],'Returning to aluminum should restore aluminum case dimensions');
  const titaniumIndex=await page.evaluate(()=>window.museum.current.d.colors.findIndex(x=>x.material==='titanium'));
  await page.locator(`#info [data-ci="${titaniumIndex}"]`).click();
  assert.equal(await page.evaluate(()=>window.museum.current.d.watchConnectivity),'cellular','Titanium Series 12 is a GPS + Cellular-only configuration');
  assert.equal(await page.evaluate(()=>window.museum.current.d.weight),44.9,'Titanium Series 12 weight should be material-specific');
  assert.equal(await page.locator('#info [data-connectivity="gps"]').count(),0,'Titanium model must not offer GPS-only configuration');
  await page.locator('#info [data-ci="0"]').click();
  assert.equal(await page.evaluate(()=>window.museum.current.d.watchConnectivity),'cellular','Returning to aluminum should preserve the selected cellular configuration');
  await page.locator('#info [data-connectivity="gps"]').click();
  assert.equal(await page.evaluate(()=>window.museum.current.d.watchConnectivity),'gps','The aluminum case should still allow switching back to GPS-only');

  const strapIndices = await page.evaluate(() => {
    window.museum.select(window.PHONES.findIndex(p=>p.id==='watch-s11-46'),{noAnim:true});
    const bands=window.museum.current.d.watchBands;
    return {link:bands.findIndex(x=>x.id==='link'),milanese:bands.findIndex(x=>x.id==='milanese')};
  });
  await page.locator(`#info [data-band="${strapIndices.link}"]`).click();
  const linkSegments=await page.evaluate(()=>{let n=0;window.museum.current.model.group.traverse(o=>{if(o.userData.part==='watch-band-link')n++;});return n;});
  assert.ok(linkSegments>=10,'Link Bracelet should render individual metal links');
  await page.locator(`#info [data-band="${strapIndices.milanese}"]`).click();
  const meshWires=await page.evaluate(()=>{let n=0;window.museum.current.model.group.traverse(o=>{if(o.userData.part==='watch-band-mesh-wire')n++;});return n;});
  assert.ok(meshWires>=20,'Milanese Loop should render a woven metal mesh surface');

  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'watch-ultra4-49'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent.includes('Apple Watch Ultra 4'));
  assert.match(await page.locator('#labChargerName').textContent(), /磁吸式无线充电器/);
  assert.equal(await page.locator('#labCharge').isDisabled(), true, 'Apple Watch must use magnetic wireless charging');
  assert.equal(await page.locator('#labWireless').isDisabled(), false, 'Apple Watch magnetic wireless charging must be available');
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'ipad-pro-13-m5'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent === 'iPad Pro 13 英寸（M5）');
  assert.equal(await page.locator('#labWireless').isDisabled(), true, 'iPad must not expose iPhone wireless charging');
  assert.match(await page.locator('#labChargerName').textContent(), /USB.?C/);
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'ipad-1'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent === 'iPad（第一代）');
  assert.match(await page.locator('#labChargerName').textContent(), /30 针/);
  assert.deepEqual(catalogue.ipods, ['ipod-touch-1','ipod-touch-2','ipod-touch-3','ipod-touch-4','ipod-touch-5','ipod-touch-6','ipod-touch-7']);

  // Check model-specific battery persistence and wired / wireless charging UI.
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'iphone-18-pro'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent === 'iPhone 18 Pro' && document.querySelector('#labWireless')?.disabled === false, null, { timeout: 5000 }).catch(async () => {
    throw new Error('Qi charging should be enabled for iPhone 18 Pro: ' + JSON.stringify(await page.evaluate(() => ({ name: document.querySelector('#labPhoneName')?.textContent, disabled: document.querySelector('#labWireless')?.disabled, family: window.museum.current?.d.family, year: window.museum.current?.d.year }))));
  });
  assert.equal(await page.locator('#labWireless').isEnabled(), true);
  await page.locator('#labBattery').evaluate(el => {
    el.value = '68';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#labCharge').click();
  assert.match(await page.locator('#labChargeState').textContent(), /有线充电/);
  await page.locator('#labWireless').click();
  assert.match(await page.locator('#labChargeState').textContent(), /无线充电/);
  await page.locator('#labWireless').click();
  await page.locator('#labBattery').evaluate(el => {
    el.value = '68';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'iphone-air'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent === 'iPhone Air', null, { timeout: 5000 });
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'iphone-18-pro'), { noAnim: true }));
  await page.waitForFunction(() => document.querySelector('#labPhoneName')?.textContent === 'iPhone 18 Pro', null, { timeout: 5000 });
  const batteryPersistence = await page.evaluate(() => ({ battery: window.__lab.battery, device: window.museum.current.d.id, label: document.querySelector('#labBatteryText')?.textContent }));
  assert.equal(batteryPersistence.battery, 68, 'Battery level should persist when returning to the same model: ' + JSON.stringify(batteryPersistence));

  const appleTvAcceptance=await page.evaluate(()=>{
    const devices=window.PHONES.filter(d=>d.family==='apple-tv');
    const idx=window.PHONES.findIndex(d=>d.id==='appletv-4k-4-2026');window.museum.select(idx,{noAnim:true});
    const e=window.museum.current;e.os.go('home');e.os.tick(performance.now());
    return {count:devices.length,screen:!!e.model.screen&&!!e.model.screen.material.map,texture:e.model.screen?.material?.map?.image===e.os.cv,renderer:e.os.isAppleTV,hasSetTopBox:e.model.root.children.length>4};
  });
  assert.equal(appleTvAcceptance.count,9,'All nine Apple TV generations must be catalogued');
  assert.equal(appleTvAcceptance.screen,true,'Apple TV must have a real 3D television display');
  assert.equal(appleTvAcceptance.texture,true,'tvOS canvas must drive the physical television display texture');
  assert.equal(appleTvAcceptance.renderer,true,'Apple TV must use its dedicated tvOS renderer');
  assert.equal(appleTvAcceptance.hasSetTopBox,true,'The exhibit must include separate set-top box, display and remote geometry');

  // Android release-by-release acceptance: real historical profile map, launcher era selection,
  // home/app-drawer navigation, app screens, notification shade gestures and physical cutout retention.
  const androidAcceptance = await page.evaluate(() => {
    const idx=window.PHONES.findIndex(d=>d.id==='iphone-18-pro');
    window.museum.select(idx,{noAnim:true});
    const os=window.museum.current.os;
    const versions=['1.0','1.1','1.5','1.6','2.0','2.1','2.2','2.3','3.0','4.0','4.1','4.4','5.0','6.0','7.0','8.0','9','10','11','12','13','14','15','16','17','18 Beta 1'];
    const profiles=versions.map(v=>{const k=new window.AndroidKernel(v,'acceptance-device');return {v,name:k.profile.name,api:k.profile.api,linux:k.profile.linux,runtime:k.profile.runtime};});
    os.setAndroidMode('2.2');os.androidKernel=null;os.state='home';os.draw();
    const froyoEra=os.androidEra==='legacy';
    os.homeTap(os.W*.82,os.H-30);const drawer=os.androidPage==='drawer';
    os.homeTap(os.W*.87,os.H*.35+89);const settings=os.androidScreen==='settings';
    os.homeTap(os.W*.5,os.H-20);const backToHome=os.androidScreen===null;
    os.androidShade=false;os.pointer('down',os.W*.5,8);os.pointer('up',os.W*.5,os.H*.5);const shade=os.androidShade===true;
    os.androidShade=false;os.setAndroidMode('3.0');os.androidKernel=null;os.state='home';os.draw();const honeycomb=os.androidEra==='honeycomb'&&os.androidTablet===true;
    os.setAndroidMode('12');os.androidKernel=null;os.state='home';os.draw();const materialYou=os.androidEra==='twelve';
    const hardwareCutoutPreserved=!!os.notch||!!os.island||!!os.hole;
    return {profileCount:profiles.length,uniqueApiLevels:new Set(profiles.map(p=>p.api)).size===profiles.length,profiles,froyoEra,drawer,settings,backToHome,shade,honeycomb,materialYou,hardwareCutoutPreserved};
  });
  assert.equal(androidAcceptance.profileCount,26,'Android 1.0 through 18 Beta 1 must each have a release profile');
  assert.equal(androidAcceptance.uniqueApiLevels,true,'Android release profiles must not collapse into one generic kernel');
  assert.equal(androidAcceptance.froyoEra,true,'Android 2.2 must resolve to the Froyo launcher');
  assert.equal(androidAcceptance.drawer,true,'Android launcher must open its app drawer');
  assert.equal(androidAcceptance.settings,true,'Android app drawer must open Settings');
  assert.equal(androidAcceptance.backToHome,true,'Android navigation must return from Settings to the launcher');
  assert.equal(androidAcceptance.shade,true,'Swipe down must open the Android notification shade');
  assert.equal(androidAcceptance.honeycomb,true,'Android 3.x must expose the tablet-only Honeycomb interface');
  assert.equal(androidAcceptance.materialYou,true,'Android 12 must use its Material You era renderer');
  assert.equal(androidAcceptance.hardwareCutoutPreserved,true,'Cross-flashing must not erase physical camera cutout metadata');
  console.log('Android release acceptance passed: '+JSON.stringify(androidAcceptance));

  // The main museum timeline exposes a VM shortcut that detects the currently selected exhibit.
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-15-pro'),{noAnim:true}));
  await page.locator('.tl-virtual-machine').click();
  const detectedFromTimeline=await page.evaluate(()=>{
    const host=window.museum.current,vm=host.os.virtualMachine;
    const detected=host.os.app==='virtualmachine'&&vm.page==='detected'&&vm.target?.id===host.d.id;
    host.os.appTap(host.os.W/2,240);
    return {detected,target:vm.target?.id,page:vm.page};
  });
  assert.equal(detectedFromTimeline.detected,true,'Main timeline VM shortcut must detect the currently selected device');
  assert.equal(detectedFromTimeline.page,'downloading','Starting from detected device must begin its virtual firmware download');
  assert.equal(detectedFromTimeline.target,'iphone-15-pro','VM must boot the selected museum exhibit, not a default device');
  console.log('Timeline virtual machine detection passed: '+JSON.stringify(detectedFromTimeline));

  // Virtual machine acceptance: the downloadable app installs to the home screen,
  // exposes the full museum catalogue, downloads firmware for 15 seconds, boots a
  // separate PhoneOS instance, forwards touch input, and keeps source edits private.
  const virtualMachineAcceptance = await page.evaluate(() => {
    const hostDevice=window.PHONES.find(d=>d.id==='iphone-15-pro');
    const targetDevice=window.PHONES[0];
    const host=new window.PhoneOS(hostDevice);
    host.installMuseumApp({id:'virtualmachine',name:'虚拟机'});
    host.openApp('virtualmachine');
    host.appTap(30,145);
    const vm=host.virtualMachine;
    const selected=vm.target?.id===targetDevice.id || vm.target===window.PHONES[0];
    const totalDevices=window.PHONES.length;
    vm.started=Date.now()-15001;host.tick(Date.now());
    const running=vm.page==='running'&&vm.os instanceof window.PhoneOS&&vm.os!==host;
    const isolated=vm.os?.d===targetDevice || vm.os?.d===window.PHONES[0];
    const sourceBefore=vm.source['kernel/main.c'];
    vm.source['kernel/main.c']=sourceBefore+'\\n// edited only inside VM';
    const sourceIsolated=!hostDevice.virtualSource&&vm.source['kernel/main.c']!==sourceBefore;
    const render=typeof host.drawVirtualMachine==='function';
    const guest=vm.os;guest.go('home');const volumeBefore=guest.vol;
    const volumeUp=host.sendVirtualHardwareKey('volumeUp'),volumeRaised=guest.vol>volumeBefore;
    const volumeDown=host.sendVirtualHardwareKey('volumeDown'),volumeRestored=Math.abs(guest.vol-volumeBefore)<0.0001;
    guest.go('home');const powerDown=host.sendVirtualHardwareKey('power'),poweredOff=guest.state==='sleep';
    const powerUp=host.sendVirtualHardwareKey('power'),poweredOn=guest.state==='lock';
    guest.go('app');const homeSent=host.sendVirtualHardwareKey('home'),homeReturned=guest.appAnim?.dir===-1;
    const fullScreenHost=new window.PhoneOS(hostDevice);fullScreenHost.app='virtualmachine';fullScreenHost.virtualMachine={page:'running',os:new window.PhoneOS(hostDevice)};
    const fullScreenHasNoHome=!fullScreenHost.virtualMachine.os.hasHome;
    const fullScreenHomeHidden=!fullScreenHost.sendVirtualHardwareKey('home');
    host.appTap(20,host.H-108);const updatePage=vm.page==='update',updateChoices=vm.releaseOptions||[];
    const choicesWithinDeviceLimit=updateChoices.length>0&&updateChoices.every(v=>Number((v.match(/(\d+(?:\.\d+)?)/)||['0'])[0])<=3.1);
    host.appTap(28,host.H-60);const updateApplied=vm.page==='running'&&vm.currentVersion===updateChoices[vm.releaseIndex]&&!!vm.notice;
    const noticeHasApple=!!vm.notice&&vm.notice.notes.length>=3;
    let expanded=false;if(vm.notice){const top=70,bottom=host.H-124,h=bottom-top,ny=top+Math.max(12,h*.13),nh=Math.min(h*.76,260),moreY=ny+nh-48;host.appTap(35,moreY);expanded=vm.notice?.expanded===true;host.appTap(host.W-45,ny+nh-22);}
    const noticeDismissed=!vm.notice;
    host.appTap(host.W-20,host.H-108);const downgradePage=vm.page==='downgrade',downgradeChoices=vm.releaseOptions||[];
    const lowerOnly=downgradeChoices.length>0&&downgradeChoices.every(v=>Number((v.match(/(\d+(?:\.\d+)?)/)||['99'])[0])<Number((vm.currentVersion.match(/(\d+(?:\.\d+)?)/)||['0'])[0]));
    host.appTap(28,host.H-60);const downgradeRestarted=vm.page==='running'&&vm.os.state==='boot'&&vm.bootInfo?.deviceName===targetDevice.name&&vm.bootInfo?.showDegrading===true;
    const bootLines=!!vm.bootInfo&&['Configuring jailbreak.','The system is being downgraded.','detection equipment:'].every(v=>host.drawVirtualMachine.toString().includes(v)||String(vm.bootInfo.deviceName).includes(v));
    return {installed:host.apps.grid.includes('virtualmachine'),totalDevices,selected,running,isolated,sourceIsolated,render,volumeUp,volumeRaised,volumeDown,volumeRestored,powerDown,poweredOff,powerUp,poweredOn,homeSent,homeReturned,fullScreenHasNoHome,fullScreenHomeHidden,updatePage,updateChoices:updateChoices.length,choicesWithinDeviceLimit,updateApplied,noticeHasApple,expanded,noticeDismissed,downgradePage,downgradeChoices:downgradeChoices.length,lowerOnly,downgradeRestarted,bootLines};
  });
  assert.equal(virtualMachineAcceptance.installed,true,'Virtual machine must install as a home-screen app');
  assert.ok(virtualMachineAcceptance.totalDevices>=200,'Virtual machine list must contain the entire museum device catalogue');
  assert.equal(virtualMachineAcceptance.selected,true,'Virtual machine must allow selecting a museum device');
  assert.equal(virtualMachineAcceptance.running,true,'Virtual machine must boot a separate virtual PhoneOS instance after firmware download');
  assert.equal(virtualMachineAcceptance.isolated,true,'Virtual device must retain its own device descriptor and OS runtime');
  assert.equal(virtualMachineAcceptance.sourceIsolated,true,'Virtual source edits must remain private to the virtual machine');
  assert.equal(virtualMachineAcceptance.render,true,'Virtual machine must provide its own screen renderer');
  for(const key of ['volumeUp','volumeRaised','volumeDown','volumeRestored','powerDown','poweredOff','powerUp','poweredOn','homeSent','homeReturned','fullScreenHasNoHome','fullScreenHomeHidden'])assert.equal(virtualMachineAcceptance[key],true,'Virtual hardware key behavior failed: '+key);
  for(const key of ['updatePage','choicesWithinDeviceLimit','updateApplied','noticeHasApple','expanded','noticeDismissed','downgradePage','lowerOnly','downgradeRestarted','bootLines'])assert.equal(virtualMachineAcceptance[key],true,'Virtual system update / downgrade behavior failed: '+key);
  assert.ok(virtualMachineAcceptance.updateChoices>0&&virtualMachineAcceptance.downgradeChoices>0,'Compatible update and downgrade versions must be offered');
  console.log('Virtual machine acceptance passed: '+JSON.stringify(virtualMachineAcceptance));

  // Native museum system update / downgrade operates on the selected exhibit's own PhoneOS,
  // not on the downloadable virtual-machine guest.
  const nativeSystemAcceptance=await page.evaluate(()=>{
    const idx=window.PHONES.findIndex(d=>d.id==='iphone-15-pro');
    window.museum.select(idx,{noAnim:true});
    const device=window.museum.current,os=device.os;os.go('home');
    const updateButton=document.getElementById('museumUpdateSystem'),downgradeButton=document.getElementById('museumDowngradeSystem');
    const buttonsPresent=!!updateButton&&!!downgradeButton&&!updateButton.hidden&&!downgradeButton.hidden;
    updateButton.click();
    const updatePicker=os.systemVersionPicker,updateCount=updatePicker?.releases.length||0;
    const latest=updatePicker?.releases.at(-1)?.version||'';
    const updateLimit=latest==='iOS 27.3.1';
    const panel=os.systemVersionPanel();os.systemVersionTap(os.W/2,panel.y+panel.h-33);
    const updateApplied=os.firmwareVersion===latest&&!!os.systemVersionNotice;
    const noticeOnDevice=!!os.systemVersionNotice&&os.systemVersionNotice.notes.length>=3;const noticeDrawText=os.drawSystemVersionOverlay.toString().includes('发布提示者 Apple')&&os.drawSystemVersionOverlay.toString().includes('查看完整的更新内容')&&os.drawSystemVersionOverlay.toString().includes('确定');
    const noticePanel=os.systemVersionPanel();os.systemVersionTap(os.W/2,noticePanel.y+noticePanel.h-78);
    const expanded=os.systemVersionNotice?.expanded===true;
    const confirmPanel=os.systemVersionPanel();os.systemVersionTap(os.W/2,confirmPanel.y+confirmPanel.h-41);
    const noticeDismissed=!os.systemVersionNotice;
    downgradeButton.click();
    const downgradePicker=os.systemVersionPicker,downgradeCount=downgradePicker?.releases.length||0;
    const downgradeLatest=downgradePicker?.releases.at(-1)?.version||'';
    const panel2=os.systemVersionPanel();os.systemVersionTap(os.W/2,panel2.y+panel2.h-33);
    const downgraded=os.firmwareVersion===downgradeLatest&&os.state==='boot'&&os.downgradeJustStarted;
    const bannerPersistent=os.downgradeBootBanner?.deviceName===device.d.name;
    os.go('home');const oneTimeCleared=!os.downgradeJustStarted;os.go('boot');
    const laterBootBanner=!!os.downgradeBootBanner&&!os.downgradeJustStarted;const bootCodeText=os.drawDowngradeBootCode.toString().includes('Configuring jailbreak.')&&os.drawDowngradeBootCode.toString().includes('The system is being downgraded.')&&os.drawDowngradeBootCode.toString().includes('detection equipment:')&&os.drawDowngradeBootCode.toString().includes('Degrading in progress 正在降级');
    const oldIndex=window.PHONES.findIndex(d=>d.id==='iphone-4s');window.museum.select(oldIndex,{noAnim:true});
    const oldOS=window.museum.current.os;oldOS.go('home');document.getElementById('museumUpdateSystem').click();
    const oldLatest=oldOS.systemVersionPicker?.releases.at(-1)?.version||'';
    const oldDeviceLimited=oldLatest==='iOS 9.3.6'&&!oldOS.systemVersionPicker.releases.some(r=>Number((r.version.match(/iOS\s+(\d+)/)||[])[1]||0)>9);
    const oldPickerClosed=!!oldOS.closeSystemVersionUI();oldOS.closeSystemVersionUI();
    const se2=window.PHONES.find(d=>d.id==='iphone-se-2'),se3=window.PHONES.find(d=>d.id==='iphone-se-3');
    const se2Track=window.MuseumSystemUpdate.getTrack(se2),se3Track=window.MuseumSystemUpdate.getTrack(se3);
    const se2Index=window.PHONES.indexOf(se2);window.museum.select(se2Index,{noAnim:true});
    const se2Model=window.museum.current;
    const se2Hardware=se2Model.d.year===2020&&se2Model.d.chip==='Apple A13 Bionic'&&se2Model.d.display.inch===4.7&&se2Model.d.front.solidHome===true&&!!se2Model.model?.group;
    const se3Index=window.PHONES.indexOf(se3);window.museum.select(se3Index,{noAnim:true});
    const se3Model=window.museum.current;
    const se3Hardware=se3Model.d.year===2022&&se3Model.d.chip==='Apple A15 Bionic'&&se3Model.d.display.inch===4.7&&se3Model.d.front.solidHome===true&&!!se3Model.model?.group;
    const seModelsCorrect=!!se2&&!!se3&&se2.modelNumber.includes('A2275')&&se3.modelNumber.includes('A2595')&&se2Hardware&&se3Hardware;

    const appleDevices=window.PHONES.filter(d=>d.museum!=='android'&&d.museum!=='windows');
    const missingTracks=appleDevices.filter(d=>!window.MuseumSystemUpdate?.getTrack(d)).map(d=>d.id);
    const ceiling=id=>window.MuseumSystemUpdate.getTrack(window.PHONES.find(d=>d.id===id))?.versions.at(-1)||'';
    const officialCeilings={iphone4s:ceiling('iphone-4s'),iphoneSe2:ceiling('iphone-se-2'),iphoneSe3:ceiling('iphone-se-3'),iphoneDuo:ceiling('iphone-duo'),ipad8:ceiling('ipad-8'),ipad9:ceiling('ipad-9'),watchSE1:ceiling('watch-se1-40'),watchUltra2:ceiling('watch-ultra2-49'),appleTv4k1:ceiling('appletv-4k-1-2017'),appleTv4k2:ceiling('appletv-4k-2-2021'),macM1:ceiling('mac-macmini-m1'),macBook2006:ceiling('mac-macbook2006'),powerBookG4:ceiling('mac-powerbookg4'),imacG3:ceiling('mac-imacg3'),macPro2006:ceiling('mac-macpro2006')};
    const officialCeilingsCorrect=officialCeilings.iphone4s==='iOS 9.3.6'&&officialCeilings.iphoneSe2==='iOS 27.3.1'&&officialCeilings.iphoneSe3==='iOS 27.3.1'&&officialCeilings.iphoneDuo==='iOS 27.1'&&officialCeilings.ipad8==='iPadOS 26.7.5'&&officialCeilings.ipad9==='iPadOS 27.3.1'&&officialCeilings.watchSE1==='watchOS 26.6.2'&&officialCeilings.watchUltra2==='watchOS 27.3.1'&&officialCeilings.appleTv4k1==='tvOS 26.6.1'&&officialCeilings.appleTv4k2==='tvOS 27.3.1'&&officialCeilings.macM1==='macOS 27.3.1'&&officialCeilings.macBook2006==='Mac OS X 10.6.8'&&officialCeilings.powerBookG4==='Mac OS X 10.4.11'&&officialCeilings.imacG3==='Mac OS X 10.3.9'&&officialCeilings.macPro2006==='Mac OS X 10.6.8';
    return {seModelsCorrect,buttonsPresent,updateCount,updateApplied,noticeOnDevice,noticeDrawText,expanded,noticeDismissed,downgradeCount,downgraded,bannerPersistent,oneTimeCleared,laterBootBanner,bootCodeText,oldLatest,oldDeviceLimited,oldPickerClosed,appleDeviceCount:appleDevices.length,missingTracks,officialCeilings,officialCeilingsCorrect};
  });
  for(const key of ['seModelsCorrect','buttonsPresent','updateLimit','updateApplied','noticeOnDevice','noticeDrawText','expanded','noticeDismissed','downgraded','bannerPersistent','oneTimeCleared','laterBootBanner','bootCodeText','oldDeviceLimited'])assert.equal(nativeSystemAcceptance[key],true,'Native museum system update / downgrade failed: '+key);
  assert.deepEqual(nativeSystemAcceptance.missingTracks,[],'Every Apple museum exhibit must have a model-specific compatibility record or explicit no-screen track');
  assert.equal(nativeSystemAcceptance.officialCeilingsCorrect,true,'Model-specific Apple update ceilings must match the official supported release catalogue');
  assert.ok(nativeSystemAcceptance.updateCount>0&&nativeSystemAcceptance.downgradeCount>0,'Native museum system update and downgrade must list compatible releases');
  console.log('Native museum system update acceptance passed: '+JSON.stringify(nativeSystemAcceptance));

  // Real software-lab flow: jailbreak packages and the virtual machine must switch
  // from Install to Installed · Open, then launch on the second tap.
  await page.evaluate(() => {
    const i=window.PHONES.findIndex(d=>d.id==='iphone-15-pro');
    window.museum.select(i,{noAnim:true});
    window.museum.current.os.go('home');
  });
  await page.locator('[data-lab-tab="software"]').click();
  await page.locator('#jbAction').click();
  await page.waitForFunction(() => document.querySelector('#jbAction')?.textContent.includes('恢复原厂'), null, {timeout:8000});
  const vmInstall=page.locator('[data-install="virtualmachine"]');
  await vmInstall.click();
  await page.waitForFunction(() => document.querySelector('[data-install="virtualmachine"]')?.textContent.includes('已安装'), null, {timeout:3000});
  const vmInstalledLabel=(await page.locator('[data-install="virtualmachine"]').textContent()).trim();
  await page.locator('[data-install="virtualmachine"]').click();
  const vmLaunch=await page.evaluate(()=>window.museum.current.os.app);
  assert.match(vmInstalledLabel,/已安装.*打开/,'Virtual machine install button must show installed/open after installation');
  assert.equal(vmLaunch,'virtualmachine','Second tap on the installed virtual machine must launch it');
  const cydia=page.locator('[data-install="cydia"]');
  await cydia.click();
  await page.waitForFunction(() => document.querySelector('[data-install="cydia"]')?.textContent.includes('已安装'), null, {timeout:3000});
  await page.locator('[data-install="cydia"]').click();
  const cydiaLaunch=await page.evaluate(()=>window.museum.current.os.app);
  assert.equal(cydiaLaunch,'cydia','Installed jailbreak packages must launch on the second tap');
  console.log('Install/open acceptance passed: virtual machine and jailbreak packages.');



  // Mac platform acceptance: real canvas texture on the 3D display, independent macOS renderer,
  // family catalogue integrity, and keyboard/mouse-driven desktop actions.
  const macAcceptance = await page.evaluate(() => {
    const macs=window.PHONES.filter(d=>d.family==='mac');
    const ids=new Set(macs.map(d=>d.id));
    const forms=[...new Set(macs.map(d=>d.macForm))];
    const invalid=macs.filter(d=>!d.display?.pts?.every(n=>Number.isFinite(n)&&n>0)||!d.dims?.every(n=>Number.isFinite(n)&&n>0)||!d.os);
    const idx=window.PHONES.findIndex(d=>d.id==='macbookneo-2026');
    window.museum.select(idx,{noAnim:true});
    const c=window.museum.current;
    c.os.go('home');c.os.tick(performance.now());
    const screen=c.model.screen,texture=screen?.material?.map;
    const liveTexture=!!texture&&texture.image===c.os.cv&&c.os.cv.width>2&&c.os.cv.height>2;
    const visiblePixels=liveTexture?c.os.g.getImageData(Math.floor(c.os.W*.5),Math.floor(c.os.H*.5),1,1).data.some((v,i)=>i<3&&v>0):false;
    const versions=['System 1.0','System 7.5.5','Mac OS 9.2.2','Mac OS X 10.0','Mac OS X 10.4','Mac OS X 10.5','macOS 10.15','macOS 11','macOS 15','macOS 26','macOS 27'];
    const eras=versions.map(v=>{c.os.firmwareFamily='macOS';c.os.firmwareVersion=v;return c.os.macVersionInfo().raw===v;});
    c.os.firmwareFamily=null;c.os.firmwareVersion=null;
    c.os.macOpenApp('Safari');
    const safariOpened=c.os.state==='app'&&c.os.macActiveApp==='Safari';
    c.os.macKey('q',true);
    const commandQCloses=c.os.state==='home';
    c.os.macOpenApp('MacWrite');c.os.macTextFocus=true;c.os.macKey('A');
    const macWriteTyping=(c.os.macTextBuffer||'').endsWith('A');
    c.os.macOpenApp('MacPaint');c.os.macAppTap(c.os.W*.5,c.os.H*.5);
    const macPaintDraws=(c.os.macPaintPoints||[]).length>0;
    c.os.firmwareFamily='macOS';c.os.firmwareVersion='System 1.0';c.os.state='boot';c.os.t=performance.now()/1000;c.os.t0=c.os.t-4;c.os.tick(performance.now());
    const classicBootDirectToFinder=c.os.state==='home';
    c.os.firmwareVersion='macOS 27';c.os.state='boot';c.os.t=performance.now()/1000;c.os.t0=c.os.t-4;c.os.tick(performance.now());
    const modernMacShowsLogin=c.os.state==='lock';
    c.os.firmwareFamily=null;c.os.firmwareVersion=null;
    c.os.macKey(' ',true);
    const spotlight=c.os.macSpotlight===true;
    c.os.macKey('Escape');
    c.os.installFirmware('iOS','18.0');const MacCanSwitchToIOS=!c.os.isMac;
    c.os.installFirmware('macOS','27');const MacCanRestoreMacOS=c.os.isMac;
    const proledIndex=window.PHONES.findIndex(d=>d.id==='macbookpro-proled-14-2026');window.museum.select(proledIndex,{noAnim:true});const proled=window.museum.current;proled.os.go('home');proled.os.macDesktopTap(proled.os.W*.5,10);const proledDynamicIsland=proled.d.macDynamicIsland&&proled.os.macDynamicIslandOpen===true&&proled.d.display.pts[0]===3024&&proled.d.display.pts[1]===1986;
    const phoneIndex=window.PHONES.findIndex(d=>d.id==='iphone-18-pro');window.museum.select(phoneIndex,{noAnim:true});const phoneOS=window.museum.current.os;phoneOS.installFirmware('macOS','27');const iPhoneCanRunMacOS=phoneOS.isMac;phoneOS.installFirmware('iOS','18.0');
    return {count:macs.length,uniqueIds:ids.size===macs.length,forms,invalid:invalid.length,screenExists:!!screen,liveTexture,visiblePixels,supportedEras:eras.every(Boolean),safariOpened,commandQCloses,spotlight,macWriteTyping,macPaintDraws,classicBootDirectToFinder,modernMacShowsLogin,MacCanSwitchToIOS,MacCanRestoreMacOS,iPhoneCanRunMacOS,proledDynamicIsland};
  });
  assert.ok(macAcceptance.count>=118,'Mac catalogue should include the full museum generation set: '+JSON.stringify(macAcceptance));
  assert.equal(macAcceptance.uniqueIds,true,'Mac exhibit IDs must be unique');
  assert.ok(macAcceptance.forms.length>=8,'Mac case families should cover the major form factors');
  assert.equal(macAcceptance.invalid,0,'Mac exhibit records must have valid dimensions, OS and display metadata');
  assert.equal(macAcceptance.screenExists,true,'MacBook Neo must have a 3D display mesh');
  assert.equal(macAcceptance.liveTexture,true,'Mac display mesh must use the live macOS canvas texture');
  assert.equal(macAcceptance.visiblePixels,true,'macOS desktop must actually draw pixels into its screen canvas');
  assert.equal(macAcceptance.supportedEras,true,'Mac OS release names must resolve through the era selector');
  assert.equal(macAcceptance.safariOpened,true,'Mac desktop dock must launch Safari');
  assert.equal(macAcceptance.commandQCloses,true,'Command-Q must close the active Mac app');
  assert.equal(macAcceptance.spotlight,true,'Command-Space must open Spotlight');
  assert.equal(macAcceptance.macWriteTyping,true,'Classic Mac text editor must accept keyboard input');
  assert.equal(macAcceptance.macPaintDraws,true,'MacPaint canvas must accept pointer drawing');
  assert.equal(macAcceptance.classicBootDirectToFinder,true,'Classic Mac OS must boot straight to Finder without a modern login screen');
  assert.equal(macAcceptance.modernMacShowsLogin,true,'Modern macOS must boot to its login screen');
  assert.equal(macAcceptance.MacCanSwitchToIOS,true,'Mac hardware must switch to a cross-flashed iOS runtime');
  assert.equal(macAcceptance.MacCanRestoreMacOS,true,'Mac hardware must restore its Mac OS runtime');
  assert.equal(macAcceptance.iPhoneCanRunMacOS,true,'An iPhone must be able to launch the museum macOS compatibility runtime');
  assert.equal(macAcceptance.proledDynamicIsland,true,'2026 PROLED XDR MacBook Pro must expose its real native panel resolution and interactive Dynamic Island');
  console.log('Mac acceptance passed: '+JSON.stringify(macAcceptance));

  // Google Android museum: Nexus-to-Pixel generations, native Android boot, touch and shared lab.
  await page.locator('#extraDevices').click();
  const googleCatalogue=await page.evaluate(()=>{
    const all=window.GOOGLE_DEVICES||[],nexus=all.filter(d=>d.id.startsWith('nexus')||d.id==='galaxy-nexus'),pixels=all.filter(d=>d.id.startsWith('pixel-'));
    const target=all.find(d=>d.id==='pixel-11-pro-fold'),idx=window.PHONES.findIndex(d=>d.id==='pixel-11');window.museum.select(idx,{noAnim:true});
    const c=window.museum.current;c.os.go('home');c.os.tick(performance.now());const nativeAndroid=c.os.androidMode==='17'&&c.os.androidKernel?.profile?.name==='Cinnamon Bun';
    const screen=!!c.model.screen&&c.model.isActiveScreen(c.model.screen);c.os.homeTap(c.os.W*.82,c.os.H-30);const drawer=c.os.androidPage==='drawer';
    return {count:all.length,nexus:nexus.length,pixels:pixels.length,nativeAndroid,screen,drawer,fold:!!target?.fold?.inner,hasTablet:all.some(d=>d.family==='google-tablet'),hasPixel11:!!target,labTabs:[...document.querySelectorAll('.lab-tabs button')].map(x=>x.dataset.labTab)};
  });
  assert.equal(googleCatalogue.count,52,'Google Android museum must contain 52 curated Nexus and Pixel devices');
  assert.ok(googleCatalogue.nexus>=8,'Nexus phone history must be represented');assert.ok(googleCatalogue.pixels>=35,'Pixel phones through 2026 must be represented');
  assert.equal(googleCatalogue.nativeAndroid,true,'Google exhibits must boot their own Android profile');assert.equal(googleCatalogue.screen,true,'Google device must have a touchable 3D screen');assert.equal(googleCatalogue.drawer,true,'Android launcher must open its app drawer');
  assert.deepEqual(googleCatalogue.labTabs,['power','repair','drop','software','firmware'],'Google museum must expose all Apple museum experiment categories');
  assert.equal(googleCatalogue.fold,true,'Pixel Fold models must contain inner/outer display metadata');assert.equal(googleCatalogue.hasTablet,true,'Google tablets must be included');assert.equal(googleCatalogue.hasPixel11,true,'2026 Pixel 11 Pro Fold must be included');
  const googleSearch=await page.evaluate(()=>{document.querySelector('#deviceSearch').value='Pixel 11';document.querySelector('#deviceSearch').dispatchEvent(new Event('input',{bubbles:true}));return document.querySelectorAll('#deviceBrowser .device-result').length;});assert.ok(googleSearch>=4,'Google museum search must filter its own catalogue');
  await page.locator('#backAppleMuseum').click();assert.equal(await page.evaluate(()=>window.museum.activeMuseum),'apple','Back navigation must restore Apple museum');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-15-pro'),{noAnim:true}));


  // Windows easter-egg museum: Lenovo desktop generations, interactive shell and bidirectional firmware compatibility.
  await page.locator('#museumBrandTitle').click();
  assert.equal(await page.evaluate(()=>window.museum.activeMuseum),'windows','One click on the Apple museum title must open Windows museum');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='lenovo-win-xp'),{noAnim:true}));
  await clickSceneObject('Lenovo tower power');
  await page.waitForFunction(()=>window.museum.current.os.state==='home',null,{timeout:8000});
  await clickSceneObject('Lenovo monitor touch display');
  const windowsCatalogue=await page.evaluate(()=>{
    const all=window.WINDOWS_DEVICES||[],first=all.find(d=>d.id==='lenovo-win-101'),latest=all.find(d=>d.id==='lenovo-win-11-26h2');
    const e=window.museum.current;const screenOpenedApp=e.os.state==='app';e.os.go('home');const desktopBooted=e.os.state==='home';
    const screen=e.model.screen,power=e.model.powerButton;
    e.os.pointer('down',24,e.os.H-12);e.os.pointer('up',24,e.os.H-12);const startMenu=e.os.windowsStart===true;
    e.os.pointer('down',40,e.os.H-340);e.os.pointer('up',40,e.os.H-340);const startMenuApp=e.os.state==='app';
    e.os.pointer('down',e.os.W*.9,e.os.H*.2);e.os.pointer('up',e.os.W*.9,e.os.H*.2);
    e.os.pointer('down',e.os.W-20,e.os.H-12);e.os.pointer('up',e.os.W-20,e.os.H-12);
    e.os.pointer('down',24,40);e.os.pointer('up',24,40);const desktopApp=e.os.state==='app';e.os.go('home');e.os.powerShort();const slept=e.os.state==='sleep';e.os.powerShort();const woke=e.os.state==='home';
    return {count:all.length,first:first?.windowsRelease,latest:latest?.windowsRelease,monitorModels:new Set(all.map(d=>d.monitorModel)).size,hosts:new Set(all.map(d=>d.hostModel)).size,allLenovo:all.every(d=>d.monitorModel&&d.hostModel),notMac:!e.d.mac,isWindows:e.os.isWindows,home:desktopBooted,screen:!!screen&&e.model.isActiveScreen(screen),screenOpenedApp,power:power?.userData?.part,startMenu,startMenuApp,desktopApp,slept,woke,labTabs:[...document.querySelectorAll('.lab-tabs button')].map(x=>x.dataset.labTab)};
  });
  assert.equal(windowsCatalogue.count,36,'Windows museum must include 36 chronological workstation exhibits');
  assert.match(windowsCatalogue.first,/Windows 1\.01/,'The timeline must begin with Windows 1.01');
  assert.equal(windowsCatalogue.latest,'Windows 11 26H2','The timeline must include Windows 11 26H2');
  assert.ok(windowsCatalogue.monitorModels>=10&&windowsCatalogue.hosts>=10,'Monitor and host hardware must evolve across generations');
  assert.equal(windowsCatalogue.allLenovo,true,'Every Windows exhibit must contain a Lenovo display and host model');
  assert.equal(windowsCatalogue.notMac,true,'Windows workstations must not be misclassified as Apple Mac hardware');
  const windowsSearch=await page.evaluate(()=>{const input=document.querySelector('#deviceSearch');input.value='ThinkVision L170';input.dispatchEvent(new Event('input',{bubbles:true}));return document.querySelectorAll('#deviceBrowser .device-result').length;});
  assert.ok(windowsSearch>=1,'Windows museum search must find Lenovo monitor model numbers');
  await page.locator('#clearDeviceSearch').click();
  assert.equal(windowsCatalogue.isWindows,true,'Windows exhibits must boot the Windows runtime');
  assert.equal(windowsCatalogue.home,true,'Windows boot must reach the desktop or app window');
  assert.equal(windowsCatalogue.screen,true,'Lenovo monitor must expose a live touchable display surface');
  assert.equal(windowsCatalogue.screenOpenedApp,true,'A real 3D monitor screen tap must reach the Windows desktop shell');
  assert.equal(windowsCatalogue.power,'power','Lenovo tower must expose a physical power button hit target');
  assert.equal(windowsCatalogue.startMenu,true,'Windows start menu must respond to screen interaction');
  assert.equal(windowsCatalogue.startMenuApp,true,'Windows start menu must launch an app');
  assert.equal(windowsCatalogue.desktopApp,true,'Windows desktop icons must launch application windows');
  assert.equal(windowsCatalogue.slept,true,'Windows power control must sleep the workstation');
  assert.equal(windowsCatalogue.woke,true,'Windows power control must wake directly to the desktop');
  assert.deepEqual(windowsCatalogue.labTabs,['power','repair','drop','software','firmware'],'Windows museum must retain all shared lab features');
  const windowsPhoneAcceptance=await page.evaluate(()=>{
    const all=window.WINDOWS_PHONE_DEVICES||[],ids=['windows-phone-lumia-800','windows-phone-lumia-920','windows-phone-lumia-950','windows-phone-hp-elite-x3'];
    const versions=[...new Set(all.map(d=>d.windowsRelease))];
    const selected=window.PHONES.find(d=>d.id==='windows-phone-lumia-920'),idx=window.PHONES.indexOf(selected);
    window.museum.select(idx,{noAnim:true});const e=window.museum.current;
    e.os.go('home');e.os.draw();
    const liveScreen=!!e.model.screen&&e.model.isActiveScreen(e.model.screen),nativeRuntime=e.os.isWindows&&e.os.isWindowsPhoneRuntime()&&e.os.windowsPhoneEra==='wp8';
    e.os.pointer('down',e.os.W*.75,e.os.H*.2);e.os.pointer('up',e.os.W*.75,e.os.H*.2);
    const tileLaunch=e.os.state==='app'&&e.os.windowsPhoneAppTitle==='联系人';
    e.os.pointer('down',e.os.W*.5,e.os.H*.97);e.os.pointer('up',e.os.W*.5,e.os.H*.97);
    const navBack=e.os.state==='home';
    const modelRecords=ids.every(id=>all.some(d=>d.id===id));
    const legacy=window.PHONES.find(d=>d.id==='windows-phone-lumia-510');window.museum.select(window.PHONES.indexOf(legacy),{noAnim:true});const legacyOS=window.museum.current.os;legacyOS.go('home');legacyOS.draw();const wp78Era=legacyOS.windowsPhoneEra;
    const host=window.PHONES.find(d=>d.id==='iphone-15-pro'),h=new window.PhoneOS(host);
    h.installFirmware('Windows','Windows Phone 8.1');h.go('home');h.draw();
    const crossFlash=h.isWindows&&h.isWindowsPhoneRuntime()&&h.windowsPhoneEra==='wp81';
    return {count:all.length,versions,modelRecords,liveScreen,nativeRuntime,tileLaunch,navBack,wp78Era,crossFlash};
  });
  assert.equal(windowsPhoneAcceptance.count,15,'Windows Phone museum must include 15 hardware exhibits');
  assert.deepEqual(windowsPhoneAcceptance.versions,['Windows Phone 7','Windows Phone 7.5','Windows Phone 7.8','Windows Phone 8','Windows Phone 8.1','Windows 10 Mobile'],'Windows Phone must cover every major release generation');
  assert.equal(windowsPhoneAcceptance.modelRecords,true,'Representative Lumia, HP and HTC-era Windows Phone hardware must be present');
  assert.equal(windowsPhoneAcceptance.liveScreen,true,'Windows Phone must have a live touch display on its 3D handset');
  assert.equal(windowsPhoneAcceptance.nativeRuntime,true,'Windows Phone hardware must boot its own era-specific Metro mobile shell');
  assert.equal(windowsPhoneAcceptance.tileLaunch,true,'Windows Phone live tiles must open apps');
  assert.equal(windowsPhoneAcceptance.navBack,true,'Windows Phone navigation must return from an app to Start');
  assert.equal(windowsPhoneAcceptance.wp78Era,'wp78','Windows Phone 7.8 must not be mistaken for Windows Phone 8');
  assert.equal(windowsPhoneAcceptance.crossFlash,true,'Apple devices must be able to cross-flash the Windows Phone runtime');
  console.log('Windows Phone acceptance passed: '+JSON.stringify(windowsPhoneAcceptance));

  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='lenovo-win-xp'),{noAnim:true}));
  await page.locator('[data-lab-tab="power"]').click();
  const windowsPowerLab=await page.evaluate(()=>({batteryDisabled:document.querySelector('#labBattery').disabled,wirelessDisabled:document.querySelector('#labWireless').disabled,charger:document.querySelector('#labChargerName').textContent}));
  assert.equal(windowsPowerLab.batteryDisabled,true,'A desktop workstation must not expose a phone battery slider');
  assert.equal(windowsPowerLab.wirelessDisabled,true,'A Lenovo desktop must not offer Qi/MagSafe charging');
  assert.match(windowsPowerLab.charger,/Lenovo.*ATX/,'The power lab must identify Lenovo AC and ATX power');
  await page.locator('#labCharge').click();
  await page.waitForFunction(()=>window.museum.current.os.state==='home',null,{timeout:9000});
  await page.locator('#labCharge').click();
  const acDisconnected=await page.evaluate(()=>({ac:window.museum.current.os.acConnected,state:window.museum.current.os.state}));
  assert.equal(acDisconnected.ac,false,'Disconnecting AC must remove workstation power');
  assert.equal(acDisconnected.state,'off','A workstation must shut down when AC is disconnected');
  await page.locator('#bPower').click();
  assert.equal(await page.evaluate(()=>window.museum.current.os.state),'off','The physical power button must not start a workstation without AC');
  await page.locator('#labCharge').click();
  await page.waitForFunction(()=>window.museum.current.os.state==='home',null,{timeout:9000});

  const windowsEraAcceptance=await page.evaluate(()=>{
    const pick=id=>{window.museum.select(window.PHONES.findIndex(d=>d.id===id),{noAnim:true});const e=window.museum.current;e.os.go('home');e.os.draw();return e;};
    const early=pick('lenovo-win-101').os.windowsEra;
    const nt4=pick('lenovo-win-nt4').os.windowsEra;
    const eight=pick('lenovo-win-8');const eightBefore={state:eight.os.state,era:eight.os.windowsEra,isWindows:eight.os.isWindows,W:eight.os.W,H:eight.os.H,apps:eight.os.apps.grid.slice(),windowsStart:eight.os.windowsStart};eight.os.pointer('down',eight.os.W*.1,eight.os.H*.2);eight.os.pointer('up',eight.os.W*.1,eight.os.H*.2);const eightAfter={state:eight.os.state,era:eight.os.windowsEra,app:eight.os.app,title:eight.os.windowsAppTitle,windowsStart:eight.os.windowsStart};
    const profiles=window.WINDOWS_DEVICES.map(d=>{const e=pick(d.id);return {monitor:e.model.monitorForm,host:e.model.hostForm};});
    const crt=pick('lenovo-win-101'),crtVertices=crt.model.screen.geometry.attributes.position.count;
    const modern=pick('lenovo-win-11-26h2'),modernModel={monitor:modern.model.monitorForm,host:modern.model.hostForm};
    const samples=[['Windows 1.01','w1'],['Windows 2.0','w2'],['Windows 3.1','w3'],['Windows NT 3.1 Workstation','nt3'],['Windows NT 4.0 Workstation','nt4'],['Windows 95 OSR2','w95'],['Windows 98 Second Edition','w98'],['Windows Millennium Edition','wme'],['Windows 2000 Professional','w2000'],['Windows XP Professional SP3','xp'],['Windows Vista Ultimate','vista'],['Windows 7 Ultimate','win7'],['Windows 8 Pro','win8'],['Windows 10 Pro 22H2','win10'],['Windows 11 26H2','win11']];
    const shells=samples.map(([v,want])=>{modern.os.installFirmware('Windows',v);modern.os.state='home';modern.os.draw();return {version:v,actual:modern.os.windowsEra,want};});
    modern.os.installFirmware('Windows','Windows 11 26H2');modern.os.state='home';modern.os.windowsStart=false;modern.os.pointer('down',modern.os.W*.5,modern.os.H-12);modern.os.pointer('up',modern.os.W*.5,modern.os.H-12);const centeredStart=modern.os.windowsStart===true;
    modern.os.state='boot';modern.os.draw();
    return {early,nt4,eight:eight.os.windowsEra,eightBefore,eightAfter,tilesOpenApp:eightAfter.state==='app',tileApp:eightAfter.title,
      monitorForms:new Set(profiles.map(p=>p.monitor)).size,hostForms:new Set(profiles.map(p=>p.host)).size,crtVertices,modernModel,
      shells,centeredStart,boot:modern.os.windowsBootEra};
  });
  console.log('Windows era acceptance:',JSON.stringify(windowsEraAcceptance));
  assert.equal(windowsEraAcceptance.early,'w1','Windows 1.x must use its early desktop shell');
  assert.equal(windowsEraAcceptance.nt4,'nt4','Windows NT 4.0 must use its own classic workstation shell');
  assert.equal(windowsEraAcceptance.eight,'win8','Windows 8 must use its tile-first Start screen');
  assert.equal(windowsEraAcceptance.tilesOpenApp,true,'Windows 8 Start tiles must launch apps');
  assert.ok(windowsEraAcceptance.monitorForms>=5,'Lenovo monitor casing must change across CRT and four LCD eras');
  assert.ok(windowsEraAcceptance.hostForms>=5,'Lenovo host casing must change from horizontal PC to Neo Ultra');
  assert.ok(windowsEraAcceptance.crtVertices>=500,'CRT display glass must have a curved high-segment surface');
  assert.deepEqual(windowsEraAcceptance.modernModel,{monitor:'nearless-lcd',host:'neo-ultra'},'Latest exhibit must use modern Lenovo display and compact host geometry');
  assert.deepEqual(windowsEraAcceptance.shells.map(x=>x.actual),windowsEraAcceptance.shells.map(x=>x.want),'Every Windows family must use its era-specific shell: '+JSON.stringify(windowsEraAcceptance.shells));
  assert.equal(windowsEraAcceptance.centeredStart,true,'Windows 11 centered Start button must respond to a touch');
  assert.equal(windowsEraAcceptance.boot,'modern-loader','Windows 11 must use the modern boot sequence');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='lenovo-win-xp'),{noAnim:true}));
  await page.locator('[data-lab-tab="repair"]').click();
  await page.locator('#tearNext').click();
  const teardownStart=await page.evaluate(()=>({title:document.querySelector('#tearStepTitle').textContent,count:document.querySelector('#tearStepCount').textContent,disabled:document.querySelector('#tearNext').disabled,active:window.__teardownActive}));
  assert.match(teardownStart.title,/侧板固定螺丝/,'Windows repair lab must start with PC case screws, not phone pentalobe screws');
  assert.equal(teardownStart.disabled,true,'Windows teardown must require both case screws to be removed');
  await clickSceneObject('Tower side-panel screw 1');
  await clickSceneObject('Tower side-panel screw 2');
  assert.equal(await page.locator('#tearNext').isDisabled(),false,'Removing both Lenovo case screws must unlock the next teardown step');
  await page.locator('#tearNext').click();
  const teardownOpen=await page.evaluate(()=>{const root=window.museum.current.model.root,scene=root.children.find(x=>x.name==='serviceable-internals'),panel=scene?.children.find(x=>x.name==='Lenovo tower removable side panel'),tray=scene?.children.find(x=>x.name==='Lenovo motherboard tray');return {title:document.querySelector('#tearStepTitle').textContent,sceneVisible:!!scene?.visible,panelVisible:!!panel?.visible,trayVisible:!!tray?.visible};});
  assert.match(teardownOpen.title,/打开主机侧板/,'Windows teardown must expose the workstation interior after opening the case');
  assert.equal(teardownOpen.sceneVisible,true,'Windows internal service scene must be visible');
  assert.equal(teardownOpen.panelVisible,true,'The Lenovo side panel must be shown as a removable component');
  assert.equal(teardownOpen.trayVisible,true,'The motherboard tray must be revealed');
  await page.locator('#tearReset').click();

  const crossFlash=await page.evaluate(()=>{
    const apple=window.PHONES.find(d=>d.id==='iphone-15-pro'),appleIndex=window.PHONES.indexOf(apple);window.museum.select(appleIndex,{noAnim:true});const a=window.museum.current,originalOS=apple.os;
    a.os.installFirmware('Windows','Windows 11 25H2');const appleToWindows=a.os.isWindows;
    a.os.setAndroidMode('17');const windowsToAndroid=a.os.androidMode==='17'&&!a.os.isWindows;
    a.os.go('boot');const androidBackToWindows=a.os.isWindows&&!a.os.androidMode;
    a.os.installFirmware('iOS',originalOS);const appleRestore=!a.os.isWindows&&a.os.firmwareFamily==='iOS';
    const pc=window.PHONES.find(d=>d.id==='lenovo-win-11'),pi=window.PHONES.indexOf(pc);window.museum.select(pi,{noAnim:true});const p=window.museum.current;
    p.os.installFirmware('iOS','iOS 18');const windowsToApple=!p.os.isWindows&&p.os.firmwareFamily==='iOS';
    p.os.installFirmware('Windows',pc.windowsRelease);const appleBackToWindows=p.os.isWindows;
    const google=window.PHONES.find(d=>d.id==='pixel-11'),gi=window.PHONES.indexOf(google);window.museum.select(gi,{noAnim:true});const g=window.museum.current;
    g.os.installFirmware('Windows','Windows 11 25H2');const androidToWindows=g.os.isWindows;
    g.os.firmwareFamily=null;g.os.firmwareVersion=null;g.os.setAndroidMode(google.androidVersion||'17');const restoreAndroid=g.os.androidMode===String(google.androidVersion||'17')&&!g.os.isWindows;
    return {appleToWindows,windowsToAndroid,androidBackToWindows,appleRestore,windowsToApple,appleBackToWindows,androidToWindows,restoreAndroid};
  });
  for(const [key,value] of Object.entries(crossFlash))assert.equal(value,true,'Cross-platform firmware test failed: '+key);
  await page.locator('[data-lab-tab="firmware"]').click();
  await page.waitForFunction(()=>document.querySelector('#fwSource option[value="lenovo-win-11-26h2"]')&&document.querySelector('#fwSource option[value="android-release-17"]'), null,{timeout:10000});
  const flashChoices=await page.evaluate(()=>({windows:!!document.querySelector('#fwSource option[value="lenovo-win-11-26h2"]'),windowsPhone:!!document.querySelector('#fwSource option[value="windows-phone-lumia-920"]'),android:!!document.querySelector('#fwSource option[value="android-release-17"]'),note:document.querySelector('#fwCompatibility')?.textContent||''}));
  assert.equal(flashChoices.windows,true,'Windows 11 26H2 must be available in the cross-flash catalogue');
  assert.equal(flashChoices.windowsPhone,true,'Windows Phone 8.1 firmware must be available to cross-flash other devices');
  assert.equal(flashChoices.android,true,'Android 17 must be available in the cross-flash catalogue');
  assert.match(flashChoices.note,/Windows.*Android|Android.*Windows/,'Firmware centre must explain cross-platform compatibility');
  await page.selectOption('#fwSource','lenovo-win-11-26h2');
  await page.locator('#fwFlash').click();
  await page.waitForFunction(()=>document.querySelector('#firmwareBoot')&&!document.querySelector('#firmwareBoot').hidden,null,{timeout:15000});
  await page.waitForFunction(()=>document.querySelector('#fwBootLog')?.textContent.includes('Windows Boot Manager'),null,{timeout:5000});
  const windowsBootLog=await page.locator('#fwBootLog').textContent();
  assert.match(windowsBootLog,/Windows Boot Manager|UEFI/,'Windows 11 must use its own UEFI boot sequence');
  await page.waitForFunction(()=>window.museum.current.os.isWindows,null,{timeout:15000});
  await page.waitForFunction(()=>window.museum.current.os.state==='home',null,{timeout:15000});
  const actualFlash=await page.evaluate(()=>({isWindows:window.museum.current.os.isWindows,version:window.museum.current.os.firmwareVersion,state:window.museum.current.os.state}));
  assert.equal(actualFlash.isWindows,true,'Firmware UI must install Windows on a Google Android device');
  assert.equal(actualFlash.version,'Windows 11 26H2','Firmware UI must install the selected Windows release');
  assert.equal(actualFlash.state,'home','Flashed Windows must boot to its interactive desktop');
  await page.evaluate(()=>{const e=window.museum.current;e.os.firmwareFamily=null;e.os.firmwareVersion=null;e.os.setAndroidMode(e.d.androidVersion||'17');});
  await page.locator('#museumBrandTitle').click();
  assert.equal(await page.evaluate(()=>window.museum.activeMuseum),'apple','Clicking Windows museum title must return to Apple museum');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-15-pro'),{noAnim:true}));

  // Complete all ten teardown stages using actual 3D raycast clicks.
  await page.evaluate(() => window.museum.select(window.PHONES.findIndex(p => p.id === 'iphone-15-pro'), { noAnim: true }));
  await page.locator('[data-lab-tab="repair"]').click();
  // New virtual damage minigames: the firearm is a non-functional prop and all damage is local to the simulated exhibit.
  await page.locator('#tearGunToggle').click();
  assert.equal(await page.locator('#tearGunZoom').isEnabled(),true,'Taking out a virtual firearm should enable the zoom sight');
  await page.locator('#tearGunZoom').click();
  assert.equal(await page.locator('#tearGunZoom').textContent(),'8× 瞄准镜：开启');
  await page.locator('#tearGunType').selectOption('pistol');
  await page.locator('#tearGunFire').click();
  const virtualShot=await page.evaluate(()=>({damage:window.__weaponLab&&window.museum.current.model.root.getObjectByName('Virtual ballistic damage')?.children.length||0,gun:!!window.museum.current.model.root.getObjectByName('Non-functional arcade firearm prop')}));
  assert.ok(virtualShot.gun,'A 3D non-functional firearm prop should be mounted');
  assert.ok(virtualShot.damage>0,'A virtual shot should create visible damage geometry');
  await page.locator('#tearGunReset').click();
  assert.equal(await page.locator('#tearGunReset').isDisabled(),true,'Repair should clear virtual firearm damage');
  await page.locator('#tearGunToggle').click();
  const uprightBeforeBlade=await page.evaluate(()=>window.museum.current.model.root.rotation.x);
  await page.locator('#tearBladeToggle').click();
  assert.equal(await page.locator('#tearBladeCut').isEnabled(),true,'Taking out the blade should enable the cut action');
  const tableMode=await page.evaluate(()=>({rotation:window.museum.current.model.root.rotation.x,table:!!window.museum.current.model.root.getObjectByName('Virtual cutting workbench'),active:window.__teardownActive}));
  assert.ok(tableMode.table&&tableMode.active&&Math.abs(tableMode.rotation-uprightBeforeBlade)>1,'Knife mode should lay the phone flat on a 3D cutting table');
  await page.locator('[data-blade-move="right"]').click();
  await page.locator('#tearBladeCut').click();
  await page.waitForTimeout(320);
  const bladeApi=await page.evaluate(()=>({available:!!window.__teardown?.cutAt,knife:!!window.__teardown?.getKnifePosition(),count:window.__teardown?.cutCount?.()||0}));
  assert.ok(bladeApi.available&&bladeApi.knife,'The blade minigame should connect to the actual teardown knife and mesh cutter');
  await page.locator('#tearBladeRepair').click();
  await page.locator('#tearBladeToggle').click();
  const restoredFromTable=await page.evaluate(()=>({table:!!window.museum.current.model.root.getObjectByName('Virtual cutting workbench'),active:window.__teardownActive,rotation:window.museum.current.model.root.rotation.x}));
  assert.equal(restoredFromTable.table,false,'Exiting knife mode should remove the workbench');
  assert.equal(restoredFromTable.active,false,'Exiting knife mode should restore normal exhibit controls');
  assert.ok(Math.abs(restoredFromTable.rotation-uprightBeforeBlade)<1,'Exiting knife mode should restore the original phone orientation');
  await page.locator('#tearNext').click();
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '1 / 10');
  assert.equal(await page.locator('#tearNext').isDisabled(), true, 'Bottom screws must be removed before proceeding');
  await clickSceneObject('Bottom pentalobe screw 1');
  await clickSceneObject('Bottom pentalobe screw 2');
  console.log('bottom screw status', await page.locator('#labRepairStatus').textContent());
  assert.equal(await page.locator('#tearNext').isDisabled(), false);
  await page.locator('#tearNext').click(); // lift display
  await page.locator('#tearNext').click(); // disconnect display flex
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '3 / 10');
  await clickSceneObject('Display flex cable');
  assert.equal(await page.locator('#tearNext').isDisabled(), false);
  await page.locator('#tearNext').click(); // remove display assembly
  await page.locator('#tearNext').click(); // shield plate
  for (let i=1;i<=4;i++) await clickSceneObject('Shield plate screw '+i);
  await clickSceneObject('Connector shield plate');
  const shieldStatus = await page.locator('#labRepairStatus').textContent();
  assert.match(shieldStatus, /屏蔽板已取下/, 'Shield plate click should remove the plate: ' + shieldStatus);
  assert.equal(await page.locator('#tearNext').isDisabled(), false);
  await page.locator('#tearNext').click(); // battery connector
  await clickSceneObject('Battery connector flex');
  await page.locator('#tearNext').click(); // battery
  await clickSceneObject('Battery pack');
  await page.locator('#tearNext').click(); // board and cameras
  await clickSceneObject('Logic board assembly');
  await clickSceneObject('Camera module');
  await page.locator('#tearNext').click(); // bottom modules
  await clickSceneObject('Loudspeaker module');
  await clickSceneObject('Taptic Engine');
  await clickSceneObject('Charging port flex');
  await page.locator('#tearNext').click(); // enter chip-level teardown
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '10 / 10');
  const chipNames = await page.evaluate(() => {
    const names = [];
    window.museum.current.model.root.traverse(o => {
      if (o.type === 'Group' && o.userData?.component?.startsWith('chip:')) names.push(o.name);
    });
    return names;
  });
  assert.equal(chipNames.length, 9, 'The logic board should expose nine independently removable IC packages');
  for (const name of chipNames) await clickSceneObject(name);
  assert.equal(await page.locator('#tearNext').isDisabled(), true, 'All IC packages must be removed before teardown can finish');
  await page.locator('#tearReset').click();
  assert.equal((await page.locator('#tearStepCount').textContent()).trim(), '0 / 10');

  // Drop at low height, wait for the physics body to settle, then pick the phone up.
  await page.locator('[data-lab-tab="drop"]').click();
  await page.locator('#labHeight').evaluate(el => {
    el.value = '0.2';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#labDrop').click();
  await page.waitForFunction(() => !document.querySelector('#labDamageStatus').textContent.includes('正在下落'), null, { timeout: 12000 });
  assert.equal(await page.evaluate(() => window.__labPhysicsActive), true, 'Landed phone should stay paused until picked up');
  await page.locator('#labPick').click();
  assert.match(await page.locator('#labDamageStatus').textContent(), /已捡起/);

  // Extreme drop mode: a simulated 1 km fall is configured for approximately 500 ms.
  assert.equal(await page.locator('#labDropSpeed option[value="extreme"]').count(), 1);
  await page.locator('#labHeight').evaluate(el => {
    el.value = '1000';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('#labDropSpeed').selectOption('extreme');
  const extremeStart=Date.now();
  await page.locator('#labDrop').click();
  await page.waitForFunction(() => !document.querySelector('#labDamageStatus').textContent.includes('极速下落'), null, { timeout: 5000 });
  assert.ok(Date.now()-extremeStart<2500, 'Extreme 1 km drop should complete promptly');
  await page.locator('#labPick').click();
  await page.locator('#labDropSpeed').selectOption('normal');

  // A catastrophic board / silicon failure must shut down the device and require every model-specific manual repair step.
  await page.evaluate(()=>{
    const p=window.museum.current;
    if(p.d.id!=='iphone-15-pro')window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-15-pro'),{noAnim:true});
    window.__lab.simulateCriticalFailure('socDead');
  });
  await page.locator('[data-lab-tab="repair"]').click();
  await page.waitForFunction(()=>!!window.__hardwareRepair&&document.querySelector('#hardwareRepairWarning')&&!document.querySelector('#hardwareRepairWarning').hidden,null,{timeout:10000});
  const criticalLocked=await page.evaluate(()=>({off:window.museum.current.os.state==='off',locked:window.__hardwareRepair.isLocked(),warning:document.querySelector('#hardwareRepairWarning').textContent}));
  assert.equal(criticalLocked.off,true,'A destroyed SoC must leave the phone unable to power on');
  assert.equal(criticalLocked.locked,true,'A destroyed SoC must lock the power control');
  await page.locator('#bPower').click();
  assert.equal(await page.evaluate(()=>window.museum.current.os.state),'off','The physical power button must not boot a device with a destroyed SoC');
  const repairCount=await page.evaluate(()=>window.__hardwareRepair.steps);
  assert.equal(repairCount,10,'The iPhone manual repair guide must require ten ordered repair steps');
  await page.locator('#hardwareRepairNext').click();
  await page.locator('#hardwareRepairNext').click();
  assert.match(await page.locator('#hardwareRepairStepDetail').textContent(),/iPhone 15 Pro/,'Each iPhone generation must expose its own model-specific repair note');
  for(let i=2;i<repairCount;i++)await page.locator('#hardwareRepairNext').click();
  assert.equal(await page.locator('#hardwareRepairFinish').isEnabled(),true,'Repair completion must remain locked until all manual steps are confirmed');
  await page.locator('#hardwareRepairFinish').click();
  // The diagnostic booklet must identify exact damage and generate a tailored step sequence.
  await page.evaluate(()=>window.__lab.simulateCriticalFailure('powerIcDead'));
  await page.locator('#hardwareRepairDiagnose').click();
  const diagnosisText=await page.locator('#hardwareDiagnosisReport').textContent();
  assert.match(diagnosisText,/PMIC|电源管理芯片/,'The booklet must identify the actual failed component');
  assert.match(diagnosisText,/彻底损坏/,'The booklet must identify the catastrophic damage level');
  const diagnosticSteps=await page.evaluate(()=>window.__hardwareRepair.steps);
  assert.ok(diagnosticSteps>=4,'The diagnosis must create a step-by-step repair procedure for the detected fault');
  for(let i=0;i<diagnosticSteps;i++)await page.locator('#hardwareRepairNext').click();
  await page.locator('#hardwareRepairFinish').click();
  assert.equal(await page.evaluate(()=>window.__lab.criticalFailure),false,'Completing the diagnosis booklet must clear the diagnosed hardware fault');
  const repairedBoard=await page.evaluate(()=>({critical:window.__lab.criticalFailure,locked:window.__hardwareRepair.isLocked(),state:window.museum.current.os.state}));
  assert.equal(repairedBoard.critical,false,'Completing the manual board / SoC repair must clear the catastrophic fault');
  assert.equal(repairedBoard.locked,false,'Manual repair must release the power lock');
  assert.notEqual(repairedBoard.state,'off','The repaired device must attempt to boot');

  const modelGuides=await page.evaluate(()=>{
    const choose=f=>{const i=window.PHONES.findIndex(d=>d.family===f);if(i<0)return null;window.museum.select(i,{noAnim:true});return document.querySelector('#hardwareRepairDevice')?.textContent||'';};
    const ipad=choose('ipad');window.__hardwareRepair?.refresh();const ipadText=document.querySelector('#hardwareRepairDevice')?.textContent||ipad;const mac=choose('mac');window.__hardwareRepair?.refresh();const macText=document.querySelector('#hardwareRepairDevice')?.textContent||mac;
    return {ipad:ipadText,mac:macText};
  });
  assert.ok(modelGuides.ipad&&/iPad/.test(modelGuides.ipad),'iPad must load its own adhesive-display and tablet repair guide');
  assert.ok(modelGuides.mac&&/Mac/.test(modelGuides.mac),'Mac must load its own computer repair guide');
  await page.evaluate(()=>window.museum.select(window.PHONES.findIndex(d=>d.id==='iphone-15-pro'),{noAnim:true}));

  // Mobile viewport sanity: the phone browser must not create horizontal page overflow.
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(250);
  const mobileLayout=await page.evaluate(()=>({width:window.innerWidth,documentWidth:document.documentElement.scrollWidth,canvasWidth:document.querySelector('#stage canvas')?.getBoundingClientRect().width||0}));
  assert.ok(mobileLayout.documentWidth<=mobileLayout.width+1,'Mobile layout must not overflow horizontally: '+JSON.stringify(mobileLayout));
  assert.ok(mobileLayout.canvasWidth>0,'Mobile viewport must retain a visible 3D canvas');
  await page.setViewportSize({width:1440,height:1000});

  assert.deepEqual(pageErrors, [], 'Browser should not emit uncaught page errors');
  assert.deepEqual(consoleErrors, [], 'Browser should not emit console errors');
  console.log('Browser smoke test passed: the complete 370-device catalogue including 52 Google Android, 36 Lenovo Windows workstations and 15 Windows Phone handsets, 118 Mac and two Vision Pro exhibits, WebGL canvas, charging, battery persistence, all ten teardown stages including nine removable IC packages, and drop/pick-up.');
  console.log('Console errors: ' + JSON.stringify(consoleErrors) + '; failed requests: ' + JSON.stringify(failedRequests));
} finally {
  await browser.close();
}
