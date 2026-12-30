/* Non-touch iPod catalogue: Classic, mini, nano and shuffle. These devices use iPod firmware, never iOS. */
(function(){
'use strict';
const colors={silver:{name:'银色',frame:'#bfc2c7',back:'#c8cbd0',front:'black'},black:{name:'黑色',frame:'#252629',back:'#202124',front:'black'},white:{name:'白色',frame:'#e8e8e6',back:'#eeeeec',front:'white'},blue:{name:'蓝色',frame:'#4a83b8',back:'#4a83b8',front:'white'},pink:{name:'粉色',frame:'#d88e9c',back:'#d88e9c',front:'white'},green:{name:'绿色',frame:'#82a78a',back:'#82a78a',front:'white'},red:{name:'红色',frame:'#bd3039',back:'#bd3039',front:'white'},purple:{name:'紫色',frame:'#8b6aa8',back:'#8b6aa8',front:'white'},orange:{name:'橙色',frame:'#e58b35',back:'#e58b35',front:'white'},yellow:{name:'黄色',frame:'#e3c34d',back:'#e3c34d',front:'black'},graphite:{name:'深空灰',frame:'#55565a',back:'#55565a',front:'black'}};
const specs=[
['classic-1','Classic',1,2001,'A1019','iPod（第一代）',102,61.8,19.9,5,160,128,'5 / 10 GB','机械滚轮 + 触摸式按键','FireWire / 30 针','银色'],
['classic-2','Classic',2,2002,'A1019','iPod（第二代）',102,61.8,19.9,5,160,128,'10 / 20 GB','触摸式滚轮','FireWire / 30 针','银色'],
['classic-3','Classic',3,2003,'A1040','iPod（第三代）',104,60.9,15.7,5,160,128,'10 / 15 / 20 / 30 / 40 GB','触摸式滚轮 + 四枚触摸按键','30 针','白色'],
['classic-4','Classic',4,2004,'A1059','iPod（第四代）',104,60.9,14.5,5,160,128,'20 / 40 GB','Click Wheel','30 针','白色'],
['classic-5','Classic',5,2005,'A1136','iPod（第五代）',103.5,61.8,11,2.5,320,240,'30 / 60 / 80 GB','Click Wheel + 彩色屏幕','30 针','黑色'],
['classic-6','Classic',6,2007,'A1238','iPod classic（第六代）',103.5,61.8,10.5,2.5,320,240,'80 / 160 GB','铝合金 Click Wheel','30 针','银色'],
['classic-7','Classic',7,2009,'A1238','iPod classic（第七代）',103.5,61.8,10.5,2.5,320,240,'160 GB','铝合金 Click Wheel','30 针','银色'],
['mini-1','mini',1,2004,'A1051','iPod mini（第一代）',91.4,50.8,12.7,1.67,138,110,'4 GB','彩色 Click Wheel','30 针','银色'],
['mini-2','mini',2,2005,'A1051','iPod mini（第二代）',91.4,50.8,12.7,1.67,138,110,'4 / 6 GB','彩色 Click Wheel','30 针','蓝色'],
['nano-1','nano',1,2005,'A1137','iPod nano（第一代）',90,40,6.9,1.5,176,132,'1 / 2 / 4 GB','Click Wheel','30 针','黑色'],
['nano-2','nano',2,2006,'A1199','iPod nano（第二代）',90,40,6.5,1.5,176,132,'2 / 4 / 8 GB','铝合金 Click Wheel','30 针','蓝色'],
['nano-3','nano',3,2007,'A1236','iPod nano（第三代）',69.8,52.3,6.5,2,320,240,'4 / 8 GB','宽屏 + Click Wheel','30 针','银色'],
['nano-4','nano',4,2008,'A1285','iPod nano（第四代）',90.7,38.7,6.2,2,240,320,'8 / 16 GB','弧面宽屏 + Click Wheel','30 针','紫色'],
['nano-5','nano',5,2009,'A1320','iPod nano（第五代）',90.7,38.7,6.2,2.2,240,376,'8 / 16 GB','摄像头 + Click Wheel','30 针','蓝色'],
['nano-6','nano',6,2010,'A1366','iPod nano（第六代）',37.5,40.9,8.8,1.54,240,240,'8 / 16 GB','多点触控方屏','30 针','银色'],
['nano-7','nano',7,2012,'A1446','iPod nano（第七代）',76.5,39.6,5.4,2.5,240,432,'16 GB','多点触控 + Home 键','Lightning','蓝色'],
['shuffle-1','shuffle',1,2005,'A1112','iPod shuffle（第一代）',84,25,8.4,0,0,0,'512 MB / 1 GB','实体播放控制 + 可拆卸 USB-A 插头','USB-A 插头','白色'],
['shuffle-2','shuffle',2,2006,'A1204','iPod shuffle（第二代）',41.2,27.3,10.5,0,0,0,'1 / 2 GB','夹扣式机身 + 实体控制','USB Dock','银色'],
['shuffle-3','shuffle',3,2009,'A1271','iPod shuffle（第三代）',45.2,17.5,7.8,0,0,0,'2 / 4 GB','机身按键 + VoiceOver','3.5mm USB 耳机适配器','银色'],
['shuffle-4','shuffle',4,2010,'A1373','iPod shuffle（第四代）',29,31.6,8.7,0,0,0,'2 GB','圆形方向控制 + VoiceOver','USB Dock','蓝色']
];
const items=specs.map(([id,type,generation,year,modelNumber,name,h,w,th,inch,pw,ph,storage,control,connector,color])=>{
 const shuffle=type==='shuffle', nano=type==='nano', classic=type==='Classic';
 const c=colors[color.toLowerCase()]||colors[color.toLowerCase()]||colors.silver;
 const screen=!shuffle;
 const palette=(nano&&generation===7)?['blue','graphite','purple','green','yellow','pink','red','silver'].map(k=>colors[k]):[c];
 const screenPts=screen?[Math.max(120,pw),Math.max(100,ph)]:[160,128];
 return {id:'ipod-'+id,family:'ipod-'+type.toLowerCase(),ipodType:type.toLowerCase(),generation,modelNumber,name,year,date:String(year)+'-09-01',
 tagline:shuffle?'小巧、轻便，专注音乐播放。':'经典 iPod Click Wheel 音乐体验。',
 dims:[h,w,th],weight:shuffle?15:(classic?140: (nano?40:102)),
 display:{inch,pts:screenPts,y:(classic||type==='mini'||(nano&&generation<=5))?h*.22:(nano&&generation===7)?3.5:0,res:screen?pw+' × '+ph:'无屏幕',ppi:screen?Math.round(Math.sqrt(pw*pw+ph*ph)/(inch*25.4))||120:0,tech:screen?'单色 / 彩色 LCD':'无显示屏',r:screen?2:0},
 noScreen:!screen,corner:shuffle?5:7,exp:2,profile:(shuffle&&generation===1)?'plastic':'round',round:{f:0.9,b:1.2,n:2.4,glassBack:false},
 front:{home:(type==='nano'&&generation===7)?'plain':null,homeD:7,ear:null,cam:null},rear:{lenses:[],flash:[]},
 buttons:{power:'top',powerX:Math.max(5,w*.18),powerLen:Math.min(9,w*.22),mute:null,vol:(nano&&generation===7)?'pill':null,volY:(nano&&generation===7)?[22,31]:null,volLen:(nano&&generation===7)?7:null},
 port:shuffle?(generation===1?'usb-a-male':generation===3?'shuffle-audio':'shuffle-dock'):(connector==='Lightning'?'lightning':'30pin'),jack:shuffle?'bottom':'bottom',
 back:{style:'ipod-classic',logoY:.35,text:true},frameMat:(shuffle&&generation===1)?'plasticGloss':'aluminum',backMat:(shuffle&&generation===1)?'plasticGloss':'aluminum',bezel:true,
 os:shuffle?'iPod shuffle 固件':(classic?'iPod classic 固件':(type==='mini'?'iPod mini 固件':'iPod nano 固件')),osv:generation,
 colors:palette.map(v=>({name:v.name,frame:v.frame,back:v.back,front:v.front})),
 chip:'Apple iPod 专用播放器芯片',ram:'专用播放器内存',storage, camera:shuffle?'无':'无',frontCamera:'无',
 material:'铝合金机身',connector,network:'无蜂窝网络 / 无 Wi-Fi',
 price:'停产产品',intro:[name+' 属于非 Touch iPod 产品线，使用专用 iPod 固件与实体音乐控制逻辑，不运行 iOS。','主要交互：'+control+'。'],
 highlights:[control,storage,connector,'非 iOS 固件'],ipodControl:control,ipodWheel:!shuffle&&!(nano&&generation>=6),wheelStyle:classic?(generation===1?'mechanical':generation===2?'touch-wheel':generation===3?'touch-buttons':'click-wheel'):(type==='mini'||(nano&&generation<=5)?'click-wheel':'none'),ipodMenu:!shuffle
 };
});
window.PHONES.push(...items);
window.NON_TOUCH_IPODS=items;
})();
