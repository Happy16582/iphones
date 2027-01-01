(() => {
  const $ = id => document.getElementById(id);
  const criticalKeys = ['boardDead','socDead','powerIcDead','nandDead','basebandDead'];
  let deviceId = null, steps = [], step = 0, finished = false, diagnosticMode = false, diagnosedKeys = [];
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
  function buildDiagnosticSteps(d, damage){
    const family=familyOf(d), name=d.name||d.id||'当前设备', year=Number(d.year)||2020;
    const isMac=family==='mac', isPad=family==='ipad', isPhone=family==='iphone';
    const opening=isMac
      ? (String(name).match(/MacBook/i)?'按当前 MacBook 型号拆卸底盖；Intel 与 Apple silicon 机型的电池、供电和主板布局不同。':'按当前桌面 Mac 型号的外壳 / 显示组件维修手册打开机身，不要套用 MacBook 底盖流程。')
      : isPad
        ? 'iPad 使用大面积粘接显示组件；按当前尺寸与年份分区控温，避开电池、天线和显示排线。'
        : isPhone
          ? (year<=2013?'按早期 iPhone 后壳与内部支架结构打开，勿套用后期全面屏拆机方向。':year<=2016?'按该代 Home 键 iPhone 的显示总成与顶部排线方向开启，保护 Touch ID 原件。':year<=2019?'按该代防水密封 iPhone 的开屏方向与排线位置拆卸，准备更换密封胶。':'按当前 iPhone 型号的显示 / 后盖进入结构与排线布局拆卸，记录每颗螺丝位置。')
          : '按当前设备的专属维修手册确认外壳、排线和电池位置后再拆卸。';
    const faultMap={
      crack:['屏幕玻璃裂纹','显示玻璃 / 总成','先确认裂纹仅在盖板还是已影响显示面板。拆卸前断电并按当前型号的屏幕结构打开。','匹配型号的显示总成 / 盖板、开屏工具','更换损坏的显示组件；保留并转移可维修的原机传感器组件，按机型要求恢复密封。'],
      touchLight:['触摸层失灵（轻度）','触控层 / 显示总成','检查触控失灵区域，先排除排线松脱、屏幕破裂或液体侵入。','ESD 工具、放大镜、匹配显示总成','重新检查并连接触控相关排线；若触控层本身损坏，按型号更换显示总成。'],
      touchMedium:['触摸层失灵（中度）','触控层 / 显示总成','记录失灵区域并检查显示排线、连接器和屏幕组件是否变形。','ESD 工具、匹配显示总成','更换故障显示组件并检查全屏触控；不要用外力按压裂屏。'],
      touchHeavy:['触摸层失灵（重度）','触控层 / 显示总成','将设备保持断电，检查屏幕破损和排线连接器是否受冲击损伤。','匹配显示总成、精密工具','更换损坏显示总成，之后进行全屏触控网格测试。'],
      touchFailLight:['触摸层失效（轻度）','触控控制 / 显示排线','检查连接器是否松动、排线是否折痕或撕裂。','ESD 撬棒、显微镜','修复连接器接触或更换对应显示组件；完成触控测试。'],
      touchFailMedium:['触摸层失效（中度）','触控控制 / 显示组件','断电后检查触控排线与显示组件，避免带电插拔。','ESD 工具、匹配显示组件','更换损坏组件；若故障位于主板线路，转交板级维修。'],
      touchFailHeavy:['触摸层失效（重度）','触控电路 / 显示组件','确认显示组件和主板触控线路的故障边界。','显微镜、匹配组件、专业诊断工具','按诊断结果更换显示总成或交由专业人员维修主板触控线路。'],
      liquidLow:['屏幕低等漏液','显示面板','停止挤压屏幕，断电并检查漏液是否继续扩散。','匹配显示总成、ESD 工具','液晶 / OLED 面板漏液不能通过擦拭修复，需更换对应显示组件。'],
      liquidMid:['屏幕中等漏液','显示面板','断电，避免继续点亮造成进一步损坏，记录漏液范围。','匹配显示总成、ESD 工具','更换显示面板 / 总成，并检查框体是否挤压新屏幕。'],
      liquidHigh:['屏幕高等漏液','显示面板','停止使用并断电，检查屏幕与机身是否变形。','匹配显示总成、专业维修工具','更换显示总成；如同时存在液体进入主板，需另行进行板级检测。'],
      back:['后盖脱落','后盖 / 机身密封','检查后盖玻璃、边框和无线充电线圈是否变形或断裂。','匹配后盖、型号专用胶、压合夹具','清除旧胶并检查线圈 / 天线，再按该型号规范安装新后盖和密封胶。'],
      camera:['摄像头模组彻底损坏','摄像头模组','检查镜头玻璃、模组支架和摄像头排线，区分外玻璃破裂与模组故障。','匹配摄像头模组、ESD 镊子','更换损坏模组并测试各摄像头、对焦、防抖和闪光灯。'],
      batteryDead:['电池损坏','电池 / 电池连接器','停止反复充电；检查电池是否鼓包、刺穿、发热或有异味。异常电池不要继续拆卸。','匹配电池、绝缘工具、护目镜','由具备资质的维修人员按型号安全移除并更换电池，之后检测充电与温度。'],
      board:['主板损坏','逻辑板 / 主板','断电后检查主板固定点、连接器和板弯；外观检查不能确认芯片内部故障。','显微镜、ESD 工具、专业诊断设备','进行板级诊断；可维修连接器由专业人员处理，严重板损坏通常需要匹配逻辑板维修 / 更换。'],
      boardDead:['主板彻底损坏','逻辑板 / 主板','设备禁止通电。检查板弯、断裂、连接器和烧蚀痕迹，确认故障板件型号。','匹配逻辑板、ESD 防护、显微镜','严重主板故障应由专业板级维修人员诊断；更换匹配逻辑板后再进行整机回装与诊断。'],
      socDead:['SoC 主处理器芯片彻底损坏','SoC / 逻辑板','设备禁止通电。SoC 为高密度板级焊接组件，不能通过软件刷机或普通拆装修复。','专业板级诊断与返修设备','由专业维修人员评估芯片级返修或更换匹配逻辑板；完成配套诊断后再回装。'],
      powerIcDead:['PMIC 电源管理芯片彻底损坏','电源管理电路','设备禁止通电。先确认供电短路与电源管理故障，不能盲目接入电源测试。','专业电源诊断设备、显微镜','由专业板级维修人员处理电源管理电路或更换匹配逻辑板。'],
      nandDead:['NAND 存储芯片损坏','存储芯片 / 逻辑板','设备禁止反复启动。评估存储芯片、数据完整性与主板故障；避免把刷机当作硬件维修。','专业存储诊断设备、匹配逻辑板','由专业人员评估数据恢复与板级维修；更换存储 / 主板后执行系统恢复和功能测试。'],
      basebandDead:['基带芯片及相关电路损坏','基带 / 射频电路','设备禁止反复通电。检查主板冲击裂纹、射频屏蔽罩和天线连接器。','显微镜、射频诊断设备','由专业板级维修人员诊断基带与射频线路，修复后验证蜂窝网络、SIM 与紧急呼叫功能。'],
      batteryBurnt:['电池烧毁并灼伤屏幕','电池 / 显示总成','立即停止使用和充电；若真实设备发热、冒烟或有异味，远离设备并联系专业维修 / 应急服务。','防火工作台、护目镜、专业电池处理工具','由专业人员安全处理电池，再评估并更换受热损坏的显示与内部组件。'],
      frameDent:['中框凹陷与边角变形','中框 / 机身结构','检查机身是否扭曲、屏幕是否受压、电池是否被挤压。','匹配中框 / 外壳、测量工具','结构变形影响屏幕或电池安全时更换匹配机壳，不建议强行掰直后继续使用。'],
      frameWarp:['机身结构弯曲','中框 / 机身结构','检查弯曲是否压迫电池、屏幕或主板；存在电池变形时立即停止操作。','机身检具、匹配外壳','更换结构件并检查内部部件是否有二次损伤。'],
      frameScratch:['机身边框刮伤','中框外观','确认刮伤未造成边框裂口、锐边或结构变形。','匹配外壳（如需更换）','仅外观刮伤无需拆机；如有结构裂口，按型号更换外壳组件。'],
      rearGlass:['后盖玻璃碎裂','后盖玻璃 / 无线充电组件','断电并检查碎玻璃、无线充电线圈和内部是否进尘。','匹配后盖组件、专用胶、压合工具','更换后盖组件并检查无线充电、NFC 和天线功能。'],
      cameraGlass:['摄像头保护玻璃碎裂','摄像头镜片盖板','防止玻璃碎屑进入摄像头模组，检查镜头本体是否划伤。','匹配镜片盖板、清洁工具','更换镜片盖板并检查镜头清晰度、对焦和防尘密封。'],
      buttonDamage:['实体按键卡死或脱落','按键 / 按键排线','检查按键帽、支架和排线连接器是否脱位或撕裂。','匹配按键组件、ESD 工具','重新安装或更换按键组件，测试按键回弹与系统响应。'],
      speakerDamage:['扬声器 / 麦克风网罩损坏','扬声器 / 麦克风组件','检查网罩、声学密封和排线，避免用尖锐工具捅入声腔。','匹配扬声器 / 麦克风组件','更换损坏声学模块，测试通话、录音、扬声器和降噪功能。'],
      portDamage:['充电接口变形','充电端口 / 接口排线','停止插拔变形接口，检查接口焊点、排线与主板连接器。','匹配端口排线、ESD 工具','更换接口模块并测试有线充电、数据连接和配件识别。'],
      hinge:['折叠铰链断裂','折叠铰链 / 柔性排线','停止反复折叠，检查铰链阻力、内屏和穿轴排线。','匹配铰链组件、专用夹具','折叠铰链和内屏排线需按对应型号成套检查 / 更换，由专业维修人员执行。'],
      innerScreen:['折叠内屏损坏','折叠内屏 / 铰链','保持设备展开或安全状态，避免继续折叠挤压损坏区域。','匹配折叠内屏组件、专用夹具','按具体折叠机型更换内屏组件并校验铰链与排线。'],
      innerDead:['折叠内屏彻底损坏','折叠内屏组件','停止折叠与触摸，检查铰链是否同时变形。','匹配内屏组件、专业维修夹具','由专业人员更换折叠内屏并执行开合与显示检测。'],
      outerScreen:['折叠外屏重度损坏','折叠外屏组件','检查外屏裂纹是否影响铰链闭合或边框。','匹配外屏组件、专用工具','更换外屏并检查内外屏切换与触控。']
    };
    const result=[];
    if(!damage?.items?.length)return {family,name,items:[],steps:[]};
    const safety=add('维修前安全检查','确认当前设备型号、年份与损坏报告。断开充电器并做好静电防护；如电池鼓包、穿刺、发热、冒烟或有异味，立即停止自行拆解并交由专业人员。','机型维修手册、ESD 腕带、护目镜','安全与机型确认');
    result.push(safety);
    result.push(add('按当前机型打开设备',opening,'对应型号螺丝刀、塑料撬片 / 控温工具','外壳与显示总成'));
    damage.items.forEach((fault,index)=>{
      const data=faultMap[fault.key]||[fault.name||fault.key,'对应故障部件','检查该部件、连接器与周边结构，确认损坏范围；不要在未断电时插拔内部连接器。','对应型号备件、ESD 工具','按诊断结果更换或修复损坏部件。'];
      result.push(add('故障 '+(index+1)+'：'+(fault.name||data[0])+' · '+(fault.level||'已检测'),data[2],data[3],data[1]));
      result.push(add('处理 '+data[1],data[4],data[3],data[1]));
    });
    result.push(add('按当前机型回装与验收','按拆卸逆序恢复屏蔽件、支架、排线和外壳；电池最后连接。按机型要求更换密封胶，检查充电、显示、触控、摄像头、声音、按键和网络。','匹配密封件、分格螺丝垫、诊断工具','整机回装与功能验收'));
    return {family,name,items:damage.items,steps:result};
  }
  function render(){
    const p=current(); if(!p||!$('hardwareRepairLab'))return;
    const guide=makeGuide(p.d), critical=isCritical();
    $('hardwareRepairDevice').textContent=guide.name+' · '+guide.intro.split('·').slice(-1)[0].trim();
    const modelGuide=$('hardwareRepairModelGuide');if(modelGuide)modelGuide.href='https://www.ifixit.com/Search?query='+encodeURIComponent(guide.name+' repair guide');
    $('hardwareRepairWarning').hidden=!critical;
    $('hardwareRepairStatus').textContent=critical?'检测到主板或关键芯片彻底损坏。设备处于硬件锁定状态，必须完成以下维修流程。':'当前设备可进行逐步维修检查。点击“教程说明书”以先识别具体故障。';
    if(deviceId!==p.d.id){deviceId=p.d.id;steps=guide.items;step=0;finished=false;diagnosticMode=false;diagnosedKeys=[];}
    else if(!diagnosticMode)steps=guide.items;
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
  $('hardwareRepairDiagnose')?.addEventListener('click',()=>{
    const p=current();if(!p)return;
    const damage=window.__lab?.damage||null;
    const report=buildDiagnosticSteps(p.d,damage);
    diagnosticMode=true;diagnosedKeys=report.items.map(x=>x.key);steps=report.steps;step=0;finished=false;
    const reportEl=$('hardwareDiagnosisReport');
    if(!report.items.length){
      reportEl.innerHTML='<strong>检测结果：未发现已记录的摔落损坏</strong><br>当前设备没有已记录的损坏部件。你可以继续进行常规检查；如果现实设备仍无法开机，请不要把模拟检测结果当作真实硬件诊断。';
    }else{
      const overall=report.items.some(x=>x.level==='彻底损坏')?'彻底损坏':report.items.some(x=>x.level==='重度')?'重度':report.items.some(x=>x.level==='中度')?'中度':'轻度';
      reportEl.innerHTML='<strong>检测对象：'+report.name+' · 故障等级：'+overall+' · 共 '+report.items.length+' 项</strong><ul>'+report.items.map(x=>'<li><b>'+String(x.name||x.key).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</b> — '+String(x.level||'已检测')+'</li>').join('')+'</ul><p>已根据这些故障和当前机型生成 '+report.steps.length+' 个维修步骤。请从第一步开始，逐项完成后点击“我已完成此步骤，下一步”。</p>';
    }
    render();
    $('hardwareRepairStepTitle').textContent=steps[0]?.title||'没有需要维修的故障';
    $('hardwareRepairStepDetail').textContent=steps[0]?.detail||'没有发现需要处理的已记录损坏。';
    $('hardwareRepairTool').textContent=steps[0]?.tool||'—';
    $('hardwareRepairCount').textContent=(steps.length?1:0)+' / '+steps.length;
    $('hardwareRepairProgress').style.width='0%';
    $('hardwareRepairNext').disabled=!steps.length;
    $('hardwareRepairNext').textContent='开始按说明书维修';
    $('hardwareRepairFinish').disabled=true;
    $('hardwareRepairStatus').textContent='故障识别完成：已载入与当前设备损坏项目对应的逐步说明书。';
  });
  $('hardwareRepairNext')?.addEventListener('click',()=>{
    const p=current();if(!p)return;
    if(step<steps.length){step++;} 
    if(step>=steps.length){finished=true;$('hardwareRepairFinish').disabled=false;}
    render();
  });
  $('hardwareRepairPrev')?.addEventListener('click',()=>{step=Math.max(0,step-1);finished=false;render();});
  $('hardwareRepairFinish')?.addEventListener('click',()=>{
    if(step<steps.length){$('hardwareRepairStatus').textContent='尚有维修步骤未完成，请按顺序逐项确认。';return;}
    const p=current();if(!p)return;
    if(diagnosticMode&&diagnosedKeys.length){
      if(!window.__lab?.repairDiagnosedItems?.(diagnosedKeys)){ $('hardwareRepairStatus').textContent='维修状态未能更新，请检查设备后重试。';return; }
      finished=false;step=0;diagnosticMode=false;diagnosedKeys=[];
      $('hardwareRepairStatus').textContent='说明书中的故障项目已逐项完成处理，已清除对应模拟故障。设备正在尝试启动；请继续检查功能验收。';
      window.dispatchEvent(new Event('museum:hardware-repaired'));
    }else if(isCritical()){
      if(!window.__lab?.repairCritical?.()){ $('hardwareRepairStatus').textContent='维修状态未能更新，请检查设备后重试。';return; }
      p.os.go('on');finished=false;step=0;
      $('hardwareRepairStatus').textContent='硬件维修步骤已全部完成：设备正在尝试启动，请检查启动与功能诊断。';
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
  window.__hardwareRepair={refresh:render,isLocked:isCritical,get steps(){return steps.length;},get currentStep(){return step;},diagnose:()=> $('hardwareRepairDiagnose')?.click(),get diagnosticMode(){return diagnosticMode;}};
  setInterval(()=>{if(current()?.d?.id!==deviceId)render();},400);
  render();
})();