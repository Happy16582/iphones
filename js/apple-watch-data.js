/* Apple Watch 全系列目录。尺寸为表壳外形近似值，型号/代际按 Apple 官方识别资料整理。 */
(function(){
 const rows=[
  ['watch-1-38','Apple Watch（第一代）38mm',2015,38.6,33.3,10.5,'A1553','S1','watchOS 1.0','不锈钢 / 铝金属 / Edition',true,'OLED Retina',290],
  ['watch-1-42','Apple Watch（第一代）42mm',2015,42,35.9,10.5,'A1554','S1','watchOS 1.0','不锈钢 / 铝金属 / Edition',true,'OLED Retina',390],
  ['watch-s1-38','Apple Watch Series 1 38mm',2016,38,33.3,10.5,'A1802','S1P','watchOS 3','铝金属',false,'OLED Retina',290],
  ['watch-s1-42','Apple Watch Series 1 42mm',2016,42.5,36.4,10.5,'A1803','S1P','watchOS 3','铝金属',false,'OLED Retina',390],
  ['watch-s2-38','Apple Watch Series 2 38mm',2016,38,33.3,11.4,'A1757','S2','watchOS 3','铝金属 / 不锈钢 / 陶瓷',true,'OLED Retina',1000],
  ['watch-s2-42','Apple Watch Series 2 42mm',2016,42.5,36.4,11.4,'A1758','S2','watchOS 3','铝金属 / 不锈钢 / 陶瓷',true,'OLED Retina',1000],
  ['watch-s3-38','Apple Watch Series 3 38mm',2017,38,33.3,11.4,'A1858','S3','watchOS 4','铝金属 / 不锈钢',true,'OLED Retina',1000],
  ['watch-s3-42','Apple Watch Series 3 42mm',2017,42.5,36.4,11.4,'A1859','S3','watchOS 4','铝金属 / 不锈钢',true,'OLED Retina',1000],
  ['watch-s4-40','Apple Watch Series 4 40mm',2018,40,34,10.7,'A1977','S4','watchOS 5','铝金属 / 不锈钢',true,'LTPO OLED Retina',1000],
  ['watch-s4-44','Apple Watch Series 4 44mm',2018,44,37.8,10.7,'A1978','S4','watchOS 5','铝金属 / 不锈钢',true,'LTPO OLED Retina',1000],
  ['watch-s5-40','Apple Watch Series 5 40mm',2019,40,34,10.7,'A2092','S5','watchOS 6','铝金属 / 不锈钢 / 钛金属 / 陶瓷',true,'LTPO OLED Always-On',1000],
  ['watch-s5-44','Apple Watch Series 5 44mm',2019,44,37.8,10.7,'A2093','S5','watchOS 6','铝金属 / 不锈钢 / 钛金属 / 陶瓷',true,'LTPO OLED Always-On',1000],
  ['watch-se1-40','Apple Watch SE（第一代）40mm',2020,40,34,10.7,'A2351','S5','watchOS 7','铝金属',false,'Retina OLED',1000],
  ['watch-se1-44','Apple Watch SE（第一代）44mm',2020,44,37.8,10.7,'A2352','S5','watchOS 7','铝金属',false,'Retina OLED',1000],
  ['watch-s6-40','Apple Watch Series 6 40mm',2020,40,34,10.7,'A2291','S6','watchOS 7','铝金属 / 不锈钢 / 钛金属',true,'LTPO OLED Always-On',1000],
  ['watch-s6-44','Apple Watch Series 6 44mm',2020,44,37.8,10.7,'A2292','S6','watchOS 7','铝金属 / 不锈钢 / 钛金属',true,'LTPO OLED Always-On',1000],
  ['watch-s7-41','Apple Watch Series 7 41mm',2021,41,35,10.7,'A2473','S7','watchOS 8','铝金属 / 不锈钢 / 钛金属',true,'LTPO OLED Always-On',1000],
  ['watch-s7-45','Apple Watch Series 7 45mm',2021,45,38,10.7,'A2474','S7','watchOS 8','铝金属 / 不锈钢 / 钛金属',true,'LTPO OLED Always-On',1000],
  ['watch-se2-40','Apple Watch SE（第二代）40mm',2022,40,34,10.7,'A2722','S8','watchOS 9','铝金属',false,'Retina OLED',1000],
  ['watch-se2-44','Apple Watch SE（第二代）44mm',2022,44,37.8,10.7,'A2723','S8','watchOS 9','铝金属',false,'Retina OLED',1000],
  ['watch-s8-41','Apple Watch Series 8 41mm',2022,41,35,10.7,'A2772','S8','watchOS 9','铝金属 / 不锈钢',true,'LTPO OLED Always-On',1000],
  ['watch-s8-45','Apple Watch Series 8 45mm',2022,45,38,10.7,'A2773','S8','watchOS 9','铝金属 / 不锈钢',true,'LTPO OLED Always-On',1000],
  ['watch-s9-41','Apple Watch Series 9 41mm',2023,41,35,10.7,'A2978','S9','watchOS 10','铝金属 / 不锈钢',true,'LTPO OLED Always-On',2000],
  ['watch-s9-45','Apple Watch Series 9 45mm',2023,45,38,10.7,'A2980','S9','watchOS 10','铝金属 / 不锈钢',true,'LTPO OLED Always-On',2000],
  ['watch-ultra-49','Apple Watch Ultra 49mm',2022,49,44,14.4,'A2622','S8','watchOS 9','钛金属',true,'LTPO OLED Always-On',2000],
  ['watch-ultra2-49','Apple Watch Ultra 2 49mm',2023,49,44,14.4,'A2986','S9','watchOS 10','钛金属',true,'LTPO OLED Always-On',3000],
  ['watch-s10-42','Apple Watch Series 10 42mm',2024,42,36,9.7,'A2997','S10','watchOS 11','铝金属 / 钛金属',true,'广视角 LTPO3 OLED',2000],
  ['watch-s10-46','Apple Watch Series 10 46mm',2024,46,39,9.7,'A2999','S10','watchOS 11','铝金属 / 钛金属',true,'广视角 LTPO3 OLED',2000],
  ['watch-s11-42','Apple Watch Series 11 42mm',2025,42,36,9.7,'A3331','S11','watchOS 26','铝金属 / 钛金属',true,'广视角 LTPO OLED',2000],
  ['watch-s11-46','Apple Watch Series 11 46mm',2025,46,39,9.7,'A3333','S11','watchOS 26','铝金属 / 钛金属',true,'广视角 LTPO OLED',2000],
  ['watch-se3-40','Apple Watch SE（第三代）40mm',2025,40,34,10.7,'A3324','S10','watchOS 26','铝金属',false,'Retina OLED',1000],
  ['watch-se3-44','Apple Watch SE（第三代）44mm',2025,44,37.8,10.7,'A3325','S10','watchOS 26','铝金属',false,'Retina OLED',1000],
  ['watch-ultra3-49','Apple Watch Ultra 3 49mm',2025,49,44,12,'Apple model family','S10','watchOS 26','钛金属',true,'广视角 LTPO3 OLED',3000],
  ['watch-s12-42','Apple Watch Series 12 42mm',2026,42,36,9.7,'A3581','S12','watchOS 27','铝金属 / 钛金属 / 陶瓷',true,'广视角 LTPO OLED',2000],
  ['watch-s12-46','Apple Watch Series 12 46mm',2026,46,39,9.7,'A3584','S12','watchOS 27','铝金属 / 钛金属 / 陶瓷',true,'广视角 LTPO OLED',2000],
  ['watch-ultra4-49','Apple Watch Ultra 4 49mm',2026,49,44,12,'A3579','S12','watchOS 27','钛金属',true,'广视角 LTPO3 OLED',3000]
 ];
 const palettes=[
  {name:'午夜色铝金属',frame:'#202329',back:'#252a30',front:'black'},
  {name:'星光色铝金属',frame:'#c9bda8',back:'#c9bda8',front:'black'},
  {name:'银色',frame:'#c9cdd2',back:'#c9cdd2',front:'black'},
  {name:'钛金属原色',frame:'#aaa9a4',back:'#aaa9a4',front:'black'},
  {name:'橙色（Ultra）',frame:'#b8b0a3',back:'#b8b0a3',front:'black'}
 ];
 const watches=rows.map((r,i)=>{
  const [id,name,year,h,w,th,model,chip,os,materials,aod,tech,nits]=r;
  const ultra=id.includes('ultra'),series=parseInt((id.match(/(?:s|se)(\d+)/)||[])[1]||'0');
  const color=ultra?palettes[4]:(year>=2024?palettes[0]:palettes[2]);
  const screenInch=ultra?2.0:(h>=44?1.9:1.7);
  const sizeKey=id.includes('ultra')?((id.includes('ultra3')||id.includes('ultra4'))?'ultra-new':'ultra-old'):(id.includes('s10')||id.includes('s11')||id.includes('s12')?('new-'+h):String(Math.round(h)));
  const resolutions={'38':[272,340],'42':[312,390],'40':[324,394],'44':[368,448],'41':[352,430],'45':[396,484],'ultra-old':[410,502],'ultra-new':[422,514],'new-42':[374,446],'new-46':[416,496]};
  const screenPts=resolutions[sizeKey]||[320,390];
  const displayArea=sizeKey==='ultra-new'?1245:(sizeKey==='ultra-old'?1185:({'38':563,'42':740,'40':759,'44':977,'41':904,'45':1143,'new-42':989,'new-46':1220}[sizeKey]||800));
  const watchOSMajor=Number((os.match(/(\\d+)/)||[])[1]||1);
  const bandType=ultra?'Ocean / Alpine / Trail':(year<2020?'Sport / Woven Nylon / Leather':'Sport Band / Solo Loop / Braided Solo Loop');
  return {
   id,family:'apple-watch',watch:true,name,year,date:year+'-09-01',tagline:'Apple Watch · '+os+' · '+materials,
   dims:[h,w,th],weight:ultra?61:((h>=44)?38:32),
   display:{inch:screenInch,pts:screenPts,res:screenPts[0]+' × '+screenPts[1],area:displayArea,ppi:326,tech,r:Math.min(w*.16,5),y:0},
   corner:Math.min(w*.24,9),exp:3,profile:'round',round:{f:1.0,b:1.1,n:2.4,glassBack:false},
   front:{home:null,ear:null,cam:null},rear:{lenses:[]},
   buttons:{power:'side',powerY:ultra?12:9,powerLen:ultra?12:10,mute:null,vol:null},
   port:'none',jack:'none',back:{style:'watch',logoY:.35,text:false},
   frameMat:'aluminum',backMat:'glass',bezel:true,os,osv:year,
   colors:[color],chip:'Apple '+chip+' SiP',ram:'封装式系统内存',storage:year>=2024?'64 GB':'8 / 16 / 32 GB',
   camera:'无',frontCamera:'无',material:materials,connector:'磁吸式 Apple Watch 充电器（无线感应充电）',
   network:'GPS / GPS + Cellular（依配置）',price:'停产或依在售配置',watchModel:model,watchChip:chip,watchOS:os,
   watchAOD:aod,watchNits:nits,watchUltra:ultra,watchBand:bandType,watchOSMajor,watchResolution:screenPts,watchDisplayArea:displayArea,watchCellular:year>=2017&&!id.includes('se')?'GPS / GPS + Cellular（依型号）':'GPS（无蜂窝版本）',watchForceTouch:watchOSMajor<8,watchCaseHeight:h,watchCaseWidth:w,watchVerified:!id.includes('s12')&&!id.includes('ultra4'),
   watchBandColor:ultra?'#30343a':'#25282d',watchCrown:ultra?'带橙色圈的 Digital Crown':'Digital Crown',
   intro:[name+' 为 Apple Watch '+(ultra?'Ultra 户外系列':'主线 / SE 系列')+'。尺寸、显示分辨率和功能按公开技术规格录入；三维外观仍为程序化重建，并非苹果原厂 CAD。','型号标识：'+model+'；芯片：'+chip+'；系统：'+os+'。','表壳材料：'+materials+'；显示技术：'+tech+'；峰值亮度资料值：'+nits+' nits。'],
   highlights:[ultra?'带橙色圈的 Digital Crown':'Digital Crown','watchOS '+os.split(' ').pop(),'心率与运动传感器（依代际）',aod?'全天候显示':'抬腕 / 轻点唤醒',ultra?'Action Button / 户外强化结构':'Digital Crown + 侧边按钮']
  };
 });
 window.PHONES.push(...watches);
 window.APPLE_WATCHES=watches;
})();