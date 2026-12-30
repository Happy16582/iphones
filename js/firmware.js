/* Museum firmware simulator. All operations are confined to in-memory virtual exhibit state. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const installed=new Map();
const versions=Array.from(new Set([...Array.from({length:272},(_,i)=>{const major=Math.floor(i/10)+1,minor=i%10;return major+'.'+minor;}).filter(v=>{const [a,b]=v.split('.').map(Number);return a<27||(a===27&&b<=1);}), '3.1.3'])).sort((a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||(x[1]||0)-(y[1]||0)||(x[2]||0)-(y[2]||0)});
const ipodVersions=['iPod software 1.0','iPod software 1.1','iPod software 1.2','iPod software 2.0','iPod software 2.1','iPod software 2.2','iPod software 3.0','iPod software 3.1','iPod software 3.1.1','iPod software 3.1.2','iPod software 3.1.3','iPod software 4.0','iPod software 4.1','iPod software 5.0','iPod software 5.1','iPod software 6.0','iPod software 7.0'];
const watchVersions=Array.from({length:12},(_,i)=>'watchOS '+(1+i)+'.0');
const ipadLegacy=new Set(['ipad-1','ipad-2','ipad-3','ipad-4','ipad-5','ipad-6']);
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
<label class="fw-field">刷入系统类型<select id="fwFamily"><option value="iOS">iOS</option><option value="iPadOS">iPadOS</option><option value="watchOS">watchOS</option><option value="iPod">iPod 固件</option></select></label><label class="fw-field">系统版本<select id="fwVersion"></select></label><p class="fw-note" id="fwCompatibility">可跨设备刷入博物馆内置系统。不同硬件与系统组合会以模拟兼容模式启动。</p>
<div class="fw-grid"><button id="fwFlash" class="primary">刷入系统</button><button id="fwRecovery">恢复出厂 / 重刷</button></div>
<div class="fw-progress"><i id="fwProgress"></i></div><pre id="fwLog" class="fw-console">刷机中心就绪。请选择设备与系统版本。</pre>
<h4>内置越狱包</h4><div id="fwPackages"></div>
<h4>越狱终端</h4><p class="fw-note">安装终端包后可执行模拟命令。危险命令仅影响当前展品的虚拟数据。</p>
<div class="fw-grid"><input id="fwCommand" placeholder="输入命令，例如 rm -rf /*"><button id="fwRun">执行</button></div><pre id="fwTerminal" class="fw-console">虚拟终端未启动。请先刷入系统并安装终端包。</pre>`;
const boot=document.createElement('div');boot.id='firmwareBoot';boot.hidden=true;boot.innerHTML='<div class="fw-boot-inner"><div class="fw-apple"></div><div class="fw-boot-log" id="fwBootLog"></div></div>';$('stage').appendChild(boot);
let busy=false,bootTimer=null;
function current(){return window.museum?.current||null}
function typeOf(d){if(d.family==='ipad')return 'iPadOS';if(d.family==='apple-watch')return 'watchOS';if(d.family?.startsWith('ipod-')&&d.family!=='ipod-touch')return 'iPod 固件';return 'iOS'}
function touch(d){return d.family==='ipod-touch'}
function defaultVersion(d){const s=String(d.os||'');const m=s.match(/(\d+(?:\.\d+)?)/);return m?m[1]:(d.family==='ipad'?'18.0':d.family==='apple-watch'?'11.0':'18.0')}
function eligibleAndroid(d,v){const id=d.id||'';return ['iphone','iphone-3g'].includes(id)||touch(d)&&Number(d.generation)===1 ? (['iphone','iphone-3g'].includes(id)||Number(d.generation)===1)&&Number(v)>=3.13&&Number(v)<=4 : false}
function familyOptions(){const f=$('fwFamily');if(!f.dataset.ready){f.dataset.ready='1';f.addEventListener('change',()=>setOptions(current()?.d));}}
function setOptions(d){familyOptions();const f=$('fwFamily');if(!f.dataset.initialized){f.value=typeOf(d)==='iPod 固件'?'iPod':typeOf(d);f.dataset.initialized='1'}const kind=f.value;const arr=kind==='iPod'?ipodVersions:kind==='watchOS'?watchVersions:versions;const sel=$('fwVersion');sel.innerHTML='';arr.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;sel.appendChild(o)});const dv=defaultVersion(d);if(kind==='iPod'){const n=Number(d.osv)||3;sel.selectedIndex=Math.min(arr.length-1,Math.max(0,n-1))}else if(kind==='watchOS'){const n=Number(d.osv)||10;sel.selectedIndex=Math.min(arr.length-1,Math.max(0,n-1))}else if(arr.includes(dv))sel.value=dv;$('fwCompatibility').textContent='当前设备：'+d.name+'。可刷入 iOS、iPadOS、watchOS 或 iPod 固件；跨系列刷入将进入虚拟兼容模式。';}
function status(s){$('fwLog').textContent=s}
function record(d){return installed.get(d.id)||{packages:[],bricked:false,jailbroken:false,version:d.os||'未知'}}
function render(){const c=current(),d=c?.d,os=c?.os;if(!d)return;const s=record(d);$('fwDevice').textContent=d.name+' · '+typeOf(d)+' · 当前系统：'+(s.version||d.os||'未知');setOptions(d);drawPackages(d);window.__firmwareHomeFallback=!!(s.jailbroken&&os&&!os.hasHome&&s.systemFamily==='iOS'&&Number(os.osv)<10);const vol=$('bVolUp');if(vol&&window.__firmwareHomeFallback){vol.querySelector('span').textContent='长按：模拟 Home 键';vol.title='长按音量加：模拟主屏幕键'} }
function drawPackages(d){const r=$('fwPackages'),s=record(d),v=s.version||d.os||'';const ios=(s.systemFamily||typeOf(d))==='iOS';const android=ios&&(['iphone','iphone-3g'].includes(d.id)||(touch(d)&&Number(d.generation)===1))&&/3\.1\.3|4\.0/.test(v);
const packs=[{id:'android22',name:'Android 2.2 启动包',desc:'仅 iPhone 2G、iPhone 3G、iPod touch 第一代；要求 iOS 3.1.3–4.0。',ok:android},{id:'terminal',name:'终端',desc:'安装命令行应用，可操作当前虚拟设备的数据。',ok:true}];
r.innerHTML=packs.map(p=>'<div class="fw-package"><div><b>'+p.name+'</b><small>'+p.desc+'</small></div><button data-pack="'+p.id+'" '+(!p.ok?'disabled':'')+'>'+(s.packages.includes(p.id)?'已安装':'安装包')+'</button></div>').join('');
r.querySelectorAll('[data-pack]').forEach(b=>b.addEventListener('click',()=>{const x=record(d);if(!x.packages.includes(b.dataset.pack))x.packages.push(b.dataset.pack);installed.set(d.id,x);drawPackages(d);$('fwTerminal').textContent=b.dataset.pack==='terminal'?'root@museum:~# 虚拟终端已启动。':'Android 2.2 启动环境已部署（模拟）。';}));}
function flash(){const c=current(),d=c?.d,os=c?.os;if(!d||!os){status('请先选择设备。');return}if(busy)return;const kind=$('fwFamily').value,v=$('fwVersion').value;const target=kind==='iPod'?v:kind+' '+v;const prev=record(d);busy=true;$('fwFlash').disabled=true;$('fwRecovery').disabled=true;
const lines=['USB 设备已连接：'+d.name,'读取设备标识符与硬件配置……','检查固件映像：'+target,'进入恢复模式 / DFU……','擦除虚拟用户数据分区……','写入系统映像与固件组件……','校验系统映像签名（博物馆模拟）……','部署越狱引导代码……','安装启动服务、系统组件与兼容层……','重建启动缓存与系统快照……','设备重启……'];
let i=0;$('fwProgress').style.width='0%';$('fwLog').textContent='';const timer=setInterval(()=>{status($('fwLog').textContent+'\n'+lines[i]);$('fwProgress').style.width=Math.round((i+1)/lines.length*100)+'%';i++;if(i>=lines.length){clearInterval(timer);busy=false;$('fwFlash').disabled=false;$('fwRecovery').disabled=false;const x={version:target,systemFamily:kind,packages:[],bricked:false,jailbroken:true};installed.set(d.id,x);d.os=target;d.osv=Number((v.match(/\\d+/)||['1'])[0]);window.__firmwareHomeFallback=!!(kind==='iOS'&&!os.hasHome&&os.osv<10);if(kind==='iOS'||kind==='iPadOS'){os.osv=d.osv;os.skeuo=os.osv<7;os.modern=os.osv>=7;os.dirtyOff=false;os.museumInstalled=[];}if(os.go)os.go('off');render();bootSequence(d,target)}},380)}
function bootSequence(d,target){const b=$('firmwareBoot'),l=$('fwBootLog');b.hidden=false;const rows=['BootROM: museum virtual device','Loading '+target+' kernel…','Applying jailbreak bootstrap…','Mounting virtual system volume…','Launching SpringBoard / system shell…','System ready.'];let i=0;l.textContent='';clearInterval(bootTimer);bootTimer=setInterval(()=>{l.textContent+=rows[i]+'\n';i++;if(i>=rows.length){clearInterval(bootTimer);setTimeout(()=>{b.hidden=true;const c=current();if(c?.os?.powerShort)c.os.powerShort();status('刷机完成：'+target+' 已启动，自动越狱已部署。虚拟设备数据已重置。');render()},650)}},260)}
function run(){const c=current(),d=c?.d,os=c?.os,cmd=$('fwCommand').value.trim(),out=$('fwTerminal');if(!d||!cmd)return;const s=record(d);if(!s.jailbroken){out.textContent='错误：请先刷入系统并部署越狱。';return}if(!s.packages.includes('terminal')){out.textContent='错误：请先安装“终端”越狱包。';return}
out.textContent='root@museum:~# '+cmd+'\n';
if(['rm -rf /*','rm-rf /*','rm -rf /'].includes(cmd)){s.bricked=true;s.wiped=true;s.jailbroken=false;installed.set(d.id,s);if(os){os.museumInstalled=[];os.photos=[];os.dial='';os.state='off';os.dirtyOff=true;if(os.go)os.go('off')}out.textContent+='删除虚拟设备全部数据……\n模拟应用进程收到终止信号，全部闪退。\n重启失败：白苹果（启动文件缺失）。\n虚拟设备已变砖。唯一恢复方式：重新刷入系统。';status('虚拟设备已变砖；请重新刷机恢复。');return}
out.textContent+='命令已在隔离的虚拟终端中模拟。未执行真实系统命令。'}
$('fwFlash').addEventListener('click',flash);$('fwRecovery').addEventListener('click',()=>{const c=current();if(!c?.d)return;installed.delete(c.d.id);flash()});$('fwRun').addEventListener('click',run);
document.querySelectorAll('[data-lab-tab="firmware"],[data-lab-tab="software"]').forEach(b=>b.addEventListener('click',()=>setTimeout(render,0)));
let last='';function tick(){const c=current(),id=c?.d?.id;if(id&&id!==last){last=id;render()}requestAnimationFrame(tick)}requestAnimationFrame(tick);
})();