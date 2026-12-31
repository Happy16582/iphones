/* Era-aware software catalog and simulated jailbreak lab. */
(function(){
'use strict';
const GAMES=[
 {id:'monkeyball',name:'Super Monkey Ball',year:2008,from:2007,to:2009,genre:'体感街机',color:'#f3b84b'},
 {id:'taptap',name:'Tap Tap Revenge',year:2008,from:2007,to:2009,genre:'音乐节奏',color:'#b66bff'},
 {id:'doodlejump',name:'Doodle Jump',year:2009,from:2008,to:2011,genre:'跳跃闯关',color:'#8bd45a'},
 {id:'angrybirds',name:'愤怒的小鸟',year:2009,from:2009,to:2013,genre:'物理益智',color:'#ef654f'},
 {id:'fruitninja',name:'水果忍者',year:2010,from:2010,to:2014,genre:'动作街机',color:'#ff9b38'},
 {id:'cuttherope',name:'割绳子',year:2010,from:2010,to:2014,genre:'物理解谜',color:'#65ce83'},
 {id:'templerun',name:'Temple Run',year:2011,from:2011,to:2015,genre:'跑酷',color:'#d5a05a'},
 {id:'subwaysurfers',name:'地铁跑酷',year:2012,from:2012,to:2020,genre:'跑酷',color:'#47c8ef'},
 {id:'candycrush',name:'糖果传奇',year:2012,from:2012,to:2018,genre:'三消',color:'#ec75ba'},
 {id:'clashofclans',name:'部落冲突',year:2012,from:2012,to:2022,genre:'策略',color:'#c98b4d'},
 {id:'flappybird',name:'Flappy Bird',year:2013,from:2013,to:2015,genre:'点击反应',color:'#8dd16b'},
 {id:'monumentvalley',name:'纪念碑谷',year:2014,from:2014,to:2018,genre:'视觉解谜',color:'#e6a5d0'},
 {id:'crossyroad',name:'天天过马路',year:2014,from:2014,to:2020,genre:'街机',color:'#f2c75b'},
 {id:'pokemongo',name:'Pokémon GO',year:2016,from:2016,to:2022,genre:'AR 探索',color:'#f5bd42'},
 {id:'pubgmobile',name:'和平精英 / PUBG Mobile',year:2018,from:2018,to:2026,genre:'多人竞技',color:'#e7a45a'},
 {id:'amongus',name:'Among Us',year:2018,from:2019,to:2026,genre:'社交推理',color:'#d96a62'},
 {id:'genshin',name:'原神',year:2020,from:2020,to:2026,genre:'开放世界',color:'#77c9e8'},
 {id:'roblox',name:'Roblox',year:2012,from:2015,to:2026,genre:'沙盒创作',color:'#e8e8e8'}
];
const APPS=[
 {id:'facebook',name:'Facebook',year:2008,from:2007,to:2012,genre:'社交'},
 {id:'twitter',name:'Twitter',year:2008,from:2007,to:2014,genre:'社交'},
 {id:'whatsapp',name:'WhatsApp',year:2009,from:2009,to:2026,genre:'通讯'},
 {id:'instagram',name:'Instagram',year:2010,from:2010,to:2026,genre:'照片 / 社交'},
 {id:'wechat',name:'微信',year:2011,from:2011,to:2026,genre:'通讯 / 支付'},
 {id:'spotify',name:'Spotify',year:2011,from:2011,to:2026,genre:'音乐'},
 {id:'tiktok',name:'TikTok',year:2017,from:2017,to:2026,genre:'短视频'},
 {id:'chatgpt',name:'ChatGPT',year:2023,from:2023,to:2026,genre:'AI 助手'}
];
const JAILBREAK=[
 {id:'installer',name:'Installer.app',year:2007,genre:'早期越狱软件安装器'},
 {id:'cydia',name:'Cydia',year:2008,genre:'越狱软件商店'},
 {id:'winterboard',name:'WinterBoard',year:2008,genre:'主题美化'},
 {id:'ifile',name:'iFile',year:2009,genre:'文件管理'},
 {id:'activator',name:'Activator',year:2010,genre:'手势增强'},
 {id:'filza',name:'Filza',year:2015,genre:'高级文件管理'},
 {id:'tweaks',name:'系统插件管理器',year:2012,genre:'系统定制'}
];
const ALL=[...GAMES.map(x=>({...x,type:'game'})),...APPS.map(x=>({...x,type:'app'})),...JAILBREAK.map(x=>({...x,type:'jailbreak'}))];
window.MUSEUM_SOFTWARE_BY_ID=Object.fromEntries(ALL.map(x=>[x.id,x]));
const $=id=>document.getElementById(id);
let active=null,lastId=null,progressTimer=null;
const installedByDevice=new Map(),jailbrokenByDevice=new Map();
function device(){const current=window.museum?.current;return current?.d?current:null;}
function catalogFor(d){if(!d?.d)return [];return ALL.filter(x=>d.d.year>=x.from&&d.d.year<=x.to&&x.year<=d.d.year);}
function isInstalled(d,id){return (installedByDevice.get(d.d.id)||[]).includes(id);}
function draw(){
 const d=device(),root=$('softwareLab');if(!root)return;
 if(!d){root.innerHTML='<div class="lab-status">请先选择一台 iPhone 或 iPod touch 展品。</div>';return;}
 if(d!==active){active=d;lastId=d.d.id;}
 const jb=!!jailbrokenByDevice.get(d.d.id),list=catalogFor(d.d);
 const groups=[['时代热门游戏',list.filter(x=>x.type==='game')],['时代常用应用',list.filter(x=>x.type==='app')],['越狱扩展',[...JAILBREAK.filter(x=>x.year<=d.d.year&&d.d.year>=2008),{id:'virtualmachine',name:'虚拟机',year:2026,genre:'隔离设备模拟 / 虚拟源码实验'}]]];
 root.innerHTML=`
 <div class="software-device"><b>${d.d.name}</b><span>${d.d.year} 年 · ${d.d.os}</span></div>
 <div class="jailbreak-card"><div><b>搞机 / 越狱实验室</b><small>${jb?'已越狱 · 可安装扩展':'当前为原厂系统 · 越狱可解锁扩展安装'}</small></div><button id="jbAction" ${jb?'class="done"':''}>${jb?'恢复原厂系统':'开始越狱'}</button></div>
 <div class="jb-progress" id="jbProgress" hidden><div id="jbProgressFill"></div><small id="jbProgressText">正在检查设备……</small></div>
 <p class="software-note">按该机型上市年份筛选当时已出现的软件。这里是博物馆内的离线交互演示，不会连接真实 App Store，也不会修改真实设备。</p>
 ${groups.map(([title,items])=>`<section class="software-group"><h4>${title}</h4>${items.length?items.map(x=>`<article class="software-item"><div class="software-icon ${x.type}">${x.type==='game'?'🎮':x.type==='jailbreak'?'🛠️':'📱'}</div><div class="software-meta"><b>${x.name}</b><small>${x.year} · ${x.genre}</small></div><button data-install="${x.id}" ${x.type==='jailbreak'&&!jb?'disabled':''}>${isInstalled(d,x.id)?'已安装 · 打开':x.type==='jailbreak'&&!jb?'需越狱':'安装'}</button></article>`).join(''):'<small class="empty-software">该机型年代暂无对应条目。</small>'}</section>`).join('')}
 <div class="software-installed"><b>已安装到主屏幕</b><span>${(installedByDevice.get(d.d.id)||[]).map(id=>ALL.find(x=>x.id===id)?.name||id).join(' · ')||'尚未安装应用'}</span></div>`;
 root.querySelector('#jbAction').addEventListener('click',()=>toggleJailbreak(d));
 root.querySelectorAll('[data-install]').forEach(btn=>btn.addEventListener('click',()=>install(d,btn.dataset.install)));
}
function install(d,id){
 const app=id==='virtualmachine'?{id:'virtualmachine',name:'虚拟机',type:'jailbreak'}:ALL.find(x=>x.id===id);if(!app)return;
 if(app.type==='jailbreak'&&!jailbrokenByDevice.get(d.d.id))return;
 const list=installedByDevice.get(d.d.id)||[];
 if(list.includes(id)){
  if(app.type==='jailbreak')d.os.openApp(id);
  return;
 }
 list.push(id);installedByDevice.set(d.d.id,list);
 if(app.type==='game'||app.type==='app'||app.type==='jailbreak')d.os.installMuseumApp(app);
 draw();
}
function toggleJailbreak(d){
 const id=d.d.id,btn=$('jbAction');
 if(jailbrokenByDevice.get(id)){
  jailbrokenByDevice.delete(id);installedByDevice.set(id,(installedByDevice.get(id)||[]).filter(k=>!JAILBREAK.some(x=>x.id===k)));
  draw();return;
 }
 if(d.d.year<2008 && d.d.family!=='ipod-touch'){const p=$('jbProgress');p.hidden=false;$('jbProgressText').textContent='该早期 iPhone 需要专用引导流程；当前演示暂不支持该版本。';return;}
 const box=$('jbProgress'),fill=$('jbProgressFill'),txt=$('jbProgressText');box.hidden=false;let n=0;btn.disabled=true;
 const stages=d.d.family==='ipod-touch'&&d.d.generation===1?['识别 iPod touch 第一代固件……','模拟早期引导漏洞……','安装 Installer / 越狱环境……','重启并验证扩展环境……']:['检查机型与系统版本……','模拟进入引导模式……','模拟写入越狱环境……','重启并验证扩展环境……'];
 clearInterval(progressTimer);progressTimer=setInterval(()=>{
  n++;fill.style.width=(n/4*100)+'%';txt.textContent=stages[n-1]||'完成';
  if(n>=4){clearInterval(progressTimer);jailbrokenByDevice.set(id,true);btn.disabled=false;draw();}
 },550);
}
let last=null;function watch(){const d=device();if(d&&d!==last){last=d;active=null;draw();}requestAnimationFrame(watch);}
document.querySelector('[data-lab-tab="software"]')?.addEventListener('click',draw);
requestAnimationFrame(watch);
})();
