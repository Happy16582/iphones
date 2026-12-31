/* Museum firmware simulator. All operations are confined to in-memory virtual exhibit state. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const installed=new Map();
function loadRecord(id){try{const raw=localStorage.getItem('museum-firmware:'+id);return raw?JSON.parse(raw):null}catch(_){return null}}
function saveRecord(id,value){installed.set(id,value);try{localStorage.setItem('museum-firmware:'+id,JSON.stringify(value))}catch(_){}}
// Firmware sources are the actual default systems assigned to every exhibit in this museum.
const MAC_SYSTEM_RELEASES=[
 ['System 1.0','System 1.0',1],['System 1.1','System 1.1',1.1],['System 2.0','System 2.0',2],['System 3.0','System 3.0',3],['System 3.1','System 3.1',3.1],
 ['System 4.0','System 4.0',4],['System 4.1','System 4.1',4.1],['System 5.0','System 5.0',5],['System 5.1','System 5.1',5.1],
 ['System 6.0','System 6.0',6],['System 6.0.1','System 6.0.1',6],['System 6.0.2','System 6.0.2',6],['System 6.0.3','System 6.0.3',6],['System 6.0.4','System 6.0.4',6],['System 6.0.5','System 6.0.5',6],['System 6.0.6','System 6.0.6',6],['System 6.0.7','System 6.0.7',6],['System 6.0.8','System 6.0.8',6],
 ['System 7.0','System 7.0',7],['System 7.0.1','System 7.0.1',7],['System 7.1','System 7.1',7.1],['System 7.1.1','System 7.1.1',7.1],['System 7.1.2','System 7.1.2',7.1],['System 7.5','System 7.5',7.5],['System 7.5.1','System 7.5.1',7.5],['System 7.5.2','System 7.5.2',7.5],['System 7.5.3','System 7.5.3',7.5],['System 7.5.5','System 7.5.5',7.5],['System 7.6','System 7.6',7.6],['System 7.6.1','System 7.6.1',7.6],
 ['Mac OS 8.0','Mac OS 8.0',8],['Mac OS 8.1','Mac OS 8.1',8.1],['Mac OS 8.5','Mac OS 8.5',8.5],['Mac OS 8.5.1','Mac OS 8.5.1',8.5],['Mac OS 8.6','Mac OS 8.6',8.6],
 ['Mac OS 9.0','Mac OS 9.0',9],['Mac OS 9.0.4','Mac OS 9.0.4',9],['Mac OS 9.1','Mac OS 9.1',9.1],['Mac OS 9.2.1','Mac OS 9.2.1',9.2],['Mac OS 9.2.2','Mac OS 9.2.2',9.2],
 ['Mac OS X Public Beta','Mac OS X Public Beta',10],['Mac OS X 10.0 Cheetah','Mac OS X 10.0',10],['Mac OS X 10.0.4','Mac OS X 10.0.4',10],['Mac OS X 10.1 Puma','Mac OS X 10.1',10.1],['Mac OS X 10.1.5','Mac OS X 10.1.5',10.1],['Mac OS X 10.2 Jaguar','Mac OS X 10.2',10.2],['Mac OS X 10.2.8','Mac OS X 10.2.8',10.2],['Mac OS X 10.3 Panther','Mac OS X 10.3',10.3],['Mac OS X 10.3.9','Mac OS X 10.3.9',10.3],['Mac OS X 10.4 Tiger','Mac OS X 10.4',10.4],['Mac OS X 10.4.11','Mac OS X 10.4.11',10.4],
 ['Mac OS X 10.5 Leopard','Mac OS X 10.5',10.5],['Mac OS X 10.5.8','Mac OS X 10.5.8',10.5],['Mac OS X 10.6 Snow Leopard','Mac OS X 10.6',10.6],['Mac OS X 10.6.8','Mac OS X 10.6.8',10.6],['Mac OS X 10.7 Lion','Mac OS X 10.7',10.7],['Mac OS X 10.7.5','Mac OS X 10.7.5',10.7],['OS X 10.8 Mountain Lion','OS X 10.8',10.8],['OS X 10.8.5','OS X 10.8.5',10.8],['OS X 10.9 Mavericks','OS X 10.9',10.9],['OS X 10.9.5','OS X 10.9.5',10.9],
 ['OS X 10.10 Yosemite','OS X 10.10',10.1],['OS X 10.10.5','OS X 10.10.5',10.1],['OS X 10.11 El Capitan','OS X 10.11',10.11],['OS X 10.11.6','OS X 10.11.6',10.11],
 ['macOS 10.12 Sierra','macOS 10.12',10.12],['macOS 10.12.6','macOS 10.12.6',10.12],['macOS 10.13 High Sierra','macOS 10.13',10.13],['macOS 10.13.6','macOS 10.13.6',10.13],['macOS 10.14 Mojave','macOS 10.14',10.14],['macOS 10.14.6','macOS 10.14.6',10.14],['macOS 10.15 Catalina','macOS 10.15',10.15],['macOS 10.15.7','macOS 10.15.7',10.15],
 ['macOS 11 Big Sur','macOS 11',11],['macOS 11.7.11','macOS 11.7.11',11],['macOS 12 Monterey','macOS 12',12],['macOS 12.7.6','macOS 12.7.6',12],['macOS 13 Ventura','macOS 13',13],['macOS 13.7.8','macOS 13.7.8',13],['macOS 14 Sonoma','macOS 14',14],['macOS 14.8.9','macOS 14.8.9',14],['macOS 14.8.10','macOS 14.8.10',14],['macOS 15 Sequoia','macOS 15',15],['macOS 15.8.4','macOS 15.8.4',15],['macOS 15.8.5','macOS 15.8.5',15],
 ['macOS 26 Tahoe','macOS 26',26],['macOS 26.7.4','macOS 26.7.4',26],['macOS 26.7.5','macOS 26.7.5',26],['macOS 27 Golden Gate','macOS 27',27],['macOS 27.3','macOS 27.3',27],['macOS 27.3.1','macOS 27.3.1',27]
];

function firmwareCatalog(){
 const devices=(window.PHONES||[]).filter(d=>d&&d.id&&d.os).map(d=>({id:d.id,name:d.name,os:d.os,osv:d.osv,family:d.family||'iphone',generation:d.generation,nativeAndroid:d.nativeAndroid,androidVersion:d.androidVersion,windowsPC:d.windowsPC}));
 const releases=MAC_SYSTEM_RELEASES.map(([id,name,osv])=>({id:'macos-release-'+id.toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:'Apple Mac OS · '+name,os:name,osv,family:'mac',generation:0}));
 const tvReleases=Array.from({length:19},(_,i)=>{const major=i+9;return {id:'tvos-release-'+major,name:'Apple tvOS '+major,os:'tvOS '+major,osv:major,family:'apple-tv',generation:0}});
 const androidVersions=['1.0','1.1','1.5','1.6','2.0','2.1','2.2','2.3','3.0','4.0','4.1','4.2','4.3','4.4','5.0','6.0','7.0','7.1','8.0','8.1','9','10','11','12','13','14','15','16','17','18'];
 const androidReleases=androidVersions.map(v=>({id:'android-release-'+v.replace('.','-'),name:'Android 系统 · Android '+v+(v==='18'?' Beta 1':''),os:'Android '+v,osv:Number(v),family:'google',androidVersion:v}));
 return [...devices,...releases,...tvReleases,...androidReleases];
}
function firmwareKind(source){
 const f=String(source.family||'');
 if(f==='apple-watch')return 'watchOS';
 if(f==='apple-tv')return 'tvOS';
 if(f==='mac')return 'macOS';
 if(f==='windows-pc'||f==='windows-phone')return 'Windows';
 if(source.nativeAndroid||f==='google'||f==='google-tablet')return 'Android';
 if(f.startsWith('ipod-')&&f!=='ipod-touch')return 'iPod';
 if(['ipad','ipad-mini','ipad-air','ipad-pro'].includes(f)&&/^iPadOS/i.test(source.os))return 'iPadOS';
 return 'iOS';
}
const $style=document.createElement('style');$style.textContent=`
#firmwareLab{display:grid;gap:10px}#firmwareLab h4{margin:10px 0 4px;color:#f0d29a;font-size:13px}
#firmwareLab .fw-field{display:grid;gap:5px;color:#bfc0c8}#firmwareLab select,#firmwareLab input{width:100%;min-width:0;padding:9px;border-radius:9px;border:1px solid #ffffff24;background:#22242a;color:#f5f5f7}
#firmwareLab button{padding:9px 12px;border-radius:9px;border:1px solid #ffffff20;background:#30323a;color:#f5f5f7}#firmwareLab button.primary{background:#e8c88a;color:#171717;font-weight:700}
#firmwareLab button:disabled{opacity:.4}#firmwareLab .fw-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#firmwareLab .fw-console{min-height:76px;max-height:145px;overflow:auto;white-space:pre-wrap;font:11px/1.55 ui-monospace,monospace;background:#090b0f;color:#9ce8b1;padding:10px;border:1px solid #ffffff18;border-radius:9px}
#firmwareLab .fw-progress{height:5px;background:#ffffff18;border-radius:9px;overflow:hidden}#firmwareLab .fw-progress i{display:block;height:100%;width:0;background:#e8c88a;transition:width .35s}
#firmwareLab .fw-package{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px;border:1px solid #ffffff16;border-radius:10px;margin-top:7px}
#firmwareLab .fw-package small{display:block;color:#9b9ba4;line-height:1.45;margin-top:3px}#firmwareLab .fw-note{font-size:11px;line-height:1.55;color:#a6a6af;margin:0}
#firmwareBoot{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:#000;color:#fff;font:12px ui-monospace,monospace}
#firmwareBoot[hidden]{display:none}#firmwareBoot .fw-boot-inner{width:min(82%,440px);text-align:center}#firmwareBoot .fw-apple{font:100px/1 -apple-system,BlinkMacSystemFont,sans-serif;color:#f5f5f7;margin-bottom:20px}
#firmwareBoot .fw-boot-log{height:110px;overflow:hidden;text-align:left;color:#9ce8b1;line-height:1.6;white-space:pre-wrap;border-top:1px solid #ffffff24;padding-top:10px}
` ;document.head.appendChild($style);
const root=$('firmwareLab');if(!root)return;
root.innerHTML=`<h4>系统刷机中心</h4>
<p class="fw-note">选择当前展品可用的系统家族与版本。刷机将重置该展品的模拟系统数据，并自动部署虚拟越狱；不连接、不修改真实手机。</p>
<div id="fwDevice" class="lab-status">正在识别设备……</div>
<label class="fw-field">从博物馆设备库选择系统<select id="fwSource"></select></label><p class="fw-note" id="fwCompatibility">列表直接读取本馆每台设备登记的默认系统；选择任意一台设备，即可将它的默认系统刷入当前展品。</p>
<div class="fw-grid"><button id="fwFlash" class="primary">刷入系统</button><button id="fwRecovery">恢复出厂 / 重刷</button></div>
<div class="fw-progress"><i id="fwProgress"></i></div><pre id="fwLog" class="fw-console">刷机中心就绪。请选择设备与系统版本。</pre>
<h4>内置越狱包</h4><div id="fwPackages"></div>
<h4>越狱终端</h4><p class="fw-note">安装终端包后可执行模拟命令。危险命令仅影响当前展品的虚拟数据。</p>
<div class="fw-grid"><input id="fwCommand" placeholder="输入命令，例如 rm -rf /*"><button id="fwRun">执行</button></div><pre id="fwTerminal" class="fw-console">虚拟终端未启动。请先刷入系统并安装终端包。</pre>`;
const boot=document.createElement('div');boot.id='firmwareBoot';boot.hidden=true;boot.innerHTML='<div class="fw-boot-inner"><div class="fw-apple"></div><div class="fw-boot-log" id="fwBootLog"></div></div>';$('stage').appendChild(boot);
let busy=false,bootTimer=null;
function current(){return window.museum?.current||null}
function osFor(d){const c=current();return c&&c.d&&c.d.id===d.id?c.os:null}
function typeOf(d){if(d.windowsPC||d.family==='windows-pc')return 'Windows';if(d.nativeAndroid||d.family==='google'||d.family==='google-tablet')return 'Android';if(d.family==='mac')return 'macOS';if(d.family==='apple-tv')return 'tvOS';if(d.family==='ipad')return 'iPadOS';if(d.family==='apple-watch')return 'watchOS';if(d.family?.startsWith('ipod-')&&d.family!=='ipod-touch')return 'iPod 固件';return 'iOS'}
function touch(d){return d.family==='ipod-touch'}
function defaultVersion(d){const s=String(d.os||'');const m=s.match(/(\d+(?:\.\d+)?)/);return m?m[1]:(d.family==='ipad'?'18.0':d.family==='apple-watch'?'11.0':'18.0')}
function eligibleAndroid(d,v){const id=String(d.id||'').toLowerCase(),n=String(d.name||'').toLowerCase();return /iphone.*(4|5|5c|se|6|7|8|x|xs|11|12|13|14|15|16|17|18|duo)/.test(n)||/ipad.*(第一代|第二代|air|第九代|第十代|pro)/.test(n)||/apple watch.*(第一代|第二代|series 9)/.test(n)||/iphone-(4|5|5c|se1|6|7|8|x|xs|11|12|13|14|15|16|17|18|duo)|ipad-(1|2|air-1|9|10|pro)|watch-(s1|s2|s9)/.test(id)}
function setOptions(d){
 const sel=$('fwSource'),catalog=firmwareCatalog();
 const previous=sel.value;
 sel.innerHTML='';
 catalog.forEach((source,index)=>{
  const o=document.createElement('option');o.value=source.id;
  o.textContent=source.name+' — '+source.os;
  sel.appendChild(o);
 });
 const match=catalog.find(x=>x.id===previous)||catalog.find(x=>x.id===d.id)||catalog[0];
 if(match)sel.value=match.id;
 const count=catalog.length,macVersions=catalog.filter(x=>x.family==='mac'&&x.id.startsWith('macos-release-')).length;
 $('fwCompatibility').textContent='共收录 '+count+' 个博物馆系统来源，其中包含 '+macVersions+' 个 Mac 历史系统版本及完整 Windows 客户端系统序列。Windows / iOS / iPadOS / watchOS / tvOS / Android 均可跨设备刷入，目标设备以虚拟兼容模式运行。';
}
function selectedSource(){return firmwareCatalog().find(x=>x.id===$('fwSource').value)||null;}
function status(s){$('fwLog').textContent=s}
function record(d){return installed.get(d.id)||loadRecord(d.id)||{packages:[],bricked:false,jailbroken:false,version:d.os||'未知'}}
function render(){const c=current(),d=c?.d,os=c?.os;if(!d)return;const s=record(d);if(os&&s.packages?.includes('android17')){os.museumSettingsApps=os.museumSettingsApps||[];if(!os.museumSettingsApps.some(p=>p.id==='android17'))os.museumSettingsApps.push({id:'android17',name:'Android 17 启动器'});}$('fwDevice').textContent=d.name+' · '+typeOf(d)+' · 当前系统：'+(s.version||d.os||'未知');setOptions(d);drawPackages(d);window.__firmwareHomeFallback=!!(s.jailbroken&&os&&!os.hasHome&&s.systemFamily==='iOS'&&Number(os.osv)<10);const vol=$('bVolUp');if(vol&&window.__firmwareHomeFallback){vol.querySelector('span').textContent='长按：模拟 Home 键';vol.title='长按音量加：模拟主屏幕键'} }
function drawPackages(d){
 const r=$('fwPackages'),s=record(d),v=s.version||d.os||'';
 const android22=eligibleAndroid(d,v);
 const android17=d.family==='iphone'&&(Number(d.year)||0)>=2016;
 const packs=[
  {id:'android22',name:'iPhoneAndroid',desc:'安装后再次点击“已安装”即可打开 iPhoneAndroid，在应用内选择 Android 1.0 至 Android 18 Beta 1。',ok:android22},
  {id:'android17',name:'Android 17 越狱包',desc:'仅适配 iPhone 7 及以后的 iPhone；不限制当前系统版本。安装后再次点击“已安装”切换到 Android 17，重启恢复原系统。',ok:android17},
  {id:'terminal',name:'终端',desc:'安装命令行应用，可操作当前虚拟设备的数据。',ok:true}
 ];
 r.innerHTML=packs.map(p=>'<div class="fw-package"><div><b>'+p.name+'</b><small>'+p.desc+'</small></div><button data-pack="'+p.id+'" '+(!p.ok?'disabled':'')+'>'+(s.packages.includes(p.id)?'已安装':'安装包')+'</button></div>').join('');
 r.querySelectorAll('[data-pack]').forEach(b=>b.addEventListener('click',()=>{
  const x=record(d),id=b.dataset.pack;
  if(id==='terminal'){if(!x.packages.includes(id)){x.packages.push(id);saveRecord(d.id,x);osFor(d)?.installMuseumApp({id:'terminal',name:'终端'});drawPackages(d);$('fwTerminal').textContent='终端安装完成。再次点击“已安装”即可打开终端。';}else{const os=osFor(d);if(os){os.openApp('terminal');$('fwTerminal').textContent='root@museum:~# 虚拟终端已启动。';}else $('fwTerminal').textContent='请先打开该展品的设备模拟器。';}return;}
  if(!x.packages.includes(id)){
   x.packages.push(id);if(id==='android22')x.androidOriginal={family:x.systemFamily||typeOf(d),version:x.version||d.os||'未知'};
   saveRecord(d.id,x);drawPackages(d);$('fwTerminal').textContent=id==='android22'?'iPhoneAndroid 安装完成。再次点击“已安装”即可打开软件。':'软件包已安装。';return;
  }
  const os=osFor(d);if(!os){$('fwTerminal').textContent='请先打开该展品的设备模拟器。';return;}
  if(id==='android22'){os.iaVersion=os.iaVersion||'Android 2.2';os.openApp('iphoneandroid');$('fwTerminal').textContent='iPhoneAndroid 已打开。';return;}
  const ver='17';
  if(os.setAndroidMode)os.setAndroidMode(ver);
  x.activeAndroid=ver;saveRecord(d.id,x);
  status('已切换到 Android '+ver+' 模拟系统。重启设备即可恢复原系统。');
  $('fwTerminal').textContent='Android '+ver+' 已启动。按设备电源键关机后再开机，将恢复原系统。';
 }));
}
function flash(){const c=current(),d=c?.d,os=c?.os;if(!d||!os){status('请先选择设备。');return}if(busy)return;const source=selectedSource();if(!source){status('博物馆设备库中没有可刷入的默认系统。');return}const kind=firmwareKind(source),v=source.os,target=source.os;const prev=record(d);busy=true;$('fwFlash').disabled=true;$('fwRecovery').disabled=true;
const lines=['USB 设备已连接：'+d.name,'读取设备标识符与硬件配置……','读取系统映像来源：'+source.name+'（'+target+'）','进入恢复模式 / DFU……','擦除虚拟用户数据分区……','写入系统映像与固件组件……','校验系统映像签名（博物馆模拟）……','部署越狱引导代码……','安装启动服务、系统组件与兼容层……','重建启动缓存与系统快照……','设备重启……'];
let i=0;$('fwProgress').style.width='0%';$('fwLog').textContent='';const timer=setInterval(()=>{status($('fwLog').textContent+'\n'+lines[i]);$('fwProgress').style.width=Math.round((i+1)/lines.length*100)+'%';i++;if(i>=lines.length){clearInterval(timer);busy=false;$('fwFlash').disabled=false;$('fwRecovery').disabled=false;const x={version:target,systemFamily:kind,packages:[],bricked:false,jailbroken:true};saveRecord(d.id,x);window.__firmwareHomeFallback=!!(kind==='iOS'&&!os.hasHome&&os.osv<10);if(kind==='Android'&&typeof os.setAndroidMode==='function'){os.setAndroidMode(source.androidVersion||String(v).replace(/^Android\\s*/i,''));}else if(typeof os.installFirmware==='function'){os.installFirmware(kind,v)}else{os.osv=d.osv;os.state='off';os.dirtyOff=true;os.lastDraw=-1;}render();bootSequence(d,target)}},380)}
function windowsBootSteps(target,d){
 const v=String(target).toLowerCase();
 if(v.includes('nt 3.'))return ['Lenovo BIOS · hardware self-test','NTLDR · Windows NT boot loader','Loading NT kernel and Hardware Abstraction Layer…','Session Manager · subsystem initialization','Winlogon · initializing NT 3.x shell…','Windows NT Workstation ready.'];
 if(v.includes('1.0')||v.includes('2.')||v.includes('3.')||v.includes('workgroups'))return ['IBM-compatible BIOS · POST / memory check','Starting MS-DOS kernel and command interpreter…','Loading HIMEM.SYS / DOS device drivers…','WIN.COM · Initializing Windows GDI and USER…','Loading Program Manager / MS-DOS Executive…','Windows desktop ready.'];
 if(v.includes('nt 4.0'))return ['Lenovo BIOS · hardware self-test','NTLDR · Windows NT 4.0 loader','Loading NTOSKRNL.EXE + HAL…','SMSS.EXE · Session Manager','WINLOGON.EXE · Explorer initialization','Windows NT 4.0 desktop ready.'];
 if(v.includes('windows 95')||v.includes('windows 98')||v.includes('millennium'))return ['Lenovo BIOS · POST','IO.SYS · MS-DOS 7.x startup','Loading VMM32.VXD and protected-mode drivers…','Initializing VxD device stack…','Starting Explorer shell…','Windows 9x desktop ready.'];
 if(v.includes('windows 2000')||v.includes('windows xp'))return ['Lenovo BIOS · POST','NTLDR · Windows boot loader','Loading NTOSKRNL.EXE + HAL…','SMSS.EXE · Session Manager','WINLOGON.EXE · User session','Starting Explorer desktop…'];
 if(v.includes('vista')||v.includes('windows 7'))return ['Lenovo BIOS / EFI · hardware initialization','BOOTMGR · Windows Boot Manager','winload.exe · loading kernel and boot drivers…','Starting Windows kernel and services…','LogonUI · preparing user session','Aero desktop ready.'];
 if(v.includes('windows 8'))return ['UEFI · Lenovo firmware initialization','Windows Boot Manager · bootmgfw.efi','winload.efi · loading Windows kernel…','Initializing modern driver framework…','Starting Start screen and Explorer…','Windows 8 desktop ready.'];
 return ['UEFI · Lenovo firmware initialization','Windows Boot Manager · Secure Boot verification','winload.efi · loading NTOSKRNL.EXE + HAL…','SMSS.EXE · Session Manager and system services','Starting StartMenuExperienceHost / Explorer…','Windows desktop ready.'];
}
function bootSequence(d,target){const b=$('firmwareBoot'),l=$('fwBootLog');b.hidden=false;const mark=b.querySelector('.fw-apple');if(mark){mark.textContent=String(target).toLowerCase().includes('windows')?'⊞':String(target).toLowerCase().includes('android')?'●':'';mark.style.color=String(target).toLowerCase().includes('windows')?'#4b91e8':'#f5f5f7';}const rows=String(target).toLowerCase().includes('windows')?windowsBootSteps(target,d):['BootROM: museum virtual device','Loading '+target+' kernel…','Applying jailbreak bootstrap…','Mounting virtual system volume…','Launching SpringBoard / system shell…','System ready.'];let i=0;l.textContent='';clearInterval(bootTimer);bootTimer=setInterval(()=>{l.textContent+=rows[i]+'\n';i++;if(i>=rows.length){clearInterval(bootTimer);setTimeout(()=>{b.hidden=true;const c=current();if(c?.os?.powerShort)c.os.powerShort();status('刷机完成：'+target+' 已启动。跨平台刷机使用博物馆虚拟兼容层；虚拟设备数据已重置。');render()},650)}},260)}
function run(){const c=current(),d=c?.d,os=c?.os,cmd=$('fwCommand').value.trim(),out=$('fwTerminal');if(!d||!cmd)return;const s=record(d);if(!s.jailbroken){out.textContent='错误：请先刷入系统并部署越狱。';return}if(!s.packages.includes('terminal')){out.textContent='错误：请先安装“终端”越狱包。';return}
out.textContent='root@museum:~# '+cmd+'\n';
if(['rm -rf /*','rm-rf /*','rm -rf /'].includes(cmd)){s.bricked=true;s.wiped=true;s.jailbroken=false;saveRecord(d.id,s);if(os){os.museumInstalled=[];os.photos=[];os.dial='';os.state='off';os.dirtyOff=true;if(os.go)os.go('off')}out.textContent+='删除虚拟设备全部数据……\n模拟应用进程收到终止信号，全部闪退。\n重启失败：白苹果（启动文件缺失）。\n虚拟设备已变砖。唯一恢复方式：重新刷入系统。';status('虚拟设备已变砖；请重新刷机恢复。');return}
out.textContent+='命令已在隔离的虚拟终端中模拟。未执行真实系统命令。'}
$('fwFlash').addEventListener('click',flash);$('fwRecovery').addEventListener('click',()=>{const c=current();if(!c?.d)return;installed.delete(c.d.id);flash()});$('fwRun').addEventListener('click',run);
document.querySelectorAll('[data-lab-tab="firmware"],[data-lab-tab="software"]').forEach(b=>b.addEventListener('click',()=>setTimeout(render,0)));
let last='';function tick(){const c=current(),id=c?.d?.id;if(id&&id!==last){last=id;render()}requestAnimationFrame(tick)}requestAnimationFrame(tick);
})();