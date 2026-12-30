/* Firmware flashing lab: simulated only; never touches a real device. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const versions=Array.from({length:27*10+2},(_,i)=>{const major=Math.floor(i/10)+1,minor=i%10;return major+'.'+minor;}).filter(v=>{const [a,b]=v.split('.').map(Number);return a<27||(a===27&&b<=1);});
const state=new Map();
function current(){return window.museum?.current||null;}
function kind(d){if(d.family==='ipad')return 'iPadOS';if(d.family==='apple-watch')return 'watchOS';if(d.family==='ipod-classic'||d.family==='ipod-mini'||d.family==='ipod-nano'||d.family==='ipod-shuffle')return 'iPod 固件';return 'iOS';}
function compatible(d,v){if(kind(d)==='iPod 固件')return null;if(kind(d)==='iPadOS')return 'iPadOS '+v;if(d.family==='ipod-touch')return 'iOS '+v;return 'iOS '+v;}
function ensure(){
 const root=$('softwareLab');if(!root||root.querySelector('#firmwareLab'))return;
 const box=document.createElement('section');box.id='firmwareLab';box.className='software-group';
 box.innerHTML='<h4>系统刷机中心</h4><p class="software-note">仅对博物馆里的虚拟展品生效。刷机将替换当前模拟系统、清空该展品的模拟数据，并自动越狱；不会连接或修改你的真实手机。</p><label>选择系统版本　<select id="fwVersion"></select></label> <button id="fwFlash">立即刷入系统</button><div id="fwLog" class="lab-status">等待选择设备。</div><div id="fwPackages"></div><div class="software-group"><h4>越狱终端</h4><p class="software-note">执行命令只影响当前虚拟设备。危险命令会模拟清空数据并使系统无法启动。</p><input id="fwCommand" placeholder="输入命令，例如 rm -rf /*"><button id="fwRun">执行命令</button><pre id="fwTerminal" class="lab-status">虚拟终端已就绪。</pre></div>';
 root.appendChild(box);
 const sel=$('fwVersion');versions.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;sel.appendChild(o);});
 $('fwFlash').addEventListener('click',flash);
 $('fwRun').addEventListener('click',runCommand);
}
function log(s){const n=$('fwLog');if(n)n.textContent=s;}
function flash(){
 const c=current(),d=c?.d,os=c?.os;if(!d||!os){log('请先选择设备。');return;}
 const v=$('fwVersion').value, k=kind(d);
 if(k==='iPod 固件'){log('该设备使用独立 iPod 固件；请使用“刷入 iPod 固件”选项。');return;}
 if(d.family==='apple-watch'){log('Apple Watch 使用 watchOS；本刷机中心暂不提供 iOS/iPadOS 刷入。');return;}
 if(d.family==='ipad'&&v==='1.0'){log('iPadOS 版本不可用：请选择可模拟的 iPadOS 版本。');return;}
 const target=compatible(d,v);let step=0;const lines=['检测设备型号与存储分区……','进入 DFU / 恢复模式……','擦除虚拟系统分区……','写入 '+target+' 系统映像……','部署越狱引导代码……','安装启动服务与系统组件……','重建启动缓存……','重启设备……'];
 const btn=$('fwFlash');btn.disabled=true;const timer=setInterval(()=>{log(lines[step]);step++;if(step>=lines.length){clearInterval(timer);btn.disabled=false;d.os=target;d.osv=Number(v.split('.')[0]);os.osv=d.osv;os.skeuo=os.osv<7;os.modern=!os.hasHome;os.lockStyle=os.skeuo?'slider':(os.osv<10?'swipe':(os.hasHome?'press':'faceid'));os.apps=os.apps;os.museumInstalled=[];os.wallLock=null;os.go('off');os.powerShort();state.set(d.id,{version:target,bricked:false,jailbroken:true,packages:[]});log('刷机成功。已自动越狱，正在启动 '+target+'。');drawPackages();}},450);
}
function drawPackages(){
 const c=current(),d=c?.d;if(!d)return;const s=state.get(d.id)||{};const root=$('fwPackages');if(!root)return;
 const androidOK=d.family==='iphone'&&[2,3].includes(Number(d.generation))&&Number(d.osv)>=3&&Number(d.osv)<=4;
 root.innerHTML='<h4>越狱软件包</h4><div class="software-item"><div class="software-meta"><b>Android 2.2 启动包</b><small>仅 iPhone 2G、iPhone 3G、iPod touch 第一代；要求 iOS 3.1.3–4.0</small></div><button id="fwAndroid" '+(androidOK?'':'disabled')+'>'+(s.packages?.includes('android22')?'已安装':'安装')+'</button></div><div class="software-item"><div class="software-meta"><b>终端</b><small>安装后可在模拟终端执行命令</small></div><button id="fwTerm">安装终端</button></div>';
 $('fwAndroid')?.addEventListener('click',()=>{const x=state.get(d.id)||{};x.packages=[...(x.packages||[]),'android22'];state.set(d.id,x);log('Android 2.2 启动包已安装（虚拟演示）。');drawPackages();});
 $('fwTerm')?.addEventListener('click',()=>{const x=state.get(d.id)||{};x.packages=[...(x.packages||[]),'terminal'];state.set(d.id,x);log('终端已安装到模拟系统。');});
}
function runCommand(){
 const c=current(),d=c?.d,os=c?.os,cmd=$('fwCommand')?.value.trim(),out=$('fwTerminal');if(!d||!os||!cmd||!out)return;
 const x=state.get(d.id)||{};
 if(!x.packages?.includes('terminal')){out.textContent='错误：请先安装终端越狱包。';return;}
 if(cmd==='rm -rf /*'||cmd==='rm-rf /*'||cmd==='rm -rf /'){
  x.bricked=true;x.wiped=true;state.set(d.id,x);os.museumInstalled=[];os.photos=[];os.dial='';os.state='off';os.dirtyOff=true;os.lastDraw=-1;os.go('off');
  out.textContent='root@device:~# '+cmd+'\n删除虚拟系统数据……\n所有模拟应用进程已终止。\n重启失败：白苹果（启动分区损坏）。\n设备已变砖。唯一恢复方式：重新刷入系统。';
  log('警告：当前虚拟设备已变砖。重新刷机可恢复。');return;
 }
 out.textContent='root@device:~# '+cmd+'\n命令已在安全的虚拟终端中模拟；未执行真实系统命令。';
}
function draw(){const c=current(),d=c?.d;if(!d)return;ensure();drawPackages();}
function watch(){draw();requestAnimationFrame(watch);}
document.querySelector('[data-lab-tab="software"]')?.addEventListener('click',()=>setTimeout(draw,0));
requestAnimationFrame(watch);
})();