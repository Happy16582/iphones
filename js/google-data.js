/* Google Android 博物馆目录：Nexus 与 Pixel 手机、折叠屏和平板。尺寸单位 mm。 */
(() => {
  const palette = {
    dark: {name:'Just Black / 黑色',frame:'#25262a',back:'#202124',front:'black'},
    silver:{name:'Clearly White / 银白',frame:'#d8d9dc',back:'#e8e9eb',front:'black'},
    blue:{name:'Sorta Seafoam / 蓝绿',frame:'#8ba6a0',back:'#9bb8b0',front:'black'},
    coral:{name:'珊瑚色',frame:'#e58d7d',back:'#eaa091',front:'black'},
    porcelain:{name:'Porcelain / 乳白',frame:'#ddd9cf',back:'#e7e3da',front:'black'},
    obsidian:{name:'Obsidian / 黑曜石',frame:'#343438',back:'#292a2e',front:'black'},
    hazel:{name:'Hazel / 榛果绿',frame:'#747b67',back:'#858c78',front:'black'}
  };
  const rows = [
    // Nexus phones
    ['nexus-one','Nexus One',2010,'2010-01-05',[119,59.8,11.5],130,3.7,480,800,252,'2.1','Qualcomm Snapdragon S1','512 MB','512 MB','500 万像素','legacy'],
    ['nexus-s','Nexus S',2010,'2010-12-16',[123.9,63,10.9],129,4,480,800,233,'2.3','Samsung Hummingbird','512 MB','16 GB','500 万像素','legacy'],
    ['galaxy-nexus','Galaxy Nexus',2011,'2011-11-17',[135.5,67.9,8.9],135,4.65,720,1280,316,'4.0','TI OMAP 4460','1 GB','16 / 32 GB','500 万像素','legacy'],
    ['nexus-4','Nexus 4',2012,'2012-11-13',[133.9,68.7,9.1],139,4.7,768,1280,318,'4.2','Qualcomm Snapdragon S4 Pro','2 GB','8 / 16 GB','800 万像素','glass'],
    ['nexus-5','Nexus 5',2013,'2013-10-31',[137.8,69.2,8.6],130,4.95,1080,1920,445,'4.4','Qualcomm Snapdragon 800','2 GB','16 / 32 GB','800 万像素','pill'],
    ['nexus-6','Nexus 6',2014,'2014-11-18',[159.3,83,10.1],184,5.96,1440,2560,493,'5.0','Qualcomm Snapdragon 805','3 GB','32 / 64 GB','1300 万像素','round'],
    ['nexus-5x','Nexus 5X',2015,'2015-10-19',[147,72.6,7.9],136,5.2,1080,1920,423,'6.0','Qualcomm Snapdragon 808','2 GB','16 / 32 GB','1230 万像素','round'],
    ['nexus-6p','Nexus 6P',2015,'2015-09-29',[159.3,77.8,7.3],178,5.7,1440,2560,518,'6.0','Qualcomm Snapdragon 810','3 GB','32 / 64 / 128 GB','1230 万像素','bar'],
    // Nexus / Google Android tablets
    ['nexus-7-2012','Nexus 7 (2012)',2012,'2012-07-13',[198.5,120,10.45],340,7,800,1280,216,'4.1','NVIDIA Tegra 3','1 GB','8 / 16 GB','120 万像素','tablet'],
    ['nexus-10','Nexus 10',2012,'2012-11-13',[263.9,177.6,8.9],603,10.055,1600,2560,300,'4.2','Samsung Exynos 5 Dual','2 GB','16 / 32 GB','500 万像素','tablet'],
    ['nexus-7-2013','Nexus 7 (2013)',2013,'2013-07-30',[200,114,8.65],290,7.02,1200,1920,323,'4.3','Qualcomm Snapdragon S4 Pro','2 GB','16 / 32 GB','500 万像素','tablet'],
    ['nexus-9','Nexus 9',2014,'2014-11-03',[228.25,153.68,7.95],425,8.9,1536,2048,281,'5.0','NVIDIA Tegra K1','2 GB','16 / 32 GB','800 万像素','tablet'],
    ['pixel-c','Pixel C',2015,'2015-12-08',[242,179,7],517,10.2,1800,2560,308,'6.0','NVIDIA Tegra X1','3 GB','32 / 64 GB','800 万像素','tablet'],
    // Pixel generation 1–5
    ['pixel-1','Pixel',2016,'2016-10-20',[143.8,69.5,8.5],143,5,1080,1920,441,'7.1','Qualcomm Snapdragon 821','4 GB','32 / 128 GB','1230 万像素','two-tone'],
    ['pixel-xl-1','Pixel XL',2016,'2016-10-20',[154.7,75.7,8.5],168,5.5,1440,2560,534,'7.1','Qualcomm Snapdragon 821','4 GB','32 / 128 GB','1230 万像素','two-tone'],
    ['pixel-2','Pixel 2',2017,'2017-10-19',[145.7,69.7,7.8],143,5,1080,1920,441,'8.0','Qualcomm Snapdragon 835','4 GB','64 / 128 GB','1220 万像素','two-tone'],
    ['pixel-2-xl','Pixel 2 XL',2017,'2017-10-19',[157.9,76.7,7.9],175,6,1440,2880,538,'8.0','Qualcomm Snapdragon 835','4 GB','64 / 128 GB','1220 万像素','two-tone'],
    ['pixel-3','Pixel 3',2018,'2018-10-18',[145.6,68.2,7.9],148,5.5,1080,2160,443,'9','Qualcomm Snapdragon 845','4 GB','64 / 128 GB','1220 万像素','square'],
    ['pixel-3-xl','Pixel 3 XL',2018,'2018-10-18',[158,76.7,7.9],184,6.3,1440,2960,523,'9','Qualcomm Snapdragon 845','4 GB','64 / 128 GB','1220 万像素','square'],
    ['pixel-3a','Pixel 3a',2019,'2019-05-15',[151.3,70.1,8.2],147,5.6,1080,2220,441,'9','Qualcomm Snapdragon 670','4 GB','64 GB','1220 万像素','single'],
    ['pixel-3a-xl','Pixel 3a XL',2019,'2019-05-15',[160.1,76.1,8.2],167,6,1080,2160,402,'9','Qualcomm Snapdragon 670','4 GB','64 GB','single'],
    ['pixel-4','Pixel 4',2019,'2019-10-23',[147.1,68.8,8.2],162,5.7,1080,2280,444,'10','Qualcomm Snapdragon 855','6 GB','64 / 128 GB','1220 万像素双摄','square'],
    ['pixel-4-xl','Pixel 4 XL',2019,'2019-10-23',[160.4,75.1,8.2],193,6.3,1440,3040,537,'10','Qualcomm Snapdragon 855','6 GB','64 / 128 GB','1220 万像素双摄','square'],
    ['pixel-4a','Pixel 4a',2020,'2020-08-20',[144,69.4,8.2],143,5.81,1080,2340,443,'10','Qualcomm Snapdragon 730G','6 GB','128 GB','1220 万像素','square'],
    ['pixel-4a-5g','Pixel 4a (5G)',2020,'2020-11-05',[153.9,74,8.2],168,6.2,1080,2340,413,'11','Qualcomm Snapdragon 765G','6 GB','128 GB','1220 万像素双摄','square'],
    ['pixel-5','Pixel 5',2020,'2020-10-15',[144.7,70.4,8],151,6,1080,2340,432,'11','Qualcomm Snapdragon 765G','8 GB','128 GB','1220 万像素双摄','square'],
    ['pixel-5a','Pixel 5a (5G)',2021,'2021-08-26',[154.9,73.7,7.6],183,6.34,1080,2400,415,'11','Qualcomm Snapdragon 765G','6 GB','128 GB','1220 万像素双摄','square'],
    // Tensor generation 6–8
    ['pixel-6','Pixel 6',2021,'2021-10-28',[158.6,74.8,8.9],207,6.4,1080,2400,411,'12','Google Tensor G1','8 GB','128 / 256 GB','5000 万 + 1200 万像素','bar'],
    ['pixel-6-pro','Pixel 6 Pro',2021,'2021-10-28',[163.9,75.9,8.9],210,6.7,1440,3120,512,'12','Google Tensor G1','12 GB','128 / 256 / 512 GB','5000 万 + 4800 万 + 1200 万像素','bar'],
    ['pixel-6a','Pixel 6a',2022,'2022-07-21',[152.2,71.8,8.9],178,6.1,1080,2400,429,'12','Google Tensor G1','6 GB','128 GB','1220 万 + 1200 万像素','bar'],
    ['pixel-7','Pixel 7',2022,'2022-10-13',[155.6,73.2,8.7],197,6.3,1080,2400,416,'13','Google Tensor G2','8 GB','128 / 256 GB','5000 万 + 1200 万像素','bar'],
    ['pixel-7-pro','Pixel 7 Pro',2022,'2022-10-13',[162.9,76.6,8.9],212,6.7,1440,3120,512,'13','Google Tensor G2','12 GB','128 / 256 / 512 GB','5000 万 + 4800 万 + 1200 万像素','bar'],
    ['pixel-7a','Pixel 7a',2023,'2023-05-10',[152,72.9,9],193,6.1,1080,2400,429,'13','Google Tensor G2','8 GB','128 GB','6400 万 + 1300 万像素','bar'],
    ['pixel-8','Pixel 8',2023,'2023-10-12',[150.5,70.8,8.9],187,6.2,1080,2400,428,'14','Google Tensor G3','8 GB','128 / 256 GB','5000 万 + 1200 万像素','bar'],
    ['pixel-8-pro','Pixel 8 Pro',2023,'2023-10-12',[162.6,76.5,8.8],213,6.7,1344,2992,489,'14','Google Tensor G3','12 GB','128 / 256 / 512 GB','5000 万 + 4800 万 + 4800 万像素','bar'],
    ['pixel-8a','Pixel 8a',2024,'2024-05-14',[152.1,72.7,8.9],188,6.1,1080,2400,430,'14','Google Tensor G3','8 GB','128 / 256 GB','6400 万 + 1300 万像素','bar'],
    // Pixel Fold family
    ['pixel-fold','Pixel Fold',2023,'2023-06-20',[139.7,79.5,12.1],283,5.8,1080,2092,408,'13','Google Tensor G2','12 GB','256 / 512 GB','4800 万 + 1080 万 + 1080 万像素','fold'],
    ['pixel-9-pro-fold','Pixel 9 Pro Fold',2024,'2024-09-04',[155.2,77.1,10.5],257,6.3,1080,2424,422,'14','Google Tensor G4','16 GB','256 / 512 GB','4800 万 + 1050 万 + 1080 万像素','fold'],
    // Pixel 9
    ['pixel-9','Pixel 9',2024,'2024-08-22',[152.8,72,8.5],198,6.3,1080,2424,422,'14','Google Tensor G4','12 GB','128 / 256 GB','5000 万 + 4800 万像素','pill'],
    ['pixel-9-pro','Pixel 9 Pro',2024,'2024-09-04',[152.8,72,8.5],199,6.3,1280,2856,495,'14','Google Tensor G4','16 GB','128 / 256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-9-pro-xl','Pixel 9 Pro XL',2024,'2024-08-22',[162.8,76.6,8.5],221,6.8,1344,2992,486,'14','Google Tensor G4','16 GB','128 / 256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-9a','Pixel 9a',2025,'2025-04-10',[154.7,73.3,8.9],186,6.3,1080,2424,422,'15','Google Tensor G4','8 GB','128 / 256 GB','4800 万 + 1300 万像素','pill'],
    // Pixel 10 generation
    ['pixel-10','Pixel 10',2025,'2025-08-28',[152.8,72,8.6],204,6.3,1080,2424,422,'16','Google Tensor G5','12 GB','128 / 256 GB','4800 万 + 1300 万 + 1000 万像素','pill'],
    ['pixel-10-pro','Pixel 10 Pro',2025,'2025-08-28',[152.8,72,8.6],207,6.3,1280,2856,495,'16','Google Tensor G5','16 GB','128 / 256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-10-pro-xl','Pixel 10 Pro XL',2025,'2025-08-28',[162.8,76.6,8.5],232,6.8,1344,2992,486,'16','Google Tensor G5','16 GB','256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-10-pro-fold','Pixel 10 Pro Fold',2025,'2025-10-09',[155.2,77.1,10.8],258,6.4,1080,2364,408,'16','Google Tensor G5','16 GB','256 / 512 GB / 1 TB','4800 万 + 1050 万 + 1080 万像素','fold'],
    ['pixel-10a','Pixel 10a',2026,'2026-03-05',[153.9,73,9],183,6.3,1080,2424,422,'17','Google Tensor G5','8 GB','128 / 256 GB','4800 万 + 1300 万像素','pill'],
    // Pixel 11 generation (2026)
    ['pixel-11','Pixel 11',2026,'2026-08-20',[153,72.4,8.5],206,6.3,1080,2424,422,'17','Google Tensor G6','12 GB','256 / 512 GB','5000 万 + 4800 万 + 1200 万像素','pill'],
    ['pixel-11-pro','Pixel 11 Pro',2026,'2026-08-20',[153,72.4,8.5],210,6.3,1280,2856,495,'17','Google Tensor G6','16 GB','256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-11-pro-xl','Pixel 11 Pro XL',2026,'2026-08-20',[163,76.8,8.5],234,6.8,1344,2992,486,'17','Google Tensor G6','16 GB','256 / 512 GB / 1 TB','5000 万 + 4800 万 + 4800 万像素','pill'],
    ['pixel-11-pro-fold','Pixel 11 Pro Fold',2026,'2026-08-25',[155.5,77.3,10.8],260,6.4,1080,2364,408,'17','Google Tensor G6','16 GB','256 / 512 GB / 1 TB','4800 万 + 4800 万 + 1080 万像素','fold'],
    ['pixel-tablet','Pixel Tablet',2023,'2023-06-20',[258,169,8.1],493,10.95,1600,2560,276,'13','Google Tensor G2','8 GB','128 / 256 GB','800 万像素','tablet']
  ];
  const colorsFor = (year, id) => {
    if(id.startsWith('nexus'))return [palette.dark,palette.silver];
    if(year<2021)return [palette.dark,palette.silver,{name:'Clearly White / 白色',frame:'#e7e7e4',back:'#f1f1ef',front:'black'}];
    return [palette.obsidian,palette.porcelain,palette.hazel,palette.blue];
  };
  const mk = row => {
    const [id,name,year,date,dims,weight,inch,pw,ph,ppi,android,chip,ram,storage,camera,style]=row;
    const tablet=style==='tablet',fold=style==='fold';
    const pts=[pw,ph], screen={inch,pts,res:`${pw} × ${ph}`,ppi,tech:tablet?'LCD / OLED 触控屏':(year>=2021?'OLED LTPO / OLED':'AMOLED / OLED'),r:Math.min(dims[0],dims[1])*.075,y:0};
    if(year>=2020&&!tablet)screen.hole=true;
    const lensCount=(camera.match(/万像素/g)||[]).length;
    const xPositions=lensCount>=3?[dims[1]*.22,dims[1]*.5,dims[1]*.78]:lensCount===2?[dims[1]*.3,dims[1]*.7]:[dims[1]*.5];
    const lenses=xPositions.map((x,i)=>({x,y:style==='bar'||style==='pill'?14:style==='square'?16:11,d:style==='bar'?8:style==='pill'?8:style==='square'?8:7,flush:false,ring:style==='bar'?10:undefined,bump:style==='bar'?1.2:undefined}));
    const rear={lenses,flash:[{x:Math.min(dims[1]-8,dims[1]*.82),y:style==='bar'?14:style==='pill'?14:style==='square'?16:11,d:3.2}]};
    if(style==='bar')rear.plateau={y0:8,h:14,bump:1.25};
    if(style==='pill')rear.pill={x:dims[1]/2,y:12,w:dims[1]*.78,h:13,bump:1.1};
    if(style==='square')rear.square={x:12,y:12,s:25,r:5,bump:1.1};
    if(fold){rear.plateau={y0:8,h:16,bump:1.25};}
    const colorSet=colorsFor(year,id);
    const modelNumber=id.toUpperCase().replace(/-/g,'_');
    const d={
      id,name,brand:'Google',museum:'android',family:tablet?'google-tablet':'google',year,date,model:modelNumber,
      tagline:`Google ${name} · Android ${android}`,
      dims,weight,display:screen,corner:tablet?Math.min(dims[0],dims[1])*.055:Math.min(dims[0],dims[1])*.105,exp:2,
      profile:'flat',flat:{round:true},front:{ear:tablet?null:[dims[1]*.18,1.1],cam:tablet?{x:0,y:2}:{x:0,y:0}},
      rear,buttons:{power:'right',powerX:7,powerLen:Math.max(8,dims[0]*.055),vol:'rocker',volY:[dims[0]*.3,dims[0]*.37],mute:null,camCtrl:false},
      port:year<2016?'micro-usb':'usb-c',jack:year<2021?'bottom':'none',
      back:{style:'google',logoY:fold?.42:.39,text:true,googleName:'Google'},
      frameMat:year<2016?'plasticGloss':'aluminum',backMat:year<2016?'plasticGloss':'glass',
      os:`Android ${android}`,osv:Number(android),androidVersion:android,nativeAndroid:true,
      colors:colorSet,chip,ram,storage,camera,frontCamera:tablet?'800 万像素':(year>=2018?'800 万像素':'无 / 未配置'),
      material:year<2016?'塑料 / 聚碳酸酯机身':'玻璃背板与金属中框（依型号）',
      connector:year<2016?'Micro-USB':'USB-C',network:year<2014?'3G / HSPA':'4G LTE / 5G（依型号）',
      price:'依上市地区与容量而异',
      intro:[
        `${name} 是 Google ${year} 年推出的 Android 设备，首发系统为 Android ${android}。`,
        `本展品使用独立的 Google 设备档案：机身尺寸、屏幕比例、相机布局、接口与系统版本按该代机型区分。`,
        '本馆中的 Android 系统为可交互的网页模拟环境，并非真实 Android 固件或硬件虚拟机。'
      ],
      highlights:[`首发 Android ${android}`,chip,storage,`显示屏 ${inch} 英寸`],
      googleCameraBar:style==='bar'||style==='pill'||style==='fold',
      modelNumber
    };
    if(fold){
      const outer={inch,pts,res:screen.res,ppi,tech:'外屏 OLED',r:screen.r,y:0};
      const inner={inch:7.6,pts:[1840,2208],res:'1840 × 2208',ppi:380,tech:'内屏可折叠 OLED',r:10,y:0};
      d.fold={t:dims[2],hw:dims[1]*.88/2,gap:1.2,delta:.5,hingeR:4,spine:4,open:[dims[0]+18,dims[1]*1.78],outer,inner,rear,outerLabel:'外屏',innerLabel:'内屏'};
      d.fold.hw=(d.fold.open[1]-d.fold.gap)/2;
      d.fold.rear=rear;
      d.display=outer;d.front={cam:{x:0,y:2}};
    }
    if(tablet){d.front={cam:{x:0,y:2}};d.buttons={power:'top',powerX:7,powerLen:10,vol:'rocker',volY:[dims[1]*.3,dims[1]*.38]};}
    return d;
  };
  const devices=rows.map(mk);
  window.PHONES.push(...devices);
  window.GOOGLE_DEVICES=devices;
})();
