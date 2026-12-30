/* Apple Mac museum catalogue: representative original designs across every major Mac family and architecture.
 * Dimensions/specifications are model-level reference values; individual configurations varied. */
(function(){
const C=(name,frame,back,front='black')=>({name,frame,back,front});
const rows=[
['mac-128k','Macintosh 128K','Macintosh 128K',1984,'1984-01-24','compact',[410,244,277],9,'System 1.0','68000 8 MHz','128 KB','400 KB floppy','9-inch monochrome CRT','512 × 342','beige','#c8b99b','#c8b99b'],
['mac-plus','Macintosh Plus','Macintosh Plus',1986,'1986-01-16','compact',[410,244,277],9,'System 3.0','68000 8 MHz','1 MB','800 KB floppy','9-inch monochrome CRT','512 × 342','platinum','#c8c6b9','#c8c6b9'],
['mac-se30','Macintosh SE/30','SE/30',1989,'1989-01-19','compact',[410,244,277],9,'System 6.0','68030 16 MHz','1 MB','40 MB HDD','9-inch monochrome CRT','512 × 342','platinum','#c8c6b9','#c8c6b9'],
['mac-colorclassic','Macintosh Color Classic','Color Classic',1993,'1993-02-10','compact',[330,250,380],10,'System 7.1','68030 16 MHz','4 MB','80 MB HDD','10-inch color CRT','512 × 384','platinum','#c8c6b9','#c8c6b9'],
['mac-powerbook100','PowerBook 100','PowerBook 100',1991,'1991-10-21','laptop',[57,279,215],9,'System 7.0.1','68000 16 MHz','2 MB','20 MB HDD','9-inch passive-matrix LCD','640 × 400','black','#25272a','#25272a'],
['mac-powerbookg3','PowerBook G3 (Pismo)','PowerBook G3',2000,'2000-02-16','laptop',[48,292,235],14,'Mac OS 9.0.2','PowerPC G3 400 MHz','64 MB','6 GB HDD','14.1-inch TFT','1024 × 768','black','#25272a','#25272a'],
['mac-powerbookg4','PowerBook G4 Titanium','PowerBook G4',2001,'2001-01-09','laptop',[26,241,220],15,'Mac OS 9 / OS X','PowerPC G4 400 MHz','128 MB','10 GB HDD','15.2-inch TFT','1152 × 768','titanium','#aeb2b8','#777b82'],
['mac-ibookg3','iBook G3 Clamshell','iBook G3',1999,'1999-07-21','laptop',[46,300,245],12,'Mac OS 8.6','PowerPC G3 300 MHz','32 MB','3.2 GB HDD','12.1-inch TFT','800 × 600','blueberry','#4779b7','#4779b7'],
['mac-ibookg4','iBook G4','iBook G4',2003,'2003-10-22','laptop',[34,285,230],12,'Mac OS X 10.3','PowerPC G4 800 MHz','256 MB','30 GB HDD','12.1-inch TFT','1024 × 768','white','#e7e6e2','#e7e6e2'],
['mac-imacg3','iMac G3 Bondi Blue','iMac G3',1998,'1998-08-15','imac',[430,397,381],15,'Mac OS 8.1','PowerPC G3 233 MHz','32 MB','4 GB HDD','15-inch CRT','1024 × 768','bondi blue','#4f9ba2','#4f9ba2'],
['mac-imacg4','iMac G4 15-inch','iMac G4',2002,'2002-01-07','imac-arm',[430,406,406],15,'Mac OS X 10.1','PowerPC G4 700 MHz','128 MB','40 GB HDD','15-inch LCD','1024 × 768','white','#ecebe7','#ecebe7'],
['mac-imacg5','iMac G5 20-inch','iMac G5',2004,'2004-08-31','imac',[472,493,189],20,'Mac OS X 10.3','PowerPC G5 1.6 GHz','256 MB','80 GB HDD','20-inch LCD','1680 × 1050','white','#ecebe7','#ecebe7'],
['mac-emac','eMac','eMac',2002,'2002-04-29','crt',[450,406,430],17,'Mac OS X 10.1','PowerPC G4 700 MHz','128 MB','40 GB HDD','17-inch CRT','1280 × 960','white','#e5e4df','#e5e4df'],
['mac-imac-intel','iMac 24-inch Aluminum','iMac Intel',2007,'2007-08-07','imac',[469,568,207],24,'Mac OS X 10.4','Intel Core 2 Duo','1 GB','250 GB HDD','24-inch LCD','1920 × 1200','aluminum','#aeb3b9','#24262a'],
['mac-macmini-g4','Mac mini G4','Mac mini',2005,'2005-01-11','mini',[51,165,165],0,'Mac OS X 10.3','PowerPC G4 1.25 GHz','256 MB','40 GB HDD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['mac-powermacg4cube','Power Mac G4 Cube','Power Mac G4 Cube',2000,'2000-07-19','tower',[249,197,197],0,'Mac OS 9','PowerPC G4 450 MHz','64 MB','20 GB HDD','无内置显示屏','外接显示器','clear','#b8c5cc','#d7e4e8'],
['mac-powermacg5','Power Mac G5','Power Mac G5',2003,'2003-06-23','tower',[511,206,475],0,'Mac OS X 10.2','PowerPC G5 1.6 GHz','256 MB','80 GB HDD','无内置显示屏','外接显示器','aluminum','#aeb3b9','#24262a'],
['mac-macpro2006','Mac Pro (2006)','Mac Pro',2006,'2006-08-07','tower',[511,206,475],0,'Mac OS X 10.4','Intel Xeon','1 GB','250 GB HDD','无内置显示屏','外接显示器','aluminum','#aeb3b9','#24262a'],
['mac-macbook2006','MacBook (2006) 13-inch','MacBook',2006,'2006-05-16','laptop',[28,325,227],13.3,'Mac OS X 10.4','Intel Core Duo','512 MB','60 GB HDD','13.3-inch LCD','1280 × 800','white','#e7e6e2','#e7e6e2'],
['mac-macbookair2008','MacBook Air (2008)','MacBook Air',2008,'2008-01-15','laptop',[19.4,325,227],13.3,'Mac OS X 10.5','Intel Core 2 Duo','2 GB','80 GB HDD','13.3-inch LED','1280 × 800','aluminum','#b9bdc2','#b9bdc2'],
['mac-macbookpro-retina','MacBook Pro Retina 15-inch','MacBook Pro',2012,'2012-06-11','laptop',[18,359,247],15.4,'OS X Mountain Lion 10.8','Intel Core i7','8 GB','256 GB SSD','15.4-inch Retina','2880 × 1800','aluminum','#b9bdc2','#b9bdc2'],
['mac-imacpro','iMac Pro','iMac Pro',2017,'2017-12-14','imac',[516,650,203],27,'macOS High Sierra 10.13','Intel Xeon W','32 GB','1 TB SSD','27-inch 5K Retina','5120 × 2880','space gray','#62666d','#282a2e'],
['mac-macmini-m1','Mac mini (M1, 2020)','Mac mini',2020,'2020-11-17','mini',[36,197,197],0,'macOS Big Sur 11','Apple M1','8 GB','256 GB SSD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['mac-macbookair-m1','MacBook Air (M1, 2020)','MacBook Air',2020,'2020-11-17','laptop',[16.1,304,212],13.3,'macOS Big Sur 11','Apple M1','8 GB','256 GB SSD','13.3-inch Retina','2560 × 1600','gold','#c9ad8e','#c9ad8e'],
['mac-macbookpro-m1','MacBook Pro 14-inch (2021)','MacBook Pro',2021,'2021-10-26','laptop-notch',[15.5,313,221],14.2,'macOS Monterey 12','Apple M1 Pro','16 GB','512 GB SSD','14.2-inch Liquid Retina XDR','3024 × 1964','space gray','#777b82','#25272a'],
['mac-imac-m1','iMac 24-inch (M1, 2021)','iMac',2021,'2021-05-21','imac-slim',[461,547,147],24,'macOS Big Sur 11','Apple M1','8 GB','256 GB SSD','24-inch 4.5K Retina','4480 × 2520','blue','#6c9db9','#6c9db9'],
['mac-macstudio','Mac Studio (2022)','Mac Studio',2022,'2022-03-18','studio',[95,197,197],0,'macOS Monterey 12','Apple M1 Max','32 GB','512 GB SSD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['mac-macpro-2023','Mac Pro (2023)','Mac Pro',2023,'2023-06-13','tower',[529,218,450],0,'macOS Ventura 13','Apple M2 Ultra','64 GB','1 TB SSD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['mac-macbookair-m3','MacBook Air 15-inch (M3, 2024)','MacBook Air',2024,'2024-03-08','laptop',[11.5,340,238],15.3,'macOS Sonoma 14','Apple M3','8 GB','256 GB SSD','15.3-inch Liquid Retina','2880 × 1864','midnight','#333b49','#20252e'],
['mac-macmini-m4','Mac mini (M4, 2024)','Mac mini',2024,'2024-11-08','mini',[50,127,127],0,'macOS Sequoia 15','Apple M4','16 GB','256 GB SSD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['mac-macbookpro-m4','MacBook Pro 16-inch (M4 Pro, 2024)','MacBook Pro',2024,'2024-11-08','laptop-notch',[16.8,355,248],16.2,'macOS Sequoia 15','Apple M4 Pro','24 GB','512 GB SSD','16.2-inch Liquid Retina XDR','3456 × 2234','space black','#55585d','#242629'],
['mac-macstudio-m4','Mac Studio (2025)','Mac Studio',2025,'2025-03-12','studio',[95,197,197],0,'macOS Sequoia 15','Apple M4 Max','36 GB','512 GB SSD','无内置显示屏','外接显示器','silver','#c5c8cc','#c5c8cc'],
['macbookneo-2026','MacBook Neo','MacBook Neo',2026,'2026-03-11','laptop',[12.7,297,206],13,'macOS 27','Apple A-series','8 GB','256 GB SSD','13-inch Liquid Retina','2408 × 1506','blush','#d7a4a7','#d7a4a7']
];
const out=rows.map(r=>{const [id,name,nick,year,date,form,dims,inch,os,chip,ram,storage,screen,res,color,frame,back]=r;const external=inch===0;const laptop=form==='laptop'||form==='laptop-notch';const actualDims=laptop?[Math.round(dims[2]*.92),dims[1],dims[2]]:dims;return {
 id,name,nick,year,date,tagline:name+' · Apple Mac 电脑展品',family:'mac',mac:true,buttons:{power:'side',vol:null,mute:null,camCtrl:false},macForm:form,macBodyThickness:laptop?dims[0]:null,dims:actualDims,weight:Math.round(dims[0]*dims[1]*dims[2]/90000+500),display:{inch,pts:external?[1280,800]:[form==='laptop'||form==='laptop-notch'?1440:form==='compact'||form==='crt'?1024:1440,form==='laptop'||form==='laptop-notch'?900:form==='compact'||form==='crt'?768:900],res,ppi:form==='compact'?72:form==='crt'?90:form==='imac'?110:220,tech:screen,y:0,notch:form==='laptop-notch'?[190,34]:null},corner:form==='compact'?8:5,exp:2,frameMat:'aluminum',backMat:'aluminum',os,osv:parseFloat((os.match(/(\d+(?:\.\d+)?)/)||[])[1])||1,colors:[C(color,frame,back)],chip,ram,storage,camera:'—',frontCamera:'—',material:form==='compact'?'塑料一体式机壳':form.includes('laptop')?'铝合金机身与显示屏':form==='imac'?'一体式显示器机身':'铝合金机箱',connector:'依具体配置',network:'以太网 / Wi‑Fi（依型号）',price:'依首发配置',macForm:form,macModelYear:year,
 source:'Apple 官方 Mac 技术规格与 EveryMac 历史型号资料交叉整理'
}});
window.MAC_MODELS=out;
window.PHONES=(window.PHONES||[]).concat(out);
})();