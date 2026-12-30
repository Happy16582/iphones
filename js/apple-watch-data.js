/* Apple Watch 全系列目录。尺寸为表壳外形近似值，型号/代际按 Apple 官方识别资料整理。 */
(function(){
 const rows=[
  ['watch-1-38','Apple Watch（第一代）38mm',2015,38.6,33.3,10.5,'A1553','S1','watchOS 1.0','不锈钢 / 铝金属 / Edition',true,'OLED Retina',290],
  ['watch-1-42','Apple Watch（第一代）42mm',2015,42,35.9,10.5,'A1554','S1','watchOS 1.0','不锈钢 / 铝金属 / Edition',true,'OLED Retina',390],
  ['watch-s1-38','Apple Watch Series 1 38mm',2016,38,33.3,10.5,'A1802','S1P','watchOS 3','铝金属',false,'OLED Retina',290],
  ['watch-s1-42','Apple Watch Series 1 42mm',2016,42.5,36.4,10.5,'A1803','S1P','watchOS 3','铝金属',false,'OLED Retina',390],
  ['watch-s2-38','Apple Watch Series 2 38mm',2016,38,33.3,11.4,'A1757','S2','watchOS 3','铝金属 / 不锈钢 / 陶瓷',false,'OLED Retina',1000],
  ['watch-s2-42','Apple Watch Series 2 42mm',2016,42.5,36.4,11.4,'A1758','S2','watchOS 3','铝金属 / 不锈钢 / 陶瓷',false,'OLED Retina',1000],
  ['watch-s3-38','Apple Watch Series 3 38mm',2017,38,33.3,11.4,'A1858','S3','watchOS 4','铝金属 / 不锈钢',false,'OLED Retina',1000],
  ['watch-s3-42','Apple Watch Series 3 42mm',2017,42.5,36.4,11.4,'A1859','S3','watchOS 4','铝金属 / 不锈钢',false,'OLED Retina',1000],
  ['watch-s4-40','Apple Watch Series 4 40mm',2018,40,34,10.7,'A1977','S4','watchOS 5','铝金属 / 不锈钢',false,'LTPO OLED Retina',1000],
  ['watch-s4-44','Apple Watch Series 4 44mm',2018,44,37.8,10.7,'A1978','S4','watchOS 5','铝金属 / 不锈钢',false,'LTPO OLED Retina',1000],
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
  ['watch-se3-40','Apple Watch SE（第三代）40mm',2025,40,34,10.7,'A3324','S10','watchOS 26','铝金属',true,'LTPO OLED Always-On',1000],
  ['watch-se3-44','Apple Watch SE（第三代）44mm',2025,44,37.8,10.7,'A3325','S10','watchOS 26','铝金属',true,'LTPO OLED Always-On',1000],
  ['watch-ultra3-49','Apple Watch Ultra 3 49mm',2025,49,44,12,'A3281','S10','watchOS 26','钛金属',true,'广视角 LTPO3 OLED',3000],
  ['watch-s12-42','Apple Watch Series 12 42mm',2026,42,37,9.7,'A3581','S11','watchOS 27','铝金属 / 钛金属 / 陶瓷',true,'Always-On Retina LTPO3 OLED',2000],
  ['watch-s12-46','Apple Watch Series 12 46mm',2026,46,40,9.7,'A3584','S11','watchOS 27','铝金属 / 钛金属 / 陶瓷',true,'广视角 LTPO OLED',2000],
  ['watch-ultra4-49','Apple Watch Ultra 4 49mm',2026,49,44,12,'A3579','S11','watchOS 27','钛金属',true,'广视角 LTPO3 OLED',3000]
 ];
 const finish=(name,frame,material='aluminum')=>({name,frame,back:frame,front:'black',material});
 const paletteFor=(id,year,ultra)=>{
  if(ultra)return [finish('钛金属原色','#aaa9a4','titanium'),finish('黑色钛金属','#292c30','titanium')];
  if(id.includes('s12'))return [finish('深空灰色铝金属','#44474b'),finish('黑色铝金属','#17191c'),finish('浅金色铝金属','#d3c4a5'),finish('暗铜色铝金属','#72564b'),finish('原色钛金属','#aaa9a4','titanium'),finish('亮金色钛金属','#d5bb8b','titanium'),finish('珍珠白色陶瓷','#f2f0e9','ceramic'),finish('暗夜蓝色陶瓷','#1c2c46','ceramic')];
  if(id.includes('s11'))return [finish('玫瑰金铝金属','#d5a99b'),finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('亮黑色铝金属','#17191c'),finish('原色钛金属','#aaa9a4','titanium'),finish('金色钛金属','#c9ad83','titanium'),finish('石板色钛金属','#55585c','titanium')];
  if(id.includes('s10'))return [finish('亮黑色铝金属','#17191c'),finish('玫瑰金铝金属','#d5b0a4'),finish('银色铝金属','#c8ccd0'),finish('原色钛金属','#aaa9a4','titanium'),finish('金色钛金属','#c9ad83','titanium'),finish('石板色钛金属','#55585c','titanium')];
  if(id.includes('s9'))return [finish('粉色铝金属','#e5b7bd'),finish('午夜色铝金属','#24272d'),finish('星光色铝金属','#d6cbbb'),finish('银色铝金属','#c8ccd0'),finish('红色铝金属','#b9232e'),finish('石墨色不锈钢','#55585c','steel'),finish('银色不锈钢','#c8ccd0','steel'),finish('金色不锈钢','#c7a36d','steel')];
  if(id.includes('s8'))return [finish('午夜色铝金属','#24272d'),finish('星光色铝金属','#d6cbbb'),finish('银色铝金属','#c8ccd0'),finish('红色铝金属','#b9232e'),finish('石墨色不锈钢','#55585c','steel'),finish('银色不锈钢','#c8ccd0','steel'),finish('金色不锈钢','#c7a36d','steel')];
  if(id.includes('s7'))return [finish('午夜色铝金属','#24272d'),finish('星光色铝金属','#d6cbbb'),finish('绿色铝金属','#526d5d'),finish('蓝色铝金属','#426b9a'),finish('红色铝金属','#b9232e'),finish('银色不锈钢','#c8ccd0','steel'),finish('石墨色不锈钢','#55585c','steel'),finish('原色钛金属','#aaa9a4','titanium')];
  if(id.includes('s6'))return [finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83'),finish('蓝色铝金属','#426b9a'),finish('红色铝金属','#b9232e'),finish('石墨色不锈钢','#55585c','steel'),finish('金色不锈钢','#c7a36d','steel'),finish('原色钛金属','#aaa9a4','titanium')];
  if(id.includes('s5'))return [finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83'),finish('银色不锈钢','#c8ccd0','steel'),finish('深空黑色不锈钢','#25272b','steel'),finish('原色钛金属','#aaa9a4','titanium'),finish('白色精密陶瓷','#f0efeb','ceramic')];
  if(id.includes('s4'))return [finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83'),finish('银色不锈钢','#c8ccd0','steel'),finish('深空黑色不锈钢','#25272b','steel'),finish('金色不锈钢','#c7a36d','steel')];
  if(id.includes('s3'))return [finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83'),finish('红色铝金属','#b9232e'),finish('银色不锈钢','#c8ccd0','steel'),finish('深空黑色不锈钢','#25272b','steel')];
  if(id.includes('s2'))return [finish('银色铝金属','#c8ccd0'),finish('金色铝金属','#c9ad83'),finish('玫瑰金铝金属','#d5a99b'),finish('银色不锈钢','#c8ccd0','steel'),finish('黑色陶瓷','#292c30','ceramic')];
  if(id.includes('s1'))return [finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83')];
  if(id.includes('se'))return year>=2025?[finish('午夜色铝金属','#24272d'),finish('星光色铝金属','#d6cbbb'),finish('银色铝金属','#c8ccd0')]:[finish('银色铝金属','#c8ccd0'),finish('深空灰色铝金属','#53565a'),finish('金色铝金属','#c9ad83')];
  return [finish('银色不锈钢','#c8ccd0','steel'),finish('深空黑色不锈钢','#25272b','steel'),finish('银色铝金属','#c8ccd0'),finish('金色铝金属','#c9ad83')];
 };
 const weightFor=(id,h,ultra,material)=>{
  const big=(id.includes('s10')||id.includes('s11')||id.includes('s12'))?h>=45:h>=42,steel=material==='steel',titanium=material==='titanium',ceramic=material==='ceramic';
  if(ultra)return id.includes('ultra4')?63:id.includes('ultra3')?61.6:id.includes('ultra2')?61.4:61.3;
  if(id.startsWith('watch-1-'))return steel?(big?50:40):(big?30:25);
  if(id.includes('-se1-'))return big?36.7:30.1;
  if(id.includes('-se2-')||id.includes('-se3-'))return big?32.9:26.4;
  if(id.includes('s12'))return big?39.5:32.2;
  if(id.includes('s11'))return titanium?(big?42.1:34.6):(big?37.8:30.3);
  if(id.includes('s10'))return titanium?(big?41.7:34.4):(big?36.4:30);
  if(id.includes('s9'))return steel?(big?51.5:42.3):(big?38.7:31.9);
  if(id.includes('s8'))return steel?(big?51.5:42.3):(big?38.8:32);
  if(id.includes('s7'))return titanium?(big?45.1:37):(steel?(big?51.5:42.3):(big?38.8:32));
  if(id.includes('s6'))return titanium?(big?41.3:34.6):(steel?(big?47.8:39.7):(big?36.5:30.5));
  if(id.includes('s5'))return ceramic?(big?46.7:40.1):(titanium?(big?41.7:35.1):(steel?(big?47.8:40.6):(big?36.5:30.8)));
  if(id.includes('s4'))return steel?(big?47.9:39.8):(big?36.7:30.1);
  if(id.includes('s3'))return steel?(big?52.8:42.4):(ceramic?(big?45.6:40):(big?32.3:26.7));
  if(id.includes('s2'))return steel?(big?52.4:41.9):(ceramic?(big?45.6:40):(big?34.2:28.2));
  if(id.includes('s1'))return big?30:25;
  return big?38:32;
 };
 const sensorsFor=(id,year,ultra)=>{
  const a=['光学心率传感器','加速度计','陀螺仪','环境光传感器'];
  if(id.includes('watch-s2-')||year>=2017)a.push('GPS / GLONASS');
  if(year>=2017)a.push('气压高度计');
  if(year>=2018&&!id.includes('-se'))a.push('电气心率传感器（ECG）');
  if(year>=2019)a.push('指南针');
  if(year>=2020&&!id.includes('-se'))a.push('血氧传感器');
  if(year>=2022)a.push('高 g 值加速感应器（车祸检测）');
  if(year>=2022&&!id.includes('-se'))a.push('温度传感器');
  if(ultra)a.push('深度计','水温传感器','双频 GPS');
  if(id.includes('s12'))a.push('第二代电气心率传感器','全天候光学心率传感器','血氧传感器','温度传感器','深度计','水温传感器');
  return [...new Set(a)];
 };
 const bandsFor=(id,year,ultra)=>{
  if(ultra)return [{id:'ocean',name:'Ocean Band'},{id:'alpine',name:'Alpine Loop'},{id:'trail',name:'Trail Loop'}];
  if(year>=2021)return [{id:'sport',name:'Sport Band'},{id:'sport-loop',name:'Sport Loop'},{id:'solo',name:'Solo Loop'},{id:'braided',name:'Braided Solo Loop'},{id:'milanese',name:'Milanese Loop'},{id:'link',name:'Link Bracelet'}];
  if(year>=2018)return [{id:'sport',name:'Sport Band'},{id:'sport-loop',name:'Sport Loop'},{id:'milanese',name:'Milanese Loop'},{id:'leather',name:'Leather'},{id:'link',name:'Link Bracelet'}];
  if(year>=2016)return [{id:'sport',name:'Sport Band'},{id:'woven',name:'Woven Nylon'},{id:'milanese',name:'Milanese Loop'},{id:'leather',name:'Leather'},{id:'link',name:'Link Bracelet'}];
  return [{id:'sport',name:'Sport Band'},{id:'milanese',name:'Milanese Loop'},{id:'link',name:'Link Bracelet'},{id:'leather',name:'Leather'},{id:'classic',name:'Classic Buckle'}];
 };
 const weightFor=(id,h,ultra,color)=>{
  const large=/(?:42|44|45|46)$/.test(id);
  if(id.includes('ultra4'))return 63;
  if(id.includes('ultra3'))return 61.6;
  if(id.includes('ultra2'))return 61.4;
  if(id.includes('ultra'))return 61.3;
  let base=large?38:32;
  if(id.startsWith('watch-1-')||id.startsWith('watch-s1-'))base=large?30:25;
  else if(id.includes('watch-s2-'))base=large?34.2:28.2;
  else if(id.includes('watch-s3-'))base=large?32.3:26.7;
  else if(id.includes('watch-s4-'))base=large?36.7:30.1;
  else if(id.includes('watch-s5-'))base=large?36.5:30.8;
  else if(id.includes('watch-se1-'))base=large?36.2:30.49;
  else if(id.includes('watch-s6-'))base=large?36.5:30.5;
  else if(id.includes('watch-s7-')||id.includes('watch-s8-'))base=large?38.8:32;
  else if(id.includes('watch-se2-'))base=large?32.9:26.4;
  else if(id.includes('watch-s9-'))base=large?38.7:31.9;
  else if(id.includes('watch-s10-'))base=large?36.4:30;
  else if(id.includes('watch-s11-'))base=large?37.8:30.3;
  else if(id.includes('watch-se3-'))base=large?32.9:26.3;
  else if(id.includes('watch-s12-'))base=large?39.5:32.2;
  const mat=color?.material||'aluminum';
  let extra=0;
  if(mat==='steel'){
    if(id.startsWith('watch-1-'))extra=large?20:15;
    else if(id.includes('watch-s2-'))extra=large?18.2:13.7;
    else if(id.includes('watch-s3-'))extra=large?20.5:15.7;
    else if(id.includes('watch-s4-'))extra=large?11.2:9.7;
    else if(id.includes('watch-s5-'))extra=large?11.3:9.8;
    else if(id.includes('watch-s6-'))extra=large?10.6:9.2;
    else if(/watch-s[789]-/.test(id))extra=large?12.7:10.3;
  } else if(mat==='titanium'){
    if(id.includes('watch-s6-'))extra=large?4.8:4.1;
    else if(id.includes('watch-s5-'))extra=large?5.2:4.3;
    else if(id.includes('watch-s10-'))extra=large?5.3:4.4;
    else if(id.includes('watch-s11-'))extra=large?5.3:4.3;
    else if(/watch-s[789]-/.test(id))extra=large?6.2:5;
    else extra=large?5.5:4.5;
  } else if(mat==='ceramic'){
    if(id.includes('watch-s2-'))extra=11.4;
    else if(id.includes('watch-s3-'))extra=large?14.1:13.4;
    else if(id.includes('watch-s5-'))extra=large?10.2:8.9;
  }
  return Math.round((base+extra)*10)/10;
 };
 const watches=rows.map((r,i)=>{
  const [id,name,year,h,w,th,model,chip,os,materials,aod,tech,nits]=r;
  const ultra=id.includes('ultra'),series=parseInt((id.match(/(?:s|se)(\d+)/)||[])[1]||'0');
  const colors=paletteFor(id,year,ultra),color=colors[0],watchBands=bandsFor(id,year,ultra),watchSensors=sensorsFor(id,year,ultra);
  const screenInch=ultra?2.0:(h>=44?1.9:1.7);
  const sizeKey=id.includes('ultra')?((id.includes('ultra3')||id.includes('ultra4'))?'ultra-new':'ultra-old'):(id.includes('s10')||id.includes('s11')||id.includes('s12')?('new-'+h):String(Math.round(h)));
  const resolutions={'38':[272,340],'42':[312,390],'40':[324,394],'44':[368,448],'41':[352,430],'45':[396,484],'ultra-old':[410,502],'ultra-new':[422,514],'new-42':[374,446],'new-46':[416,496]};
  const screenPts=resolutions[sizeKey]||[320,390];
  const displayArea=id.includes('s12')?(h===42?970:1196):(sizeKey==='ultra-new'?1245:(sizeKey==='ultra-old'?1185:({'38':563,'42':740,'40':759,'44':977,'41':904,'45':1143,'new-42':989,'new-46':1220}[sizeKey]||800)));
  const watchOSMajor=Number((os.match(/(\d+)/)||[])[1]||1);
  const bandType=ultra?'Ocean / Alpine / Trail':(year<2020?'Sport / Woven Nylon / Leather':'Sport Band / Solo Loop / Braided Solo Loop');
  return {
   id,family:'apple-watch',watch:true,name,year,date:year+'-09-01',tagline:'Apple Watch · '+os+' · '+materials,
   dims:[h,w,th],weight:weightFor(id,h,ultra,color),watchWeightByFinish:colors.map(finish=>weightFor(id,h,ultra,finish)),
   display:{inch:screenInch,pts:screenPts,res:screenPts[0]+' × '+screenPts[1],area:displayArea,ppi:326,tech,r:Math.min(w*.16,5),y:0},
   corner:Math.min(w*.24,9),exp:3,profile:'round',round:{f:1.0,b:1.1,n:2.4,glassBack:false},
   front:{home:null,ear:null,cam:null},rear:{lenses:[]},
   buttons:{power:'side',powerY:ultra?12:9,powerLen:ultra?12:10,mute:null,vol:null},
   port:'none',jack:'none',back:{style:'watch',logoY:.35,text:false},
   frameMat:color.material,backMat:color.material==='ceramic'?'ceramic':'glass',bezel:true,os,osv:year,
   colors,watchBands,watchBandStyle:watchBands[0]?.id||'sport',chip:'Apple '+chip+' SiP',ram:'封装式系统内存',storage:year>=2024?'64 GB':'8 / 16 / 32 GB',
   camera:'无',frontCamera:'无',material:materials,connector:'磁吸式 Apple Watch 充电器（无线感应充电）',
   network:'GPS / GPS + Cellular（依配置）',price:'停产或依在售配置',watchModel:model,watchChip:chip,watchOS:os,
   watchAOD:aod,watchNits:nits,watchUltra:ultra,watchBand:bandType,watchOSMajor,watchResolution:screenPts,watchDisplayArea:displayArea,watchConnectivityOptions:ultra?['GPS + Cellular']:((year>=2017&&!id.startsWith('watch-s1-'))?['GPS','GPS + Cellular']:(id.includes('watch-s2')?['GPS']:['Bluetooth / Wi-Fi'])),watchConnectivity:ultra?'cellular':'gps',watchCellular:!!ultra,watchCellularOptions:id.includes('s12')?(h===42?'A3582 GPS + Cellular':'A3587 GPS + Cellular'):(ultra?'GPS + Cellular':'依型号配置'),watchModelCellular:id.includes('s12')?(h===42?'A3582':'A3587'):(ultra?'GPS + Cellular':'依地区型号'),watchForceTouch:watchOSMajor<8,watchCaseHeight:h,watchCaseWidth:w,watchVerified:true,watchBatteryHours:id.includes('ultra4')?50:(id.includes('ultra3')?42:(id.includes('s11')||id.includes('s12')?24:(ultra?36:18))),watchLowPowerHours:id.includes('ultra4')?84:(id.includes('ultra3')?72:(id.includes('s11')||id.includes('s12')?38:(ultra?60:36))),watchSensors,watchWaterResistance:ultra?100:((year>=2016&&!id.startsWith('watch-s1-'))?50:'防泼溅（不具备游泳防水等级）'),watchHasGPS:year>=2016&&!id.startsWith('watch-s1-'),watchFastCharge:year>=2021||id.includes('se3'),watchCharge0to80Minutes:id.includes('s12')||id.includes('s10')||id.includes('s11')?30:(id.includes('ultra3')||id.includes('ultra4')?45:(ultra?60:(year>=2021||id.includes('se3')?45:null))),watchModelChina:id.includes('s12')?(h===42?'A3583':'A3585'):(id.includes('ultra4')?'A3580':(id.includes('ultra3')?'A3282':null)),watchModelCellularChina:id.includes('s12')?(h===42?'A3586':'A3588'):(ultra?'A3580':null),
   watchBandColor:ultra?'#30343a':'#25282d',watchCrown:ultra?'带橙色圈的 Digital Crown':'Digital Crown',
   intro:[name+' 为 Apple Watch '+(ultra?'Ultra 户外系列':'主线 / SE 系列')+'。尺寸、显示分辨率和功能按公开技术规格录入；三维外观仍为程序化重建，并非苹果原厂 CAD。','型号标识：'+model+'；芯片：'+chip+'；系统：'+os+'。','表壳材料：'+materials+'；显示技术：'+tech+'；峰值亮度资料值：'+nits+' nits。'],
   highlights:[ultra?'带橙色圈的 Digital Crown':'Digital Crown','watchOS '+os.split(' ').pop(),'心率与运动传感器（依代际）',aod?'全天候显示':'抬腕 / 轻点唤醒',ultra?'Action Button / 户外强化结构':'Digital Crown + 侧边按钮']
  };
 });
 window.PHONES.push(...watches);
 window.APPLE_WATCHES=watches;
})();