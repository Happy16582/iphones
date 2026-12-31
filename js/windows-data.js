/* Windows 博物馆：Lenovo / ThinkVision 桌面工作站时间线。早期 CRT 为馆藏复刻型号，不冒充真实 ThinkVision SKU。 */
(() => {
  const rows = [
    ['win-101','Windows 1.01',1985,'Lenovo Museum CRT-14','联想馆藏 CRT-14（复刻）','IBM PC/XT 兼容机 · 8088 4.77 MHz','640 KB','20 MB HDD','640 × 400','DOS 2.0 + Windows 1.01','灰米色 CRT','Lenovo Museum PC/XT 兼容主机（复刻）'],
    ['win-20','Windows 2.0',1987,'Lenovo Museum CRT-14 II','联想馆藏 CRT-14 II（复刻）','286 兼容机 · Intel 80286 8 MHz','1 MB','40 MB HDD','640 × 480','MS-DOS 3.3 + Windows 2.0','米白 CRT','Lenovo Museum 286 桌面主机（复刻）'],
    ['win-21','Windows 2.1',1988,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','386 SX 兼容机 · 16 MHz','2 MB','80 MB HDD','640 × 480','MS-DOS 4.0 + Windows/286 2.1','米白 CRT','Lenovo Museum 386 SX 桌面主机（复刻）'],
    ['win-30','Windows 3.0',1990,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','386 DX 兼容机 · 25 MHz','4 MB','120 MB HDD','640 × 480','MS-DOS 5.0 + Windows 3.0','米白 CRT','Lenovo Museum 386 DX 桌面主机（复刻）'],
    ['win-31','Windows 3.1',1992,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','486 DX2 兼容机 · 66 MHz','8 MB','420 MB HDD','800 × 600','MS-DOS 6.22 + Windows 3.1','米白 CRT','Lenovo Museum 486 DX2 桌面主机（复刻）'],
    ['win-nt31','Windows NT 3.1',1993,'Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium 60 MHz 工作站','16 MB','1 GB HDD','1024 × 768','Windows NT 3.1 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt35','Windows NT 3.5',1994,'Lenovo Museum CRT-17 II','联想馆藏 CRT-17 II（复刻）','Pentium 90 MHz 工作站','16 MB','1 GB HDD','1024 × 768','Windows NT 3.5 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt351','Windows NT 3.51',1995,'Lenovo Museum CRT-17 III','联想馆藏 CRT-17 III（复刻）','Pentium 100 MHz 工作站','32 MB','2 GB HDD','1024 × 768','Windows NT 3.51 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt4','Windows NT 4.0',1996,'Lenovo Museum CRT-17 IV','联想馆藏 CRT-17 IV（复刻）','Pentium Pro 200 MHz','32 MB','2 GB HDD','1024 × 768','Windows NT 4.0 Workstation','米白 CRT','Lenovo Museum Pentium Pro 工作站主机（复刻）'],
    ['win-95','Windows 95',1995,'Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium 100 MHz · PCI 显卡','16 MB','1.2 GB HDD','800 × 600','Windows 95 OSR2','米白 CRT','Lenovo Museum Pentium 桌面主机（复刻）'],
    ['win-98','Windows 98','1998','Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium II 350 MHz','64 MB','6.4 GB HDD','1024 × 768','Windows 98 Second Edition','米白 CRT','Lenovo Museum Pentium II 桌面主机（复刻）'],
    ['win-2000','Windows 2000',2000,'Lenovo Museum CRT-19','联想馆藏 CRT-19（复刻）','Pentium III 800 MHz','128 MB','20 GB HDD','1280 × 1024','Windows 2000 Professional','灰黑 CRT','Lenovo Museum Pentium III 桌面主机（复刻）'],
    ['win-me','Windows Me',2000,'Lenovo Museum CRT-19','联想馆藏 CRT-19（复刻）','Pentium III 1 GHz','128 MB','30 GB HDD','1280 × 1024','Windows Millennium Edition','灰黑 CRT','ThinkCentre 早期塔式主机（Lenovo）'],
    ['win-xp','Windows XP',2001,'Lenovo Museum CRT-19 II','联想馆藏 CRT-19 II（复刻）','Pentium 4 2.0 GHz','512 MB','80 GB HDD','1280 × 1024','Windows XP Professional','19 英寸 CRT','ThinkCentre Pentium 4 塔式主机'],
    ['win-vista','Windows Vista',2007,'Lenovo ThinkVision L193p','ThinkVision L193p · 4431HB2','Core 2 Duo E6600','2 GB','250 GB SATA HDD','1440 × 900','Windows Vista Ultimate','19 英寸宽屏 LCD','ThinkCentre Core 2 塔式工作站'],
    ['win-7','Windows 7',2009,'Lenovo ThinkVision L2440x','ThinkVision L2440x · 4421HB2','Core 2 Quad Q9550','4 GB','500 GB HDD','1920 × 1200','Windows 7 Ultimate','24 英寸宽屏 LCD','ThinkCentre M 系列塔式主机'],
    ['win-8','Windows 8',2012,'Lenovo ThinkVision L2321x','ThinkVision L2321x · 4014','Core i5-3470','8 GB','1 TB HDD','1920 × 1080','Windows 8 Pro','23 英寸 LED LCD','ThinkCentre M 系列主机'],
    ['win-81','Windows 8.1',2013,'Lenovo ThinkVision LT2423','ThinkVision LT2423 · 60A8','Core i5-4570','8 GB','1 TB HDD','1920 × 1080','Windows 8.1 Pro','24 英寸 LED LCD','ThinkCentre M 系列主机'],
    ['win-10','Windows 10',2015,'Lenovo ThinkVision T24i','ThinkVision T24i 系列','Core i7-6700','16 GB','256 GB SATA SSD','1920 × 1080','Windows 10 Pro 1507','24 英寸 IPS','ThinkCentre M 系列主机'],
    ['win-10-22h2','Windows 10 22H2',2022,'Lenovo ThinkVision P27h-20','ThinkVision P27h-20','Core i7-12700','32 GB','1 TB NVMe SSD','2560 × 1440','Windows 10 Pro 22H2','27 英寸 QHD IPS','ThinkCentre M90t Gen 3'],
    ['win-11','Windows 11',2021,'Lenovo ThinkVision P27h','ThinkVision P27h 系列','Core i7-11700','16 GB','512 GB NVMe SSD','2560 × 1440','Windows 11 21H2','27 英寸 QHD IPS','ThinkCentre M 系列主机'],
    ['win-11-22h2','Windows 11 22H2',2022,'Lenovo ThinkVision P27u','ThinkVision P27u 系列','Core i7-12700','32 GB','1 TB NVMe SSD','3840 × 2160','Windows 11 22H2','27 英寸 4K IPS','ThinkCentre M 系列主机'],
    ['win-11-24h2','Windows 11 24H2',2024,'Lenovo ThinkVision P27pz','ThinkVision P27pz 系列','Core Ultra 7 265','32 GB','1 TB PCIe 4.0 NVMe','3840 × 2160','Windows 11 24H2','27 英寸 4K Mini-LED','ThinkCentre Neo Ultra'],
    ['win-11-25h2','Windows 11 25H2',2025,'Lenovo ThinkVision P27q','ThinkVision P27q 系列','Core Ultra 7 265K','64 GB','2 TB NVMe SSD','2560 × 1440','Windows 11 25H2','27 英寸 QHD IPS','ThinkCentre Neo Ultra'],
    ['win-11-23h2','Windows 11 23H2',2023,'Lenovo ThinkVision P27pz-30','ThinkVision P27pz-30 · 63E4','Core i7-14700','32 GB','1 TB NVMe SSD','3840 × 2160','Windows 11 23H2','27 英寸 4K Mini-LED','ThinkCentre M90t Gen 4'],
    ['win-11-26h1','Windows 11 26H1',2026,'Lenovo ThinkVision P27Q-40','ThinkVision P27Q-40','Core Ultra 7 268V','64 GB','2 TB PCIe 5.0 NVMe','2560 × 1440','Windows 11 26H1（新设备平台）','27 英寸 QHD 120Hz IPS','ThinkCentre Neo Ultra 2026'],
    ['win-11-26h2','Windows 11 26H2',2026,'Lenovo ThinkVision P27pz-30','ThinkVision P27pz-30 · Mini-LED','Core Ultra 9 285K','64 GB','4 TB PCIe 5.0 NVMe','3840 × 2160','Windows 11 26H2','27 英寸 4K Mini-LED','ThinkCentre Neo Ultra 2026'],
    ['win-311','Windows 3.11',1993,'Lenovo Museum CRT-17 V','联想馆藏 CRT-17 V（复刻）','486 DX2 66 MHz','8 MB','500 MB HDD','800 × 600','MS-DOS 6.22 + Windows 3.11','米白 CRT','Lenovo Museum 486 DX2 桌面主机（复刻）'],
    ['win-wfw311','Windows for Workgroups 3.11',1993,'Lenovo Museum CRT-17 W','联想馆藏 CRT-17 W（复刻）','486 DX2 66 MHz · 以太网卡','8 MB','500 MB HDD','800 × 600','MS-DOS 6.22 + Windows for Workgroups 3.11','米白 CRT','Lenovo Museum 486 DX2 网络工作站（复刻）'],
    ['win-95-rtm','Windows 95 RTM',1995,'Lenovo Museum CRT-17 RTM','联想馆藏 CRT-17 RTM（复刻）','Pentium 90 MHz','16 MB','850 MB HDD','800 × 600','Windows 95 Retail RTM','米白 CRT','ThinkCentre 早期桌面主机（Lenovo）'],
    ['win-98-fe','Windows 98 First Edition',1998,'Lenovo Museum CRT-17 FE','联想馆藏 CRT-17 FE（复刻）','Pentium II 266 MHz','32 MB','4.3 GB HDD','1024 × 768','Windows 98 First Edition','米白 CRT','Lenovo Museum Pentium II 桌面主机（复刻）'],
    ['win-2000-sp4','Windows 2000 SP4',2004,'Lenovo ThinkVision L170','ThinkVision L170 · 6734-AC0','Pentium 4 2.8 GHz','512 MB','80 GB IDE HDD','1280 × 1024','Windows 2000 Professional SP4','17 英寸 LCD','ThinkCentre Pentium 4 塔式主机'],
    ['win-xp-sp2','Windows XP SP2',2004,'Lenovo ThinkVision L1900','ThinkVision L1900 · 6135','Pentium 4 HT 3.0 GHz','1 GB','120 GB SATA HDD','1280 × 1024','Windows XP Professional SP2','19 英寸 LCD','ThinkCentre Pentium 4 HT 塔式主机'],
    ['win-vista-sp2','Windows Vista SP2',2009,'Lenovo ThinkVision L193p','ThinkVision L193p · 4431-HB2','Core 2 Quad Q9550','4 GB','500 GB SATA HDD','1280 × 1024','Windows Vista Ultimate SP2','19 英寸 LCD','ThinkCentre Core 2 塔式工作站'],
    ['win-7-sp1','Windows 7 SP1',2011,'Lenovo ThinkVision L2440x','ThinkVision L2440x · 4421','Core i5-2500','8 GB','500 GB SATA HDD','1920 × 1200','Windows 7 Ultimate SP1','24 英寸宽屏 LCD','ThinkCentre M 系列主机'],
    ['win-10-21h2','Windows 10 21H2',2021,'Lenovo ThinkVision P27h-20','ThinkVision P27h-20','Core i7-11700','32 GB','1 TB NVMe SSD','2560 × 1440','Windows 10 Pro 21H2','27 英寸 QHD IPS','ThinkCentre M90t Gen 2']
  ];
  const devices=rows.map((r,i)=>{
    const [id,os,year,monitorModel,monitorName,chip,ram,storage,res,osFull,panel,hostModel]=r;
    const old=year<2005,crt=/CRT|复刻/i.test(monitorModel||''),crtInch=Number((String(monitorModel).match(/CRT-(\d+)/i)||[])[1]||17),w=crt?crtInch*23.2+20:year<2015?520:610,h=crt?crtInch*19+25:year<2015?330:365;
    const pts=res.split(' × ').map(Number),num=Number(String(os).match(/\d+/)?.[0]||1);
    return {
      id:'lenovo-'+id,name:'联想 '+monitorName+' + '+hostModel,nick:os+' · Lenovo 联想桌面工作站',year:Number(year),date:String(year)+'-10-01',
      family:'windows-pc',museum:'windows',windowsPC:true,macForm:'windows-workstation',modelNumber:monitorModel,monitorModel,monitorName,hostModel,
      windowsVersion:os,windowsRelease:osFull,chip,ram,storage,os:osFull,osv:num,
      dims:[h+210,w+240,crt?520:470],macDimensionsText:'显示器 + 立式主机 + 键盘鼠标（博物馆组合）',weight:old?28500:year<2015?21000:18500,
      display:{inch:crt?crtInch:year<2015?24:27,pts,res,ppi:crt?72:year<2015?92:109,tech:panel,r:0,y:0.5},
      colors:[{name:crt?'经典米灰':'Think 黑',frame:crt?'#b8b3a5':'#25282d',back:crt?'#a9a394':'#292d33',front:'#080a0d'}],
      frameMat:crt?'plasticMatte':'aluminumMatte',backMat:crt?'plasticMatte':'aluminumMatte',corner:crt?10:7,exp:2,profile:'flat',front:{home:null,cam:null},rear:{lenses:[]},
      buttons:{power:'front',vol:false,mute:false},network:'有线以太网 / 依年代支持 Wi-Fi',connector:(/CRT|复刻/i.test(monitorModel)?'VGA':monitorModel.includes('L170')?'VGA':monitorModel.includes('L1900')||monitorModel.includes('L193p')?'VGA + DVI':monitorModel.includes('L2440x')?'VGA + DVI + DisplayPort + USB':monitorModel.includes('L2321x')?'VGA + DisplayPort + USB':monitorModel.includes('LT2423')?'VGA + HDMI':'DisplayPort + HDMI + USB-C')+'；主机端口依年代提供 PS/2、USB、RJ-45 等接口',
      material:crt?'塑料 CRT 外壳 + 阴极射线管':'塑料 / 金属机身 + LCD 面板',camera:'无或外接 USB 摄像头',frontCamera:'无或外接摄像头',
      price:'年代配置模拟',tagline:os+' 时代的联想桌面工作站展品。',
      intro:['这是一套完整桌面电脑展品：联想显示器、对应年代的立式主机、键盘与鼠标。','显示器外壳、屏幕比例、支架、主机尺寸与内部配置随年代变化。'],
      highlights:['显示器型号：'+monitorModel,'主机平台：'+hostModel,'处理器：'+chip,'内存：'+ram,'存储：'+storage,'原生系统：'+osFull,'显示面板：'+panel+' · '+res],
      windowsMonitorPanel:panel,windowsResolution:res,windowsEra:year<1995?'classic':year<2001?'retro':year<2007?'xp':year<2012?'aero':year<2015?'metro':'modern',
      windowsRam:ram,windowsStorage:storage,windowsCpu:chip,
      macBodyThickness:16,macDimensionsText:'联想显示器 '+monitorModel+' + '+hostModel
    };
  });

  // Windows Phone 全代：WP7 / WP7.5 / WP7.8 / WP8 / WP8.1 / Windows 10 Mobile。
  // 每款保留对应年代的真实机型、屏幕、芯片与外观参数；运行独立的 Metro 手机界面。
  const phoneRows=[
    ['samsung-focus','Samsung Focus','SGH-i917',2010,'Windows Phone 7','4.0 英寸 Super AMOLED','480 × 800','Qualcomm Snapdragon S1 QSD8250','1 GHz 单核','512 MB','8 GB','黑色塑料一体机身','#16191d','5 MP','WP7'],
    ['htc-hd7','HTC HD7','T9292',2010,'Windows Phone 7','4.3 英寸 S-LCD','480 × 800','Qualcomm Snapdragon S1 QSD8250','1 GHz 单核','576 MB','8 GB','黑色金属 / 塑料机身','#202329','5 MP','WP7'],
    ['lumia-800','Nokia Lumia 800','RM-801',2011,'Windows Phone 7.5','3.7 英寸 AMOLED ClearBlack','480 × 800','Qualcomm Snapdragon S2 MSM8255','1.4 GHz 单核','512 MB','16 GB','聚碳酸酯一体成型机身','#168c9b','8 MP','WP7'],
    ['lumia-510','Nokia Lumia 510','RM-889',2012,'Windows Phone 7.8','4.0 英寸 TFT LCD','480 × 800','Qualcomm Snapdragon S1 MSM7227A','800 MHz 单核','256 MB','4 GB','彩色聚碳酸酯机身','#20a5a5','5 MP','WP78'],
    ['lumia-900','Nokia Lumia 900','RM-823',2012,'Windows Phone 7.5','4.3 英寸 AMOLED ClearBlack','480 × 800','Qualcomm Snapdragon S2 APQ8055','1.4 GHz 单核','512 MB','16 GB','聚碳酸酯机身','#168c9b','8 MP','WP7'],
    ['lumia-920','Nokia Lumia 920','RM-821',2012,'Windows Phone 8','4.5 英寸 IPS PureMotion HD+','768 × 1280','Qualcomm Snapdragon S4 Plus MSM8960','1.5 GHz 双核','1 GB','32 GB','彩色聚碳酸酯机身','#e6c928','8.7 MP PureView','WP8'],
    ['lumia-1020','Nokia Lumia 1020','RM-875',2013,'Windows Phone 8','4.5 英寸 AMOLED','768 × 1280','Qualcomm Snapdragon S4 Plus','1.5 GHz 双核','2 GB','32 GB','聚碳酸酯机身 / 圆形相机凸台','#f0dc28','41 MP PureView','WP8'],
    ['lumia-1520','Nokia Lumia 1520','RM-937',2013,'Windows Phone 8','6.0 英寸 IPS ClearBlack','1080 × 1920','Qualcomm Snapdragon 800','2.2 GHz 四核','2 GB','32 GB','聚碳酸酯大屏机身','#e7cf27','20 MP PureView','WP8'],
    ['lumia-930','Nokia Lumia 930','RM-1045',2014,'Windows Phone 8.1','5.0 英寸 AMOLED ClearBlack','1080 × 1920','Qualcomm Snapdragon 800','2.2 GHz 四核','2 GB','32 GB','金属边框 + 聚碳酸酯背盖','#72a84a','20 MP PureView','WP81'],
    ['lumia-640-xl','Microsoft Lumia 640 XL','RM-1062',2015,'Windows Phone 8.1','5.7 英寸 IPS ClearBlack','720 × 1280','Qualcomm Snapdragon 400','1.2 GHz 四核','1 GB','8 GB','可拆卸彩色聚碳酸酯后盖','#1687c8','13 MP','WP81'],
    ['lumia-550','Microsoft Lumia 550','RM-1127',2015,'Windows 10 Mobile','4.7 英寸 IPS LCD','720 × 1280','Qualcomm Snapdragon 210','1.1 GHz 四核','1 GB','8 GB','可拆卸聚碳酸酯后盖','#24272b','5 MP','W10M'],
    ['lumia-950','Microsoft Lumia 950','RM-1104',2015,'Windows 10 Mobile','5.2 英寸 AMOLED','1440 × 2560','Qualcomm Snapdragon 808','1.8 GHz 六核','3 GB','32 GB','聚碳酸酯可拆卸后盖','#202329','20 MP PureView','W10M'],
    ['lumia-950-xl','Microsoft Lumia 950 XL','RM-1085',2015,'Windows 10 Mobile','5.7 英寸 AMOLED','1440 × 2560','Qualcomm Snapdragon 810','2.0 GHz 八核','3 GB','32 GB','聚碳酸酯可拆卸后盖','#202329','20 MP PureView','W10M'],
    ['hp-elite-x3','HP Elite x3','V1M10',2016,'Windows 10 Mobile','5.96 英寸 AMOLED','1440 × 2560','Qualcomm Snapdragon 820','2.15 GHz 四核','4 GB','64 GB','金属边框 / 玻璃背板','#34383d','16 MP','W10M'],
    ['idol-4s-windows','Alcatel Idol 4S with Windows 10','6071W',2016,'Windows 10 Mobile','5.5 英寸 AMOLED','1080 × 1920','Qualcomm Snapdragon 820','2.15 GHz 四核','4 GB','64 GB','玻璃背板 + 金属边框','#17191d','21 MP','W10M']
  ];
  const windowsPhoneDevices=phoneRows.map(([id,name,model,year,release,panel,res,chip,cpu,ram,storage,body,color,camera,era])=>{
    const pts=res.split(' × ').map(Number),inch=Number((panel.match(/[0-9.]+/)||[])[0])||4.5,diag=inch*25.4,screenDiag=Math.hypot(pts[0],pts[1]),bodyH=Math.round(diag*pts[1]/screenDiag+34),bodyW=Math.round(diag*pts[0]/screenDiag+18);
    const colors=[{name:color==='#e6c928'||color==='#f0dc28'?'黄色':color==='#168c9b'?'青色':color==='#1687c8'?'蓝色':'深色',frame:color,back:color,front:'#080a0e'}];
    return {
      id:'windows-phone-'+id,name,nick:release+' · '+name,model,modelNumber:model,year,date:String(year)+'-10-01',
      family:'windows-phone',museum:'windows',windowsPhone:true,windowsRelease:release,windowsPhoneEra:era,
      os:release,osv:era==='WP7'?7:era==='WP8'?8:era==='WP81'?8.1:10,
      dims:[bodyH,bodyW,9],weight:era==='W10M'?165:145,
      display:{inch,pts,res,ppi:era==='W10M'?560:252,tech:panel,r:era==='W10M'?7:5,y:0.5},
      colors,frameMat:'aluminumMatte',backMat:'plasticMatte',corner:era==='WP7'?8:5,exp:2,profile:'flat',
      front:{home:null,cam:null},back:{style:'plain',logoY:.48},rear:{lenses:[{mp:camera,aperture:'f/2.2'}]},
      buttons:{power:'side',vol:'pill',volY:[16,25],volLen:6,mute:false},connector:year<2013?'Micro-USB':'Micro-USB 2.0',network:'Wi-Fi 802.11 b/g/n · Bluetooth · 3G / 4G LTE',
      material:body,camera,frontCamera:'前置摄像头（依型号）',chip,cpu,ram,storage,
      tagline:release+' 时代的 Windows Phone 触屏手机。',price:'年代配置模拟',
      intro:[name+'（'+model+'）是 Windows Phone 手机博物馆展品。','系统采用对应年代的 Windows Phone Metro 磁贴界面，保留该代硬件比例、屏幕与按键布局。'],
      highlights:['型号：'+model,'原生系统：'+release,'处理器：'+chip+' · '+cpu,'内存：'+ram,'存储：'+storage,'显示屏：'+panel+' · '+res,'主摄像头：'+camera],
      windowsPhonePanel:panel,windowsPhoneResolution:res,windowsPhoneCpu:chip,windowsPhoneRam:ram,windowsPhoneStorage:storage
    };
  });
  window.WINDOWS_PHONE_DEVICES=windowsPhoneDevices;
  window.WINDOWS_DEVICES=devices;
  window.PHONES.push(...devices,...windowsPhoneDevices);
})();