/* iPad catalogue: all four product families and screen-size variants.
 * Device identities and major specifications follow Apple's public model-identification pages.
 * The procedural meshes are museum approximations, not factory CAD.
 */
(() => {
  const rows = [["ipad-1","iPad（第一代）","ipad",1,2010,"A1219 / A1337","Apple A4",9.7,1024,768,"1024 × 768",132,13.4,"30pin",true,3.2,"iPhone OS 3.2"],["ipad-2","iPad 2","ipad",2,2011,"A1395 / A1396 / A1397","Apple A5",9.7,1024,768,"1024 × 768",132,8.8,"30pin",true,0.7,"iOS 4.3"],["ipad-3","iPad（第三代）","ipad",3,2012,"A1416 / A1430 / A1403","Apple A5X",9.7,2048,1536,"2048 × 1536",264,9.4,"30pin",true,5,"iOS 5.1"],["ipad-4","iPad（第四代）","ipad",4,2012,"A1458 / A1459 / A1460","Apple A6X",9.7,2048,1536,"2048 × 1536",264,9.4,"lightning",true,5,"iOS 6.0"],["ipad-5","iPad（第五代）","ipad",5,2017,"A1822 / A1823","Apple A9",9.7,2048,1536,"2048 × 1536",469,7.5,"lightning",true,8,"iOS 10.2"],["ipad-6","iPad（第六代）","ipad",6,2018,"A1893 / A1954","Apple A10 Fusion",9.7,2048,1536,"2048 × 1536",469,7.5,"lightning",true,8,"iOS 11.3"],["ipad-7","iPad（第七代）","ipad",7,2019,"A2197 / A2200 / A2198","Apple A10 Fusion",10.2,2160,1620,"2160 × 1620",264,7.5,"lightning",true,8,"iPadOS 13.1"],["ipad-8","iPad（第八代）","ipad",8,2020,"A2270 / A2428 / A2429 / A2430","Apple A12 Bionic",10.2,2160,1620,"2160 × 1620",264,7.5,"lightning",true,8,"iPadOS 14"],["ipad-9","iPad（第九代）","ipad",9,2021,"A2602 / A2604 / A2603 / A2605","Apple A13 Bionic",10.2,2160,1620,"2160 × 1620",264,7.5,"lightning",true,8,"iPadOS 15"],["ipad-10","iPad（第十代）","ipad",10,2022,"A2696 / A2757 / A2777","Apple A14 Bionic",10.9,2360,1640,"2360 × 1640",264,7,"usbc",false,12,"iPadOS 16"],["ipad-a16","iPad（A16）","ipad",11,2025,"A3354 / A3355 / A3356","Apple A16",11,2360,1640,"2360 × 1640",264,7,"usbc",false,12,"iPadOS 18.3"],["ipad-mini-1","iPad mini（第一代）","ipad-mini",1,2012,"A1432 / A1454 / A1455","Apple A5",7.9,1024,768,"1024 × 768",163,7.2,"lightning",true,5,"iOS 6"],["ipad-mini-2","iPad mini 2","ipad-mini",2,2013,"A1489 / A1490 / A1491","Apple A7",7.9,2048,1536,"2048 × 1536",326,7.5,"lightning",true,5,"iOS 7"],["ipad-mini-3","iPad mini 3","ipad-mini",3,2014,"A1599 / A1600","Apple A7",7.9,2048,1536,"2048 × 1536",326,7.5,"lightning",true,5,"iOS 8"],["ipad-mini-4","iPad mini 4","ipad-mini",4,2015,"A1538 / A1550","Apple A8",7.9,2048,1536,"2048 × 1536",326,6.1,"lightning",true,8,"iOS 9"],["ipad-mini-5","iPad mini（第五代）","ipad-mini",5,2019,"A2133 / A2124 / A2126 / A2125","Apple A12 Bionic",7.9,2048,1536,"2048 × 1536",326,6.1,"lightning",true,8,"iPadOS 12.2"],["ipad-mini-6","iPad mini（第六代）","ipad-mini",6,2021,"A2567 / A2568 / A2569","Apple A15 Bionic",8.3,2266,1488,"2266 × 1488",326,6.3,"usbc",false,12,"iPadOS 15"],["ipad-mini-7","iPad mini（A17 Pro）","ipad-mini",7,2024,"A2993 / A2995 / A2996","Apple A17 Pro",8.3,2266,1488,"2266 × 1488",326,6.3,"usbc",false,12,"iPadOS 18"],["ipad-air-1","iPad Air（第一代）","ipad-air",1,2013,"A1474 / A1475 / A1476","Apple A7",9.7,2048,1536,"2048 × 1536",264,7.5,"lightning",true,5,"iOS 7"],["ipad-air-2","iPad Air 2","ipad-air",2,2014,"A1566 / A1567","Apple A8X",9.7,2048,1536,"2048 × 1536",264,6.1,"lightning",true,8,"iOS 8"],["ipad-air-3","iPad Air（第三代）","ipad-air",3,2019,"A2152 / A2123 / A2153 / A2154","Apple A12 Bionic",10.5,2224,1668,"2224 × 1668",264,6.1,"lightning",true,8,"iPadOS 12.2"],["ipad-air-4","iPad Air（第四代）","ipad-air",4,2020,"A2316 / A2324 / A2325 / A2072","Apple A14 Bionic",10.9,2360,1640,"2360 × 1640",264,6.1,"usbc",false,12,"iPadOS 14"],["ipad-air-5","iPad Air（第五代）","ipad-air",5,2022,"A2588 / A2589 / A2591","Apple M1",10.9,2360,1640,"2360 × 1640",264,6.1,"usbc",false,12,"iPadOS 15.4"],["ipad-air-11-m2","iPad Air 11 英寸（M2）","ipad-air",6,2024,"A2902 / A2903 / A2904","Apple M2",11,2360,1640,"2360 × 1640",264,6.1,"usbc",false,12,"iPadOS 17.4"],["ipad-air-13-m2","iPad Air 13 英寸（M2）","ipad-air",6,2024,"A2898 / A2899 / A2900","Apple M2",13,2732,2048,"2732 × 2048",264,6.1,"usbc",false,12,"iPadOS 17.4"],["ipad-air-11-m3","iPad Air 11 英寸（M3）","ipad-air",7,2025,"A3266 / A3267 / A3270","Apple M3",11,2360,1640,"2360 × 1640",264,6.1,"usbc",false,12,"iPadOS 18.3"],["ipad-air-13-m3","iPad Air 13 英寸（M3）","ipad-air",7,2025,"A3268 / A3269 / A3271","Apple M3",13,2732,2048,"2732 × 2048",264,6.1,"usbc",false,12,"iPadOS 18.3"],["ipad-air-11-m4","iPad Air 11 英寸（M4）","ipad-air",8,2026,"A3459 / A3460 / A3463","Apple M4",11,2360,1640,"2360 × 1640",264,6.1,"usbc",false,12,"iPadOS 26"],["ipad-air-13-m4","iPad Air 13 英寸（M4）","ipad-air",8,2026,"A3461 / A3462 / A3464","Apple M4",13,2732,2048,"2732 × 2048",264,6.1,"usbc",false,12,"iPadOS 26"],["ipad-pro-12-9-1","iPad Pro 12.9 英寸（第一代）","ipad-pro",1,2015,"A1584 / A1652","Apple A9X",12.9,2732,2048,"2732 × 2048",264,6.9,"lightning",true,8,"iOS 9.1"],["ipad-pro-9-7","iPad Pro 9.7 英寸","ipad-pro",1,2016,"A1673 / A1674 / A1675","Apple A9X",9.7,2048,1536,"2048 × 1536",264,6.1,"lightning",true,8,"iOS 9.3"],["ipad-pro-12-9-2","iPad Pro 12.9 英寸（第二代）","ipad-pro",2,2017,"A1670 / A1671 / A1821","Apple A10X Fusion",12.9,2732,2048,"2732 × 2048",264,6.9,"lightning",true,8,"iOS 10.3"],["ipad-pro-10-5","iPad Pro 10.5 英寸","ipad-pro",2,2017,"A1701 / A1709 / A1852","Apple A10X Fusion",10.5,2224,1668,"2224 × 1668",264,6.1,"lightning",true,8,"iOS 10.3"],["ipad-pro-11-1","iPad Pro 11 英寸（第一代）","ipad-pro",3,2018,"A1980 / A2013 / A1934 / A1979","Apple A12X Bionic",11,2388,1668,"2388 × 1668",264,5.9,"usbc",false,12,"iOS 12.1"],["ipad-pro-12-9-3","iPad Pro 12.9 英寸（第三代）","ipad-pro",3,2018,"A1876 / A2014 / A1895 / A1983","Apple A12X Bionic",12.9,2732,2048,"2732 × 2048",264,5.9,"usbc",false,12,"iOS 12.1"],["ipad-pro-11-2","iPad Pro 11 英寸（第二代）","ipad-pro",4,2020,"A2228 / A2068 / A2230 / A2231","Apple A12Z Bionic",11,2388,1668,"2388 × 1668",264,5.9,"usbc",false,12,"iPadOS 13.4"],["ipad-pro-12-9-4","iPad Pro 12.9 英寸（第四代）","ipad-pro",4,2020,"A2229 / A2069 / A2232 / A2233","Apple A12Z Bionic",12.9,2732,2048,"2732 × 2048",264,6.4,"usbc",false,12,"iPadOS 13.4"],["ipad-pro-11-3","iPad Pro 11 英寸（第三代）","ipad-pro",5,2021,"A2377 / A2459 / A2301 / A2460","Apple M1",11,2388,1668,"2388 × 1668",264,5.9,"usbc",false,12,"iPadOS 14.5"],["ipad-pro-12-9-5","iPad Pro 12.9 英寸（第五代）","ipad-pro",5,2021,"A2378 / A2461 / A2379 / A2462","Apple M1",12.9,2732,2048,"2732 × 2048",264,6.4,"usbc",false,12,"iPadOS 14.5"],["ipad-pro-11-4","iPad Pro 11 英寸（第四代）","ipad-pro",6,2022,"A2759 / A2435 / A2761 / A2762","Apple M2",11,2388,1668,"2388 × 1668",264,5.9,"usbc",false,12,"iPadOS 16"],["ipad-pro-12-9-6","iPad Pro 12.9 英寸（第六代）","ipad-pro",6,2022,"A2436 / A2764 / A2437 / A2766","Apple M2",12.9,2732,2048,"2732 × 2048",264,6.4,"usbc",false,12,"iPadOS 16"],["ipad-pro-11-m4","iPad Pro 11 英寸（M4）","ipad-pro",7,2024,"A2836 / A2837 / A3006","Apple M4",11,2420,1668,"2420 × 1668",264,5.3,"usbc",false,12,"iPadOS 17.5"],["ipad-pro-13-m4","iPad Pro 13 英寸（M4）","ipad-pro",7,2024,"A2925 / A2926 / A3007","Apple M4",13,2752,2064,"2752 × 2064",264,5.1,"usbc",false,12,"iPadOS 17.5"],["ipad-pro-11-m5","iPad Pro 11 英寸（M5）","ipad-pro",8,2025,"A3357 / A3358 / A3359","Apple M5",11,2420,1668,"2420 × 1668",264,5.3,"usbc",false,12,"iPadOS 26"],["ipad-pro-13-m5","iPad Pro 13 英寸（M5）","ipad-pro",8,2025,"A3360 / A3361 / A3362","Apple M5",13,2752,2064,"2752 × 2064",264,5.1,"usbc",false,12,"iPadOS 26"],["ipad-mini-8","iPad mini（A20 Pro）","ipad-mini",8,2026,"A3595 / A3596 / A3597","Apple A20 Pro",8.5,2316,1512,"2316 × 1512",326,5.4,"usbc",false,12,"iPadOS 26"]];
  const colors = (series, year) => {
    if (series === 'ipad-mini' && year >= 2026) return [
      {name:'午夜色',frame:'#282a30',back:'#30323a',front:'black'},
      {name:'星光色',frame:'#dedbd2',back:'#e4e0d7',front:'black'}
    ];
    if (series === 'ipad-mini' && year >= 2021) return [
      {name:'太空灰色',frame:'#66686d',back:'#686a70',front:'black'},
      {name:'粉色',frame:'#e6b8bd',back:'#e9c1c5',front:'black'},
      {name:'紫色',frame:'#aaa0c5',back:'#aca2c8',front:'black'},
      {name:'星光色',frame:'#ddd9d0',back:'#e3dfd7',front:'black'}
    ];
    if (year >= 2020) return [
      {name:'深空灰色',frame:'#62646a',back:'#66686d',front:'black'},
      {name:'銀色',frame:'#d8d9dc',back:'#dedfe2',front:'white'}
    ];
    return [
      {name:'銀色',frame:'#d7d8da',back:'#dadddf',front:'white'},
      {name:'太空灰色',frame:'#62646a',back:'#66686b',front:'black'}
    ];
  };
  const connectorLabel = port => port === '30pin' ? '30 针 Dock 接口' : port === 'lightning' ? 'Lightning 接口' : 'USB-C 接口';
  const records = rows.map(([id,name,series,generation,year,modelNumber,chip,inch,pw,ph,res,ppi,thickness,port,home,cam,os]) => {
    const width = series === 'ipad-mini' ? (year >= 2026 ? 132.6 : year >= 2021 ? 134.8 : 134.7) : inch >= 13 ? 214.9 : inch >= 12 ? 214.9 : inch >= 11 ? 178.5 : inch >= 10 ? 174.1 : 169.5;
    const height = series === 'ipad-mini' ? (year >= 2026 ? 195.3 : year >= 2021 ? 195.4 : 200) : inch >= 13 ? 280.6 : inch >= 12 ? 280.6 : inch >= 11 ? 247.6 : inch >= 10 ? 250.6 : 240;
    const isModern = !home;
    const backStyle = year <= 2012 ? 'plastic' : 'unibody';
    const modelText = modelNumber;
    return {
      id, family:'ipad', series, generation, modelNumber:modelText, name, year,
      date: year + '-09-01', tagline: series === 'ipad-pro' ? '为专业而设计。' : series === 'ipad-air' ? '轻盈，强大。' : series === 'ipad-mini' ? '小尺寸，大作为。' : '多才多艺，随手可用。',
      dims:[width,height,thickness],
      display:{inch,pts:[pw,ph],res,ppi,tech:year >= 2017 ? 'Retina IPS LCD' : 'LED 背光 Multi-Touch IPS LCD',r:0,y:0},
      corner:year >= 2018 && isModern ? 11 : 8.5, exp:2, profile:year <= 2012 ? 'pillow' : 'flat',
      pillow:year <= 2012 ? {back:Math.max(3,thickness*.34),z:1.5} : undefined,
      front:{home:home?'plain':null,homeD:10.5,ear:null,cam:year>=2011?{x:0,y:0}:null},
      rear:{lenses:cam? (series === 'ipad-pro' && year >= 2020 ? [{x:width*.075,y:width*.075,d:8,flush:true},{x:width*.13,y:width*.075,d:7.2,flush:true}] : [{x:width*.075,y:width*.075,d:year>=2020?8:6,flush:true}]):[],flash:year>=2020?[{x:width*.13,y:width*.075,d:3.5}]:[]},
      buttons:{power:'top',powerX:width*.12,powerLen:10,mute:year<2020?'switch':null,muteY:width*.16,vol:'round',volY:[width*.25,width*.31]},
      port,jack:null,back:{style:'ipad',logoY:.43,text:true},frameMat:year<=2012?'aluminum':'aluminum',backMat:year<=2012?'aluminum':'aluminum',
      bezel:home, touchID:home&&year>=2013, sideTouchID:!home&&series!=='ipad-pro'&&year>=2020, colors:colors(series,year),
      os,osv:year<=2011?+os.match(/[0-9.]+/)[0]:year<=2019?+os.match(/[0-9.]+/)[0]:year<=2025?18:26,
      chip,ram:year>=2024?'8 / 16 GB':year>=2021?'8 / 16 GB':year>=2018?'3 / 4 / 6 GB':'1 / 2 GB',
      storage:year<=2012?'16 / 32 / 64 GB':year<=2017?'32 / 64 / 128 / 256 GB':'64 GB – 2 TB',
      camera:cam?'后置广角摄像头（依机型代际变化）':'无后置摄像头',frontCamera:'FaceTime HD / 超广角（依代际变化）',
      material:year<=2012?'铝金属机身':'铝金属一体机身',connector:port==='30pin'?'30 针 Dock 接口':port==='lightning'?'Lightning':'USB-C',
      network:'Wi‑Fi；部分型号提供 Wi‑Fi + Cellular',price:'依容量与连接配置而异',
      intro:[name+' 于 '+year+' 年推出，属于 Apple iPad 产品线。机身尺寸、屏幕比例、芯片与接口按该代公开规格建立展品数据。','本馆使用程序化 3D 几何展示外观与基础交互；内部结构为仿真示意，并非 Apple 原厂 CAD。'],
      highlights:[chip,inch+' 英寸 '+res,connectorLabel(port),modelText]
    };
  });
  window.IPADS = records;
  window.PHONES.push(...records);
})();
