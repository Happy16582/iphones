import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const html = read('index.html');
const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]));
const errors = [];

for (const file of ['js/custom-phone-3d.js', 'js/app.js', 'js/data.js', 'js/model.js', 'js/os.js', 'js/software.js', 'js/ipad-data.js', 'js/ipod-data.js', 'js/apple-watch-data.js', 'js/mac-data.js', 'js/mac-generations.js', 'js/apple-tv-data.js', 'js/vision-pro-data.js', 'js/google-data.js', 'js/windows-data.js', 'js/vision-pro.js', 'js/firmware.js', 'js/lab.js', 'js/teardown.js', 'js/tearall.js', 'js/weapon-lab.js', 'js/hardware-repair.js']) {
  const source = read(file).replace(/^import .*?;\s*/m, '');
  const temp = path.join(os.tmpdir(), file.endsWith('lab.js') || file.endsWith('teardown.js') ? 'check.mjs' : 'check.js');
  fs.writeFileSync(temp, source);
  const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(file + ': ' + (result.stderr || result.stdout).trim());
}

for (const file of ['js/lab.js', 'js/teardown.js', 'js/tearall.js', 'js/weapon-lab.js', 'js/hardware-repair.js']) {
  const source = read(file);
  for (const match of source.matchAll(/\$\(['"]([A-Za-z][\w-]*)['"]\)/g)) {
    if (!ids.has(match[1])) errors.push(file + ': missing HTML id #' + match[1]);
  }
}

const googleSource=read('js/google-data.js');
const googleWindow={PHONES:[]};new Function('window',googleSource)(googleWindow);
if(googleWindow.GOOGLE_DEVICES?.length!==52)errors.push('Expected 52 Google Nexus / Pixel devices, found '+(googleWindow.GOOGLE_DEVICES?.length||0));
if(!html.includes('src="js/google-data.js"')||!ids.has('extraDevices')||!ids.has('backAppleMuseum')||!ids.has('googleCategory'))errors.push('Google Android museum entry, navigation or catalogue loading is missing');
if(!googleWindow.GOOGLE_DEVICES?.some(d=>d.id==='pixel-11-pro-fold'&&d.fold?.inner&&d.fold?.outer))errors.push('Pixel 11 Pro Fold outer/inner display record is missing');
const windowsSource=read('js/windows-data.js');
const windowsWindow={PHONES:[]};new Function('window',windowsSource)(windowsWindow);
if(windowsWindow.WINDOWS_DEVICES?.length!==36)errors.push('Expected 36 Lenovo Windows workstations, found '+(windowsWindow.WINDOWS_DEVICES?.length||0));
if(!windowsWindow.WINDOWS_DEVICES?.every(d=>d.windowsPC&&d.family==='windows-pc'&&d.monitorModel&&d.hostModel&&d.windowsRelease&&d.display?.pts?.length===2))errors.push('Windows workstation hardware records are incomplete');
const wp=windowsWindow.WINDOWS_PHONE_DEVICES||[];
if(wp.length!==15)errors.push('Expected 15 Windows Phone generation exhibits, found '+wp.length);
if(!wp.every(d=>d.windowsPhone&&d.family==='windows-phone'&&d.museum==='windows'&&d.windowsRelease&&d.modelNumber&&d.display?.pts?.length===2))errors.push('Windows Phone hardware / OS records are incomplete');
if(!['Windows Phone 7','Windows Phone 7.5','Windows Phone 7.8','Windows Phone 8','Windows Phone 8.1','Windows 10 Mobile'].every(v=>wp.some(d=>d.windowsRelease===v)))errors.push('Windows Phone 7 through Windows 10 Mobile generations are incomplete');
const wpIds=wp.map(d=>d.id);if(new Set(wpIds).size!==wpIds.length)errors.push('Windows Phone IDs must be unique');
const windowsIds=windowsWindow.WINDOWS_DEVICES?.map(d=>d.id)||[];
if(new Set(windowsIds).size!==windowsIds.length)errors.push('Windows workstation IDs must be unique');
if(!windowsWindow.WINDOWS_DEVICES?.some(d=>d.windowsRelease?.includes('Windows NT 4.0'))||!windowsWindow.WINDOWS_DEVICES?.some(d=>d.windowsRelease==='Windows 11 26H2'))errors.push('Windows NT and current Windows 11 releases are missing');
if(!html.includes('src="js/windows-data.js"')||!ids.has('museumBrandTitle')||!ids.has('windowsCategory'))errors.push('Windows museum easter egg navigation or catalogue loading is missing');
const appSource=read('js/app.js'),modelSource=read('js/model.js');
if(!appSource.includes("brandTitle.addEventListener('click'")||!appSource.includes("switchMuseum('windows')")||!modelSource.includes('class WindowsWorkstationModel'))errors.push('Windows title easter egg or dedicated Lenovo workstation model is missing');
const firmwareCheck=read('js/firmware.js');
if(!firmwareCheck.includes("if(f==='windows-pc'||f==='windows-phone')return 'Windows'")||!firmwareCheck.includes("if(source.nativeAndroid||f==='google'||f==='google-tablet')return 'Android'"))errors.push('Windows / Android cross-platform firmware families are not available');
const data = read('js/data.js');
const phoneCount = [...data.matchAll(/\bid:\s*'([^']+)'/g)].length;
if (phoneCount !== 29) errors.push('Expected 29 iPhone hardware records including both later SE generations, found ' + phoneCount);
const iphoneWindow={PHONES:[]};new Function('window',data)(iphoneWindow);
for(const id of ['iphone-se-2','iphone-se-3'])if(!iphoneWindow.PHONES.some(d=>d.id===id&&d.family!=='windows'&&d.chip&&d.modelNumber&&d.display?.inch===4.7&&d.front?.solidHome))errors.push('Missing complete iPhone SE exhibit: '+id);
if(iphoneWindow.PHONES.filter(d=>d.id==='iphone-se-2'||d.id==='iphone-se-3').length!==2)errors.push('iPhone SE second and third generation must be distinct exhibits');
const ipodCount = [...data.matchAll(/"id":"ipod-touch-[1-7]"/g)].length;
if (ipodCount !== 7) errors.push('Expected seven appended iPod touch records, found ' + ipodCount);
const ipad = read('js/ipad-data.js');
const ipadCount = (ipad.match(/\["ipad-/g) || []).length;
const ipod = read('js/ipod-data.js');
const nonTouchIpodCount = (ipod.match(/^\['(?:classic|mini|nano|shuffle)-/gm) || []).length;
const macWindow={PHONES:[]};
new Function('window',read('js/mac-data.js'))(macWindow);
new Function('window',read('js/mac-generations.js'))(macWindow);
const macs=macWindow.PHONES.filter(d=>d.family==='mac');
const macIds=new Set(macs.map(d=>d.id));
if(macs.length<118)errors.push('Expected at least 116 Mac exhibit records, found '+macs.length);
if(macIds.size!==macs.length)errors.push('Mac exhibit IDs are not unique');
for(const d of macs){
  if(!d.dims?.every(n=>Number.isFinite(n)&&n>0))errors.push('Invalid Mac dimensions: '+d.id);
  if(!d.display?.pts?.every(n=>Number.isFinite(n)&&n>0))errors.push('Invalid Mac display resolution: '+d.id);
  if(!d.macForm||!d.os)errors.push('Mac exhibit is missing its form factor or factory OS: '+d.id);
}
if(!html.includes('src="js/mac-data.js"')||!html.includes('src="js/mac-generations.js"'))errors.push('Mac catalogue modules are not loaded by index.html');
const appleTv=read('js/apple-tv-data.js');const appleTvCount=(appleTv.match(/\['appletv-/g)||[]).length;if(appleTvCount!==9)errors.push('Expected nine Apple TV hardware generations, found '+appleTvCount);
if(!html.includes('src="js/apple-tv-data.js"'))errors.push('Apple TV catalogue is not loaded by index.html');
const watch = read('js/apple-watch-data.js');
const watchCount = (watch.match(/^  \['watch-/gm) || []).length;
const osSource = read('js/os.js');
if (ipadCount !== 46) errors.push('Expected 46 iPad model and screen-size variants, found ' + ipadCount);
if (nonTouchIpodCount !== 20) errors.push('Expected 20 non-touch iPod models, found ' + nonTouchIpodCount);
if (watchCount !== 36) errors.push('Expected 36 Apple Watch models and size variants, found ' + watchCount);
if (!ipod.includes('window.NON_TOUCH_IPODS=items') || !ipod.includes("'iPod nano（第七代）'")) errors.push('Non-touch iPod catalogue export or nano 7 record is missing');
if (!watch.includes('window.APPLE_WATCHES=watches') || watch.includes('highlights:[watchCrown,')) errors.push('Apple Watch catalogue export or highlight initialization is invalid');
if ((!osSource.includes('this.d.watchOS') || !osSource.includes('this.d.os')) || !osSource.includes("watchCrownPress(duration=0)") || !osSource.includes("watchSidePress(duration=0)") || !osSource.includes("watchActionPress(duration=0)") || !osSource.includes("const names=this.watchApps,cols=5,cellH=42")) errors.push('Apple Watch OS version detection, physical-button gestures, or app-grid renderer is incomplete');
if (!osSource.includes('drawIpodFirmware(g) {') || !osSource.includes("const nano7=d.ipodType==='nano'&&d.generation===7") || !osSource.includes("const pages=[['Music','Videos','Fitness','Podcasts','Photos','Radio'],['Clock','Settings','Audiobooks']]") ) errors.push('Dedicated graphical iPod nano 7 firmware UI is missing');
if (!html.includes('src=\"js/ipad-data.js\"')) errors.push('iPad catalogue module is not loaded by index.html');
if (!data.includes('window.PHONES.push(...[')) errors.push('iPod touch catalogue extension is missing');
for (const id of ['labBattery','labCharge','labWireless','labDrain','labCharger','labOpenScreen','labDisconnect','labOpenBack','labRemoveBattery','labRestore','labDrop','labPick','labFixDamage','tearNext','tearPrev','tearReset']) {
  if (!ids.has(id)) errors.push('Missing required control #' + id);
}
if (!html.includes('src="js/lab.js"') || !html.includes('src="js/teardown.js"') || !html.includes('src="js/tearall.js"')) errors.push('Lab modules are not loaded by index.html');
if (!html.includes('data-tear-layer="display"') || !html.includes('data-tear-layer="screen"') || !html.includes('data-tear-layer="touch"') || !html.includes('data-tear-layer="camera"') || !html.includes('data-tear-layer="back"')) errors.push('Layer peeling controls are incomplete');
if (!read('js/tearall.js').includes('cameraOriginal.forEach') || !read('js/tearall.js').includes('__tearAllTouchDisabled') || !read('js/model.js').includes('camera-lens')) errors.push('Layer peeling restoration, touch-zone behavior, or camera-lens tagging is missing');
if (!html.includes('data-family="apple-tv"')) errors.push('Apple TV is missing from the visible device-family navigation');
if (!html.includes('data-family="vision-pro"') || !html.includes('id="visionWear"')) errors.push('Vision Pro category or wear control is missing');
if (!html.includes('src="js/vision-pro-data.js"') || !html.includes('src="js/vision-pro.js"')) errors.push('Vision Pro hardware or spatial-experience module is not loaded');
if (!read('js/model.js').includes('class VisionProModel') || !read('js/vision-pro.js').includes("facingMode:{ideal:'environment'}")) errors.push('Dedicated Vision Pro model or rear-camera passthrough is missing');
if (!html.includes('src="js/software.js"')) errors.push('Software catalogue module is not loaded by index.html');
const studioSource=read('js/phone-studio.js'),studioCss=read('css/phone-studio.css');
if(!html.includes('id="phoneStudioOpen"')||!html.includes('src="js/custom-phone-3d.js"')||!html.includes('src="js/phone-studio.js"')||!html.includes('href="css/phone-studio.css"'))errors.push('Independent phone creator entry point or assets are missing');
for(const id of ['psName','psWidth','psHeight','psThickness','psBezel','psScreenType','psScreenStyle','psPowerButton','psVolumeButtons','psMuteButton','psHeadphoneJack','psClickWheel','psLegacyKeys','psPcKeys','psChip','psResolution','psSystem','psAppearanceDevice','psApplyAppearance','psCameraCount','psUltra','psFold','psRadius','psDynamic','psVolume','psMute','psCamX','psCamY','psUltraX','psUltraY','psBrand','psLogo','psWallpaper','psWallpaperDevice','psSystemWallFile','psSavePhone','psEditPhone','psCloneSystem','psSystemName','psSystemHTML','psSystemJS','psSystemCSS','psSystemIcon','psAppName','psAppCode','psAppCSS','psAppIcon','psPhoneList'])if(!studioSource.includes('id="'+id+'"'))errors.push('Phone creator is missing control #'+id);
if(!studioSource.includes('window.PhoneStudio={open,close')||!studioSource.includes('state.phones.push(p)')||!studioSource.includes('state.customSystems.push(s)')||!studioSource.includes('data-edit-system'))errors.push('Phone creator independent in-memory collections are incomplete');
if(!studioSource.includes('sandbox="allow-scripts"')||!studioSource.includes('baseSnapshot')||!studioSource.includes('baseDeviceId')||!studioSource.includes('makeSrcdoc'))errors.push('Custom OS copy or isolated software runtime is incomplete');
if(!studioSource.includes('toDataURL(')||!studioSource.includes('accept="image/*"')||!studioSource.includes('data-remove-color'))errors.push('Graphical icon, image import, or multi-colour editing is incomplete');
if(!studioSource.includes('new PhoneOS(device)')||!studioSource.includes('os.pointer(\'down\'')||!studioSource.includes('psLiveOS'))errors.push('Phone creator must run and accept input in the selected museum PhoneOS runtime');
if(!studioSource.includes('function applyAppearance()')||!read('js/custom-phone-3d.js').includes('appearanceDevice.rear.lenses'))errors.push('Museum device appearance templates are not connected to the 3D hardware model');
if(!studioSource.includes('window.CustomPhone3D?.mount')||!read('js/custom-phone-3d.js').includes('new T.WebGLRenderer')||!read('js/custom-phone-3d.js').includes('liveOS.pointer'))errors.push('Custom phone is missing its interactive 3D model or museum OS screen runtime');
if(!studioCss.includes('.ps-3d-preview')||!studioCss.includes('.phone-studio.open')||!studioCss.includes('@media(max-width:760px)'))errors.push('Phone creator responsive studio styling is missing');
const weaponSource=read('js/weapon-lab.js'),teardownSource=read('js/teardown.js');
for(const id of ['tearGunToggle','tearGunType','tearGunZoom','tearGunFire','tearGunReset','tearBladeToggle','tearBladeCut','tearBladeRepair'])if(!ids.has(id))errors.push('Missing virtual damage lab control #'+id);
if(!html.includes('src="js/weapon-lab.js"')||!weaponSource.includes('Virtual ballistic damage')||!weaponSource.includes('8×')||!weaponSource.includes('window.__teardown?.cutAt')||!teardownSource.includes('cutCount(){return cutHistory.length;}'))errors.push('Virtual firearm and tabletop mesh-cutting gameplay is not fully connected');
const softwareSource = read('js/software.js');
const firmwareSource = read('js/firmware.js');
if (!html.includes('clearMuseumSimulation') || !html.includes('iphoneMuseum')) errors.push('Museum simulation state must be cleared before app modules load');
if (!softwareSource.includes("id==='virtualmachine'?{id:'virtualmachine',name:'虚拟机',type:'jailbreak'}") || !softwareSource.includes('if(list.includes(id)){d.os.openApp(id);return;}')) errors.push('Jailbreak and virtual machine install/open flow is incomplete');
if(!osSource.includes('sendVirtualHardwareKey=function(key)')||!osSource.includes("guest.volume(1)")||!osSource.includes("guest.volume(-1)")||!osSource.includes("guest.powerShort()")||!osSource.includes("guest.home()")||!osSource.includes("vm.os.hasHome?['音量−','音量+','电源','Home']"))errors.push('Virtual machine hardware keys or non-full-screen Home-key visibility are incomplete');
for(const token of ['showSystemVersionPicker','showSystemVersionNotice','drawSystemVersionOverlay','drawDowngradeBootCode','systemVersionTap','Configuring jailbreak.','The system is being downgraded.','detection equipment:','Degrading in progress'])if(!osSource.includes(token))errors.push('Native device system update screen / downgrade boot code missing: '+token);
for(const token of ['nativeSystemTrack','sysIphone','sysIpad','sysMacMax','openNativeSystemAction','museumUpdateSystem','museumDowngradeSystem','nativeVersion','Apple 兼容版本'])if(!firmwareSource.includes(token))errors.push('Native Apple system compatibility/update feature missing: '+token);

for(const token of ['更新系统','降级系统','Configuring jailbreak.','The system is being downgraded.','detection equipment:','Degrading in progress','发布提示者  Apple','查看完整的更新内容','vmCompatibleReleases','applyVirtualSystemChange'])if(!osSource.includes(token))errors.push('Virtual system update / downgrade feature is missing: '+token);
if (!firmwareSource.includes("osFor(d)?.installMuseumApp({id:'terminal',name:'终端'})") || !firmwareSource.includes("os.openApp('terminal')")) errors.push('Installed terminal package does not launch on second click');
if (!data.includes('window.PHONES.push')) errors.push('iPod touch catalogue is not appended at runtime');

const labSource = read('js/lab.js');
for (const token of ['labDropSpeed', "duration:Math.max(120,500*state.height/1000)", 'frameDent', 'frameScratch', 'rearGlass', 'cameraGlass', 'buttonDamage', 'speakerDamage', 'portDamage', 'frameWarp']) {
  if (!labSource.includes(token)) errors.push('Missing drop simulation feature: ' + token);
}
if (!html.includes('1 公里约 500 毫秒')) errors.push('Missing extreme drop speed UI copy');
const repairSource=read('js/hardware-repair.js');
for(const token of ['boardDead','socDead','powerIcDead','nandDead','basebandDead','family===\'iphone\'','family===\'ipad\'','family===\'mac\'','repairCritical','hardwareRepairFinish'])if(!repairSource.includes(token))errors.push('Missing manual catastrophic repair feature: '+token);
for(const id of ['hardwareRepairLab','hardwareRepairStatus','hardwareRepairDiagnose','hardwareDiagnosisReport','hardwareRepairWarning','hardwareRepairStepTitle','hardwareRepairStepDetail','hardwareRepairTool','hardwareRepairNext','hardwareRepairPrev','hardwareRepairFinish'])if(!ids.has(id))errors.push('Missing manual repair UI control #'+id);
if(!html.includes('src="js/hardware-repair.js"'))errors.push('Model-specific hardware repair module is not loaded');
if(!repairSource.includes('buildDiagnosticSteps')||!repairSource.includes('hardwareRepairDiagnose')||!repairSource.includes('repairDiagnosedItems'))errors.push('Missing damage-aware tutorial manual flow');
if(!labSource.includes('repairDiagnosedItems(keys=[]'))errors.push('Missing diagnosed fault repair API');
if(!repairSource.includes('e.stopImmediatePropagation()')||!repairSource.includes('isCritical()'))errors.push('Critical hardware failure must block normal power-on until manual repair is complete');


if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Validation passed: JavaScript syntax, lab DOM IDs, 29 iPhone records including iPhone SE (2nd/3rd generation), seven iPod touch records, 20 non-touch iPods, 46 iPad variants, 36 Apple Watch models, '+macs.length+' Macs, 52 Google devices, 36 Lenovo Windows workstations and 15 Windows Phone devices, plus the independent custom phone studio.');
