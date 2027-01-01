(() => {
  const $ = id => document.getElementById(id);
  const criticalKeys = ['boardDead','socDead','powerIcDead','nandDead','basebandDead'];
  let deviceId = null, steps = [], step = 0, finished = false;
  const current = () => window.museum?.current || null;
  const familyOf = d => {
    const f=String(d?.family||'').toLowerCase(), id=String(d?.id||'').toLowerCase();
    if(d?.windowsPC) return 'windows-pc';
    if(f.includes('mac')||id.startsWith('mac-')||id.includes('macbook')||id.includes('imac')) return 'mac';
    if(f.includes('ipad')||id.startsWith('ipad-')) return 'ipad';
    if(f.includes('iphone')||id.startsWith('iphone-')) return 'iphone';
    if(f.includes('watch')||id.includes('watch')) return 'watch';
    return f||'other';
  };
  const add=(title,detail,tool,part)=>({title,detail,tool,part});
  function makeGuide(d){
    const family=familyOf(d), year=Number(d.year)||2020, name=d.name||d.id||'当前设备';
    let intro='', items=[];
    if(family==='iphone'){
      let era;
      if(year<=2010) era='early';
      else if(year<=2013) era='four';
      else if(year<=2016) era='classic';
      else if(year<=2019) era='sealed';
      else if(year<=2024) era='modular';
      else era='latest';
      const open={
        early:'早期机型结构：按该代维修手册确认后壳与内部固定方式；先检查外壳变形，避免从屏幕侧强行撬开。',
        four:'iPhone 4 / 4s 时代：后玻璃与中框结构不同于后续全屏机型。先处理后盖固定件，再按该机型顺序接近内部组件。',
        classic:'iPhone 5–6s 时代：前显示总成从机身边缘开启，注意顶部排线与 Touch ID / Home 键组件，不能拉扯排线。',
        sealed:'iPhone 7–11 时代：显示总成带防水密封胶，开启角度和排线位置必须按具体机型控制；更换后需重新处理密封胶。',
        modular:'iPhone 12–15 时代：多组显示、传感器和电池连接器由金属压片固定；记录每颗螺丝位置，避免混装。',
        latest:'新一代 iPhone：机身可能采用不同的前后进入结构及电池粘接方案；先查对应型号手册，不可套用旧机型开机方向。'
      }[era];
      const modelNotes={
        'iphone':'第一代 iPhone：重点检查铝合金后壳、耳机 / Dock 接口附近结构与早期主板固定点。',
        'iphone-3g':'iPhone 3G：检查塑料后壳、主板连接器与电池固定胶；内部布局不可照搬 3GS。',
        'iphone-3gs':'iPhone 3GS：留意显示总成、数字转换层与内部支架差异，按 3GS 螺丝图复位。',
        'iphone-4':'iPhone 4：后玻璃与中框固定结构独特，拆装时按该代后盖和主板支架顺序操作。',
        'iphone-4s':'iPhone 4s：按 4s 独立内部布局核对天线触点、连接器压片和螺丝位置。',
        'iphone-5':'iPhone 5：顶部显示排线与小型连接器空间紧凑，显示总成抬起角度需受控。',
        'iphone-5c':'iPhone 5c：塑料外壳与内部金属框架分层，检查外壳卡扣和电池胶条。',
        'iphone-5s':'iPhone 5s：Home / Touch ID 组件必须保留原件，避免损坏指纹识别排线。',
        'iphone-6':'iPhone 6：检查显示排线支架、Home 键排线和机身弯曲造成的主板应力。',
        'iphone-6s':'iPhone 6s：显示总成边缘有粘接密封，拆卸时特别保护 Home 键与屏幕排线。',
        'iphone-se':'第一代 iPhone SE：外观接近 5s，但内部零件与排线按 SE 型号核对，不能直接混用。',
        'iphone-7':'iPhone 7：固态 Home 键和防水密封结构需要特别保护，显示排线位置与旧款不同。',
        'iphone-8':'iPhone 8：后玻璃粘接与无线充电线圈增加了维修风险，切勿从后盖盲目深插工具。',
        'iphone-x':'iPhone X：OLED 显示、Face ID 前传感器与双层主板结构需要单独保护。',
        'iphone-xr':'iPhone XR：LCD 显示总成与单摄像头布局不同于 X / XS，按 XR 排线和支架图操作。',
        'iphone-xs':'iPhone XS：OLED 与双电芯布局需要按 XS 的连接器位置和电池胶条方案操作。',
        'iphone-11':'iPhone 11：LCD 与双摄像头组件需分别检查，注意顶部传感器排线。',
        'iphone-11-pro':'iPhone 11 Pro：OLED 三摄模组与内部支架布局不同于 iPhone 11。',
        'iphone-12':'iPhone 12：注意 OLED 显示排线、MagSafe 磁体 / 无线充电线圈和主板屏蔽结构。',
        'iphone-13':'iPhone 13：对照该型号多组显示与传感器连接器位置，避免损伤 Face ID 相关组件。',
        'iphone-14-pro':'iPhone 14 Pro：灵动岛区域的前传感器与高密度摄像头组件需按 Pro 型号图示拆装。',
        'iphone-15-pro':'iPhone 15 Pro：钛金属中框、USB‑C 接口与内部组件布局按 15 Pro 专属维修图核对。',
        'iphone-16-pro':'iPhone 16 Pro：注意相机控制相关结构、USB‑C 组件与新一代电池粘接方案。',
        'iphone-17-pro':'iPhone 17 Pro：使用 17 Pro 专属内部布局与部件编号，不得套用 16 Pro 的螺丝图。',
        'iphone-air':'iPhone Air：超薄机身对排线折弯和框体变形更敏感，按 Air 专属拆卸方向操作。',
        'iphone-18-pro':'iPhone 18 Pro：按该展品对应的机型资料核对部件布局和连接器，不与前代维修步骤混用。',
        'iphone-duo':'iPhone Duo 折叠机：先分别识别外屏、内屏、铰链与两侧电池区域，避免折叠排线受力。'
      };
      const modelNote=modelNotes[d.id]||('当前机型 '+name+'：拆卸前核对该型号专属螺丝图、排线布局与替换件编号。');
      intro=name+' · '+(year<=2010?'早期后壳结构':year<=2013?'iPhone 4 世代':year<=2016?'经典 Home 键世代':year<=2019?'防水密封世代':year<=2024?'多排线模块化世代':'新结构世代');
      items=[
        add('确认机型与故障记录','核对机型名称、年份、型号标识和摔落损伤报告。记录无法开机、发热、画面异常等现象；不要反复强制通电。', '机型识别信息、维修记录','机型专属维修手册'),
        add('断开外部电源并进行静电防护','拔掉充电线与配件，使用防静电工作垫和接地腕带。若电池鼓包、破损、发热或有异味，停止拆解并交给专业人员。','ESD 腕带、防静电垫、护目镜','整机安全隔离'),
        add('按该年代结构打开机身',''+open+' '+modelNote+' 使用对应机型的螺丝刀与开屏工具；不要用金属刀片深插电池附近。','对应规格螺丝刀、吸盘、塑料撬片、加热垫（按手册）','后盖 / 显示总成'),
        add('先断开电池连接器','找到电池连接器及其压片，按手册拆下固定螺丝和压片，再垂直断开电池连接器；后续不得在带电状态下插拔其他排线。','Y 型 / 十字 / 五角螺丝刀、ESD 镊子','电池连接器与压片'),
        add('拆下屏幕与关键排线压片','记录各排线走向与螺丝位置，拆开显示、触控、前置传感器等连接器；带 Face ID / Touch ID 的组件应保留原件并避免损伤。','分格螺丝垫、塑料撬棒、放大镜','显示与传感器排线'),
        add('隔离外围模块并检查主板','依照当前机型布局逐个隔离摄像头、扬声器、充电接口和按键排线。检查主板是否弯折、裂纹、连接器脱落或有烧蚀痕迹。','显微镜、ESD 镊子、万用表（仅由熟练人员使用）','逻辑板与外围模块'),
        add('取出逻辑板并确认损坏范围','拆除该机型逻辑板固定螺丝和支架，沿正确方向取出主板。区分主板断裂、SoC、PMIC、NAND 或基带故障；不能仅凭外观判断芯片损坏。','精密螺丝刀、ESD 镊子、显微镜','逻辑板总成'),
        add('更换故障总成 / 专业芯片级返修','本模拟步骤要求选择与当前型号匹配的逻辑板或故障芯片维修方案。SoC、NAND、基带及 PMIC 涉及高风险微焊接、配对与数据安全；实际操作应交由具备设备和资质的板级维修人员。','匹配型号的替换逻辑板 / 芯片、专业返修台（仅专业维修）','主板 / 故障芯片'),
        add('按原顺序装回并检查连接器','按拆卸逆序安装主板、外围模块、压片和排线；确认没有遗漏螺丝、夹线或错位连接器。电池最后连接。','原位螺丝图、ESD 镊子、新密封胶','整机回装'),
        add('密封、诊断与首次开机','按该机型要求更换防水密封胶并压合显示总成。执行充电、电流、显示、触控、摄像头、麦克风、扬声器和传感器检查；部分部件可能需要系统配置。','对应型号密封胶、压屏工具、诊断工具','维修验收')
      ];
    } else if(family==='ipad'){
      const modern=year>=2018, oled=year>=2024&&(String(d.name).includes('Pro')||String(d.id).includes('pro'));
      intro=name+' · '+(oled?'新一代 OLED / 高密度模块结构':modern?'一体贴合显示总成结构':'早期分离式玻璃与 LCD 结构');
      items=[
        add('确认 iPad 具体型号与屏幕结构','核对尺寸、年份、型号代码、Wi‑Fi / Cellular 版本。确认是早期玻璃与 LCD 分离结构，还是后期贴合显示总成。','型号标识、官方维修手册','机型与显示结构'),
        add('断电与电池安全检查','断开充电器，检查外壳弯曲、电池鼓包和屏幕顶起情况。鼓包或受损电池不得继续加热或撬动。','ESD 防护、护目镜、防火工作台','电源与电池'),
        add('分区加热并释放屏幕胶','iPad 大面积胶粘屏幕与手机不同：按该尺寸使用控温加热和塑料开屏片，逐段切开胶层，避开天线、排线和电池。','控温加热垫、塑料开屏片、吸盘','前玻璃 / 显示总成'),
        add('识别显示连接器并断开电池','拆开屏蔽罩与连接器支架，先隔离电池，再断开显示、触控和传感器连接器。OLED / 高刷面板排线需避免折痕。','精密螺丝刀、ESD 撬棒、螺丝定位垫','电池与显示排线'),
        add('拆卸显示总成与内部屏蔽件','按该代 iPad 的内部布局移除显示总成、屏蔽片和支架。早期机型需分别保护玻璃 digitizer 与 LCD；贴合机型按整体组件处理。','塑料镊子、分离工具、显微镜','显示总成'),
        add('检查主板、电源与存储区域','检查主板固定点、连接器、屏蔽罩和摔落造成的板弯。通过专业诊断区分电源管理、SoC、存储和接口故障。','显微镜、万用表、诊断设备','逻辑板'),
        add('取出并更换故障逻辑板 / 模块','移除天线、扬声器、摄像头和其他阻挡组件，再按该型号方向取出逻辑板。芯片级维修需专业微焊接与板级诊断，不在普通拆机台操作。','ESD 工具、匹配型号逻辑板 / 模块','主板与故障芯片'),
        add('装回并重新铺设周边胶条','清洁框体残胶，按型号铺设新的显示胶条；恢复天线、扬声器、摄像头、支架和屏蔽件，避免夹住排线。','新显示胶、清洁工具、压合夹具','屏幕密封与内部组件'),
        add('压合与功能诊断','均匀压合屏幕，检查触控全区域、显示均匀度、Apple Pencil、摄像头、扬声器、麦克风、USB‑C / Lightning 和充电。','压屏夹具、诊断工具','整机验收')
      ];
    } else if(family==='mac'){
      const laptop=/book|laptop/i.test(name+' '+d.id), appleSilicon=year>=2020;
      const desktop=/studio|mini|pro|imac/i.test(name+' '+d.id)&&!laptop;
      intro=name+' · '+(laptop?(appleSilicon?'Apple silicon 笔记本主板 / 电池结构':'Intel MacBook 内部模块结构'):(desktop?'Mac 桌面机模块化维修流程':'Mac 一体机 / 桌面系统维修流程'));
      items=[
        add('识别 Mac 型号、芯片与机身类别','确认 MacBook / iMac / Mac mini / Mac Studio / Mac Pro，记录年份、芯片平台、机型标识和故障现象。不同机型的开盖方向、内部布局和供电方式不同。','机型信息、官方维修手册','机型 / 主板平台'),
        add('完全关机并隔离电源','拔掉 MagSafe / USB‑C / AC 电源和外设。台式机等待电源放电；笔记本检查电池状态。鼓包电池不得弯折或穿刺。','ESD 腕带、防静电垫、护目镜','电源隔离'),
        add(desktop?'打开对应桌面机外壳':'拆卸 MacBook 底壳',''+(desktop?'按 Mac mini / Studio / Pro / iMac 对应结构拆卸外壳或显示组件，不能套用笔记本底盖步骤。':'按机型拆卸底盖螺丝，注意不同长度螺丝位置；沿底盖卡扣方向抬起，不要撬伤天线或排线。'),'对应规格 Pentalobe / Torx / Phillips 工具','外壳 / 底盖'),
        add('断开电池或内部电源连接','笔记本先断开电池连接器；桌面机按服务手册隔离电源供应和内部电源线。Apple silicon 与 Intel 机型连接器位置不同。','绝缘撬棒、ESD 镊子','电池 / 电源供应'),
        add('移除遮挡组件与屏蔽件','按具体 Mac 布局拆除风扇、散热器、扬声器、SSD / 存储模块、天线和屏蔽罩；每根排线先解锁再拔出。','Torx 套装、塑料撬棒、螺丝分区板','散热 / 存储 / 排线'),
        add('检查逻辑板与供电回路','观察主板固定柱、焊点、连接器和散热器接触面是否因冲击位移。通过专业诊断确认 PMIC、SoC、内存、SSD 或供电板故障。','显微镜、万用表、Apple Diagnostics / 专业诊断','逻辑板与供电'),
        add('拆出并更换故障板件',''+(laptop?'MacBook 逻辑板常与多种芯片和接口高度集成；Apple silicon 机型的统一内存与 SoC 焊接在板上，通常按板件级维修。':'桌面 Mac 按机型拆出电源、逻辑板或模块；Mac Pro / 部分桌面机可维护模块与扩展组件。')+' 芯片级维修仅由专业板级维修人员执行。','匹配型号板件、ESD 工具、专业返修设备','逻辑板 / 电源板'),
        add('按原位装回散热与连接组件','清洁散热接触面，按该机型规范恢复导热材料、散热器、风扇、电源线、天线和屏蔽件；不可混用不同长度螺丝。','指定导热材料、Torx 工具、扭矩规范','散热与内部模块'),
        add('闭合机身并执行诊断','恢复外壳与必要胶条，接入电源，检查启动、充电、存储、显示、键盘 / 触控板、端口、风扇与温度；需要时运行 Apple Diagnostics。','机型专用胶条、诊断工具','整机验收')
      ];
    } else {
      intro=name+' · '+(family==='watch'?'Apple Watch 微型密封与排线结构':'当前设备的模块化硬件维修流程');
      items=[
        add('识别机型和内部结构','确认型号、尺寸、年份和故障组件。微型设备密封、排线和电池布局高度依赖具体型号。','型号标识、维修手册','机型识别'),
        add('断电与静电防护','断开充电器，停止无线充电，检查电池是否鼓包或受损。','ESD 工具、护目镜','电源隔离'),
        add('按型号手册打开外壳','使用对应的加热、吸附和塑料开屏工具；避免刺穿电池或拉断柔性排线。','控温加热工具、塑料撬片','外壳 / 密封'),
        add('先断开电池，再隔离排线','记录连接器位置，按手册拆下屏蔽件并断开电池。','精密螺丝刀、ESD 镊子','电池与排线'),
        add('检查并更换故障模块','按故障报告检查主板、电源管理、存储和连接器；微焊接与芯片级返修由专业人员完成。','显微镜、匹配型号备件','主板 / 故障模块'),
        add('回装、重新密封并测试','逆序回装，使用该机型对应密封材料，检查充电、屏幕、传感器和无线连接。','专用密封件、诊断工具','整机验收')
      ];
    }
    return {family,intro,items,name};
  }
  function isCritical(){
    const damage=window.__lab?.damage;
    return !!(window.__lab?.criticalFailure||damage?.criticalFailure||damage?.items?.some(x=>criticalKeys.includes(x.key)));
  }
  function render(){
    const p=current(); if(!p||!$('hardwareRepairLab'))return;
    const guide=makeGuide(p.d), critical=isCritical();
    $('hardwareRepairDevice').textContent=guide.name+' · '+guide.intro.split('·').slice(-1)[0].trim();
    const modelGuide=$('hardwareRepairModelGuide');if(modelGuide)modelGuide.href='https://www.ifixit.com/Search?query='+encodeURIComponent(guide.name+' repair guide');
    $('hardwareRepairWarning').hidden=!critical;
    $('hardwareRepairStatus').textContent=critical?'检测到主板或关键芯片彻底损坏。设备处于硬件锁定状态，必须完成以下维修流程。':'当前没有检测到主板 / 芯片级锁定故障。你仍可按当前机型学习完整维修流程。';
    if(deviceId!==p.d.id){deviceId=p.d.id;steps=guide.items;step=0;finished=false;}
    else steps=guide.items;
    const item=steps[step];
    $('hardwareRepairStepTitle').textContent=item?item.title:'维修教程已完成';
    $('hardwareRepairStepDetail').textContent=item?item.detail:'已完成当前机型的全部步骤。';
    $('hardwareRepairTool').textContent=item?item.tool:'—';
    $('hardwareRepairCount').textContent=(steps.length?Math.min(step+1,steps.length):0)+' / '+steps.length;
    $('hardwareRepairProgress').style.width=(steps.length?step/steps.length*100:0)+'%';
    $('hardwareRepairPrev').disabled=step===0;
    $('hardwareRepairNext').disabled=step>=steps.length;
    $('hardwareRepairNext').textContent=step===0?'开始维修教程':'我已完成此步骤，下一步';
    $('hardwareRepairFinish').disabled=!finished&&step<steps.length;
    $('hardwareRepairFinish').textContent=critical?'完成维修并尝试开机':'完成教程学习';
    const fatal=(window.__lab?.damage?.items||[]).filter(x=>criticalKeys.includes(x.key)).map(x=>x.name).join('、');
    if(fatal)$('hardwareRepairPrinciple').textContent='当前故障：'+fatal+'。必须完成诊断、断电、主板拆出、匹配板件 / 芯片维修与回装验收。';
  }
  $('hardwareRepairNext')?.addEventListener('click',()=>{
    const p=current();if(!p)return;
    if(step===0&&step<steps.length){step=1;finished=false;}else if(step<steps.length){step++;} 
    if(step>=steps.length){finished=true;$('hardwareRepairFinish').disabled=false;}
    render();
  });
  $('hardwareRepairPrev')?.addEventListener('click',()=>{step=Math.max(0,step-1);finished=false;render();});
  $('hardwareRepairFinish')?.addEventListener('click',()=>{
    if(step<steps.length){$('hardwareRepairStatus').textContent='尚有维修步骤未完成，请按顺序逐项确认。';return;}
    const p=current();if(!p)return;
    if(isCritical()){
      if(!window.__lab?.repairCritical?.()){ $('hardwareRepairStatus').textContent='维修状态未能更新，请检查设备后重试。';return; }
      p.os.go('on');
      finished=false;step=0;
      $('hardwareRepairStatus').textContent='硬件维修步骤已全部完成：已更换故障板件 / 芯片并完成回装。设备正在尝试启动，请检查启动与功能诊断。';
      window.dispatchEvent(new Event('museum:hardware-repaired'));
    }else{
      $('hardwareRepairStatus').textContent='教程已完成。当前设备没有被锁定的主板 / 芯片故障。';
    }
    render();
  });
  document.addEventListener('click',e=>{
    if(e.target?.closest?.('#bPower')&&isCritical()){
      e.preventDefault();e.stopImmediatePropagation();
      $('hardwareRepairStatus').textContent='无法开机：主板或关键芯片已彻底损坏。请先完成手动维修教程。';
    }
  },true);
  window.addEventListener('museum:hardware-damage',render);
  window.addEventListener('museum:hardware-repaired',render);
  window.__hardwareRepair={refresh:render,isLocked:isCritical,get steps(){return steps.length;},get currentStep(){return step;}};
  setInterval(()=>{if(current()?.d?.id!==deviceId)render();},400);
  render();
})();