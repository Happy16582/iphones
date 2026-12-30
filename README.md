# 📱 Apple 设备博物馆

一个纯前端的 **Apple 设备 3D 交互博物馆**：从 2007 年的初代 iPhone 到 2026 年的最新机型，共 **136 件展品（27 台 iPhone + 7 台 iPod touch + 20 台非 Touch iPod + 46 台 iPad + 36 台 Apple Watch）**，全部在浏览器里**实时程序化建模**，按公开规格近似设备比例。你可以旋转每一台设备、按下它的电源键、滑动解锁，甚至用屏幕里的计算器算数、用相机拍照。

无需安装、无需构建、无需任何后端 —— 克隆下来直接用浏览器打开即可。

## ✨ 功能亮点

- **3D 实时建模**：机身轮廓、边框、镜头、按键和接口由程序化几何生成，尺寸参数参考公开规格；内部结构为按年代与机型参数生成的仿真布局，并非原厂 CAD。
- **可交互的模拟系统**：开机动画、锁屏、主屏幕、App 全都有 —— 计算器能计算、相机能拍照、电话能拨号、音乐能暂停。
- **还原各代解锁方式**：iOS 1–6 拖动滑块、iOS 7–9 向右滑、iPhone 7/8 按主屏幕按钮（Touch ID）、全面屏机型底部上滑（Face ID）。
- **实体按键全部可用**：电源键、主屏幕按钮、音量键、静音拨片（真的会拨动）、操作按钮、相机控制。
- **全家福 · 尺寸对比模式**：136 台设备一字排开，滚轮/拖动浏览，直观对比历代尺寸变化。
- **多视角观察**：正面 / 背面 / 侧面 / 斜视 / 底部，空闲时自动旋转。
- **折叠屏 iPhone Duo**：支持展开/合上，界面在 5.4 英寸外屏与 7.6 英寸内屏之间自动切换。
- **维修与物理实验室**：按机型分别保存电量（浏览器本地存储）；展示 30 针、Lightning、USB‑C 充电接口，支持有线 / Qi 无线充电、耗电与手动调整电量。
- **逐件拆机与回装**：卸底部螺丝、抬屏、断屏幕排线、拆屏蔽板、断电池连接器、取电池、拆主板/摄像头和底部模组；关键部件可在 3D 视图中逐件点击取下，并可逐步反向装回。
- **摔落实验**：选择高度，使用 Cannon-es 刚体物理模拟重力与碰撞；落地后可捡起、复位并修复实验性外观损伤。
- **翔实的展品资料**：每台机型附有发布故事、核心亮点、芯片/内存/存储/相机/售价等规格。

## 🖥️ 快速开始

本项目是纯静态网站，无需构建：

```bash
git clone -b feature/realistic-repair-lab https://github.com/Happy16582/iphones.git
cd iphones
```

必须通过 HTTP / HTTPS 访问（不要直接双击 `index.html`，因为实验室使用 ES modules，`file://` 会触发浏览器跨域限制）。启动本地服务器：

```bash
# Python
python -m http.server 8080

# Node.js
npx serve .
```

访问 `http://localhost:8080` 即可入馆。

> ⚠️ Three.js 与 Cannon-es 通过 CDN 加载，首次打开需要联网。

## 🎮 操作说明

| 操作 | 方式 |
| --- | --- |
| 旋转 / 缩放 | 鼠标拖动旋转，滚轮缩放 |
| 切换视角 | 右上角按钮：正面 / 背面 / 侧面 / 斜视 / 底部 |
| 开机 | 点击 3D 机身上的电源键（老机型在顶部，iPhone 6 起在右侧），或点下方「电源键」 |
| 锁屏 / 关机 | 再次单击电源键锁屏；**长按**弹出「滑动来关机」 |
| 解锁 | 与真机一致：拖滑块（iOS 1–6）/ 右滑（iOS 7–9）/ 按 Home 键（Touch ID）/ 底部上滑（Face ID） |
| 操作屏幕 | 开机后可直接点按、滑动 3D 屏幕 |
| 切换展品 | 左侧时间轴，或键盘 `←` `→` |
| 展开折叠屏 | 「展开」按钮或键盘 `F` |

**键盘快捷键**：`←` `→` 切换展品 · `P` 电源键 · `H` 主屏幕 · `F` 开合折叠屏

```
iphones/
├── index.html
├── css/style.css
├── js/data.js       # 27 台 iPhone + 7 台 iPod touch
├── js/ipad-data.js  # 46 台 iPad（四大产品线与屏幕尺寸变体）
├── js/ipod-data.js  # 20 台非 Touch iPod（Classic / mini / nano / shuffle）
├── js/apple-watch-data.js # 36 台 Apple Watch（Series / SE / Ultra 与尺寸）
├── js/software.js   # 各年代软件与游戏资料
├── js/model.js      # 机身、屏幕与按键建模
├── js/os.js         # iOS / iPod 固件 / watchOS 界面与交互模拟
├── js/app.js        # 场景、展品选择和输入
├── js/lab.js        # 电量、充电、快速维修、摔落物理
├── js/teardown.js   # 分步拆机、部件点选与回装
├── scripts/validate.mjs
└── .github/workflows/validate.yml
```

## 🗂️ 项目结构

```text
iphones/
├── index.html
├── css/style.css
├── js/data.js       # 27 台 iPhone + 7 台 iPod touch
├── js/ipad-data.js  # 46 台 iPad（标准 / mini / Air / Pro）
├── js/ipod-data.js  # 20 台非 Touch iPod
├── js/apple-watch-data.js # 36 台 Apple Watch
├── js/software.js   # 软件与游戏资料
├── js/model.js      # 机身、屏幕与按键建模
├── js/os.js         # iOS 界面与交互模拟
├── js/app.js        # 场景、展品选择和输入
├── js/lab.js        # 电量、充电、快速维修、摔落物理
├── js/teardown.js   # 分步拆机、部件点选与回装
├── scripts/validate.mjs
└── .github/workflows/validate.yml
```

## 🔧 实验室使用说明

1. 选中一台 iPhone，打开中央场景左下角的「真实维修实验室」。
2. 在「电源 / 充电」中连接有线或无线充电、模拟耗电或调整电量；电量按机型独立保存。
3. 在「拆机 / 维修」中，可用快速维修按钮做单项检查，也可使用逐步拆机。拆机步骤中需要在 3D 视图内点击螺丝、排线、电池、主板、摄像头和底部模组；「上一步」会撤销当前步骤的拆卸。
4. 在「摔落实验」中选择高度后释放手机，落地后点击「捡起手机」，再点击「维修外观」。

**建模准确性说明：** 机身外观尺寸沿用展品数据；拆机实验室的内部电池、主板、摄像头与连接器按机型尺寸、年代、接口类型和摄像头数量生成示意布局，并非每一台设备的原厂 CAD、真实拆机测绘或零件级维修手册。摔落碰撞为浏览器中的刚体近似模拟，裂纹为实验性视觉效果，不代表真实材料破坏预测。

## 🖥️ iPad 全系列展品

本馆收录标准 iPad 第一代至第十一代（A16）、iPad mini 第一代至第八代（A20 Pro，2026）、iPad Air 第一代至第八代（含 11 / 13 英寸尺寸），以及 iPad Pro 各代 9.7、10.5、11、12.9、13 英寸机型。Wi‑Fi 与 Cellular 版本作为同一外观机型的网络配置，不重复建模；不同尺寸分别作为独立展品。各代屏幕分辨率、机身比例、接口、芯片与按键按公开规格记录。iPad 默认以横屏比例展示，老款保留 Home 键，全面屏机型按代际显示 Face ID / 顶部 Touch ID 设计。

## ⌚ Apple Watch 全系列展品

收录 Apple Watch 第一代、Series 1–12、SE 第一至第三代、Ultra、Ultra 2、Ultra 3、Ultra 4；常规系列按不同表壳尺寸分别建模，Ultra 按 49mm 建模。Apple Watch 专属仿真包含：按代际区分的表壳材质/颜色、表冠齿纹、侧边按钮、Ultra Action Button、可更换 Sport / Milanese / Link / Woven / Solo / Alpine / Trail / Ocean 等表带结构、背部光学/ECG/血氧/温度传感器、GPS 与 GPS + Cellular 配置、磁吸无线充电。watchOS 按版本区分应用清单与导航：蜂窝/通知/控制中心、Dock、Smart Stack、表盘图库、Siri、Apple Pay、SOS、Ultra Siren；提供活动、心率、ECG、血氧、噪声、睡眠、正念、指南针、深度计、Vitals、睡眠评分和健康准备度等 App 演示界面，并模拟表盘动画、呼吸动画、应用转场与常亮屏幕变暗。硬件尺寸和屏幕分辨率按官方规格记录，三维轮廓与内部件为程序化重建，并非 Apple 原厂 CAD。详细资料与逐代来源见 [Apple Watch 研究资料](docs/apple-watch-reference.md)。

## 🎵 iPod touch 展品

第一代至第七代：A1213、A1288、A1318、A1367、A1421 / A1509、A1574、A2178。各代按公开外观与规格参数建立独立展品；它们没有蜂窝网络，早期型号也没有摄像头。

## 🏛️ iPhone 展品清单

| 年代 | 展品 |
| --- | --- |
| 2007–2009 | iPhone · iPhone 3G · iPhone 3GS |
| 2010–2013 | iPhone 4 · iPhone 4S · iPhone 5 · iPhone 5c · iPhone 5s |
| 2014–2016 | iPhone 6 · iPhone 6s · iPhone SE（一代）· iPhone 7 · iPhone 8 |
| 2017–2019 | iPhone X · iPhone XR · iPhone XS · iPhone 11 · iPhone 11 Pro |
| 2020–2022 | iPhone 12 · iPhone 13 · iPhone 14 Pro · iPhone 15 Pro |
| 2023–2026 | iPhone 16 Pro · iPhone 17 Pro · iPhone Air · iPhone 18 Pro · iPhone Duo（折叠屏） |

## 🛠️ 技术栈

- [Three.js](https://threejs.org/)（WebGL 渲染、OrbitControls 轨道控制、RoomEnvironment 环境光照）
- 原生 JavaScript / Canvas 2D（屏幕系统逐帧绘制为纹理）
- 纯静态、零后端、无需构建；Three.js 与 Cannon-es 通过 CDN 加载

## 📚 数据来源

所有机型的尺寸、重量、屏幕、芯片等参数均整理自公开资料：Apple 官方技术规格、Wikipedia、GSMArena 等。项目仅用于学习与展示，Apple、iPhone 为 Apple Inc. 的商标。


## 🧪 自动检查

仓库包含 GitHub Actions 静态检查：验证 JavaScript 语法、实验室控件 ID、脚本加载入口，以及 27 台 iPhone、7 台 iPod touch、20 台非 Touch iPod、46 台 iPad 和 36 台 Apple Watch 的目录完整性；Playwright 浏览器测试会遍历设备模型并检查充电、拆机、摔落等主要流程；Apple Watch 另检查 watchOS 代际、App 可用性、表盘图库、表冠/侧键/Action Button、GPS 配置及原生 App 画面渲染。它仍不等同于 Android 实体机兼容性测试，触控、WebGL 性能与 CDN 访问还需在实体设备上确认。


## 非 Touch iPod 系列

新增 20 件非 Touch iPod 展品，覆盖 iPod Classic（含早期全尺寸 iPod）、iPod mini、iPod nano 与 iPod shuffle。它们使用独立的 iPod 固件界面，不使用 iOS；shuffle 按无屏幕产品呈现，Classic / mini 展示 Click Wheel。各代外观和规格为程序化近似建模。
