/* Windows 博物馆：Lenovo / ThinkVision 桌面工作站时间线。早期 CRT 为馆藏复刻型号，不冒充真实 ThinkVision SKU。 */
(() => {
  const rows = [
    ['win-101','Windows 1.01',1985,'Lenovo Museum CRT-14','联想馆藏 CRT-14（复刻）','IBM PC/XT 兼容机 · 8088 4.77 MHz','640 KB','20 MB HDD','640 × 400','DOS 2.0 + Windows 1.01','灰米色 CRT','Lenovo Museum PC/XT 兼容主机（复刻）'],
    ['win-20','Windows 2.0',1987,'Lenovo Museum CRT-14 II','联想馆藏 CRT-14 II（复刻）','286 兼容机 · Intel 80286 8 MHz','1 MB','40 MB HDD','640 × 480','MS-DOS 3.3 + Windows 2.0','米白 CRT','Lenovo Museum 286 桌面主机（复刻）'],
    ['win-21','Windows 2.1',1988,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','386 SX 兼容机 · 16 MHz','2 MB','80 MB HDD','640 × 480','MS-DOS 4.0 + Windows/286 2.1','米白 CRT','Lenovo Museum 386 SX 桌面主机（复刻）'],
    ['win-30','Windows 3.0',1990,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','386 DX 兼容机 · 25 MHz','4 MB','120 MB HDD','640 × 480','MS-DOS 5.0 + Windows 3.0','米白 CRT','Lenovo Museum 386 DX 桌面主机（复刻）'],
    ['win-31','Windows 3.1',1992,'Lenovo Museum CRT-15','联想馆藏 CRT-15（复刻）','486 DX2 兼容机 · 66 MHz','8 MB','420 MB HDD','800 × 600','MS-DOS 6.22 + Windows 3.1','米白 CRT','Lenovo Museum Lenovo Museum 486 DX2 桌面主机（复刻）（复刻）'],
    ['win-nt31','Windows NT 3.1',1993,'Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium 60 MHz 工作站','16 MB','1 GB HDD','1024 × 768','Windows NT 3.1 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt35','Windows NT 3.5',1994,'Lenovo Museum CRT-17 II','联想馆藏 CRT-17 II（复刻）','Pentium 90 MHz 工作站','16 MB','1 GB HDD','1024 × 768','Windows NT 3.5 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt351','Windows NT 3.51',1995,'Lenovo Museum CRT-17 III','联想馆藏 CRT-17 III（复刻）','Pentium 100 MHz 工作站','32 MB','2 GB HDD','1024 × 768','Windows NT 3.51 Workstation','米白 CRT','Lenovo Museum Pentium 工作站主机（复刻）'],
    ['win-nt4','Windows NT 4.0',1996,'Lenovo Museum CRT-17 IV','联想馆藏 CRT-17 IV（复刻）','Pentium Pro 200 MHz','32 MB','2 GB HDD','1024 × 768','Windows NT 4.0 Workstation','米白 CRT','Lenovo Museum Pentium Pro 工作站主机（复刻）'],
    ['win-95','Windows 95',1995,'Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium 100 MHz · PCI 显卡','16 MB','1.2 GB HDD','800 × 600','Windows 95 OSR2','米白 CRT','Lenovo Museum Pentium 桌面主机（复刻）'],
    ['win-98','Windows 98','1998','Lenovo Museum CRT-17','联想馆藏 CRT-17（复刻）','Pentium II 350 MHz','64 MB','6.4 GB HDD','1024 × 768','Windows 98 Second Edition','米白 CRT','Lenovo Museum Pentium II 桌面主机（复刻）'],
    ['win-2000','Windows 2000',2000,'Lenovo Museum CRT-19','联想馆藏 CRT-19（复刻）','Pentium III 800 MHz','128 MB','20 GB HDD','1280 × 1024','Windows 2000 Professional','灰黑 CRT','Lenovo Museum Pentium III 桌面主机（复刻）'],
    ['win-me','Windows Me',2000,'Lenovo Museum CRT-19','联想馆藏 CRT-19（复刻）','Pentium III 1 GHz','128 MB','30 GB HDD','1280 × 1024','Windows Millennium Edition','灰黑 CRT','ThinkCentre 早期塔式主机'],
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
    ['win-98-fe','Windows 98 First Edition',1998,'Lenovo Museum CRT-17 FE','联想馆藏 CRT-17 FE（复刻）','Pentium II 266 MHz','32 MB','4.3 GB HDD','1024 × 768','Windows 98 First Edition','米白 CRT','Pentium II 桌面主机'],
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
      family:'windows-pc',museum:'windows',windowsPC:true,mac:true,macForm:'windows-workstation',modelNumber:monitorModel,monitorModel,monitorName,hostModel,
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
  window.WINDOWS_DEVICES=devices;
  window.PHONES.push(...devices);
})();