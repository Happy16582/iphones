/* Apple Vision Pro hardware catalogue: official 2024 M2 and 2025 M5 revisions. */
(function(){
 const rows=[
  {id:'vision-pro-m2-2024',name:'Apple Vision Pro (M2)',model:'A2117',year:2024,date:'2024-02-02',chip:'Apple M2 + R1',ram:'16 GB unified memory',storage:'256 / 512 GB / 1 TB',os:'visionOS 1.0',osv:1,weight:600,band:'Solo Knit Band',price:'US$3,499 起',intro:['Apple 首代空间计算设备，采用双 Micro-OLED 显示系统，双芯片由 M2 与 R1 组成。','R1 负责处理来自摄像头、传感器与麦克风的数据；本展品通过浏览器摄像头和空间界面模拟其混合现实体验。'],highlights:['双 Micro-OLED，约 2300 万像素','Apple M2 + R1 双芯片','眼动追踪与手势交互硬件','visionOS 1.0']},
  {id:'vision-pro-m5-2025',name:'Apple Vision Pro (M5)',model:'A3416',year:2025,date:'2025-10-22',chip:'Apple M5 + R1',ram:'16 GB unified memory',storage:'256 / 512 GB / 1 TB',os:'visionOS 26',osv:26,weight:600,band:'Dual Knit Band',price:'US$3,499 起',intro:['2025 年更新款 Vision Pro，升级 Apple M5 芯片、显示渲染性能与 Dual Knit Band，并搭载 visionOS 26。','外观仍延续 Vision Pro 的曲面前玻璃与铝合金框架；本展品将独立模拟其空间桌面与环境透视。'],highlights:['Apple M5 + R1 双芯片','visionOS 26','Dual Knit Band','最高 120Hz 显示刷新率']}
 ];
 window.PHONES.push(...rows.map((r,i)=>({
  ...r,family:'vision-pro',dims:[95,150,105],weight:r.weight,material:'铝合金框架、层压玻璃前盖、织物头带',connector:'外接电池连接线 / USB-C 电源适配器',network:'Wi‑Fi 6 / Bluetooth 5.3',camera:'立体主摄像头系统（浏览器后置摄像头模拟透视）',frontCamera:'TrueDepth 与眼动追踪摄像头系统',display:{inch:0,pts:[3660,3200],res:'双眼合计约 2300 万像素',ppi:0,tech:'双 Micro-OLED 空间显示系统',r:0,y:0},colors:[{name:'银色 / 黑色玻璃',frame:'#aeb4bd',back:'#777e88',front:'#08090c'}],buttons:{power:'top',powerX:0,powerLen:0,vol:true,mute:false},front:{cam:{x:0,y:0}},rear:{lenses:[]},back:{style:'vision-pro'},visionPro:true,band:r.band,connectorNote:'外接电池组',sensors:'12 个摄像头、5 个传感器、6 个麦克风（按代际配置）'
 })));
})();