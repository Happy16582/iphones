# Apple Watch 资料核对记录

本文件只记录 Apple 官方资料能支持的内容。三维模型是基于公开尺寸和外观图重新构建的程序化模型，不是 Apple 原厂 CAD；未公开或未找到官方依据的参数不应被标成精确值。

## 官方机型识别与外观资料

| 机型/世代 | 官方资料 | 可核对内容 |
|---|---|---|
| Apple Watch（第一代） | https://support.apple.com/en-us/112009 | A1553/A1554；38/42mm；表壳尺寸、材料、蓝宝石玻璃、陶瓷背板、传感器、充电线 |
| Series 1 | https://support.apple.com/en-us/111985 | 38/42mm；尺寸、重量、8GB、显示分辨率、复合背板 |
| Series 2 | https://support.apple.com/en-us/112022 | 38/42mm；厚度、材料、GPS、50米防水、显示、背板 |
| Series 4 | https://support.apple.com/en-us/111984 | 40/44mm；分辨率、显示面积、ECG、表背、芯片与材料 |
| Series 5 | https://support.apple.com/zh-cn/118453 | 40/44mm；材料包含铝、不锈钢、钛、陶瓷；显示与传感器 |
| Series 6 | https://support.apple.com/en-us/111918 | 40/44mm；屏幕分辨率、亮度、材料、传感器与芯片 |
| Series 7 | https://support.apple.com/en-us/111909 | 41/45mm；屏幕分辨率、显示面积、1000 nits、表壳与材料 |
| Series 8 | https://support.apple.com/zh-cn/111848 | 41/45mm；传感器、材料、屏幕、显示面积与芯片 |
| Series 9 | https://support.apple.com/en-us/111833 | 41/45mm；颜色、材料、显示、S9、双指互点等功能 |
| Series 10 | https://support.apple.com/en-us/121202 | 42/46mm；尺寸、厚度、分辨率、材料、按钮、传感器 |
| Series 11 | https://support.apple.com/en-us/125093 | 42/46mm；尺寸、重量、分辨率、表壳材料、按钮、传感器 |
| Ultra（第一代） | https://support.apple.com/en-us/111852 | 49mm；钛金属、410×502显示、表冠、侧键、Action Button、传感器 |
| Ultra 3 | https://support.apple.com/en-us/125095 | 49mm；12mm厚、422×514显示、Grade 5钛、Action Button、扬声器和传感器 |
| Ultra 4 | https://support.apple.com/en-ng/148758 | 2026款；49×44×12mm、422×514、S11、A3579/A3580、表冠/侧键/Action Button、传感器和电池规格 |
| Series 12 | https://support.apple.com/zh-cn/108056 与 https://support.apple.com/id-id/148589 | 42mm：42×37×9.7mm、374×446、970mm²、32.2g；46mm：46×40×9.7mm、416×496、1196mm²、39.5g；S11、LTPO3 OLED、2000 nits、24h/低电量38h；GPS A3581/A3584、蜂窝 A3582/A3587（中国大陆另有型号） |

## 操作方式与 watchOS 行为

- Apple Watch 按钮和手势官方指南：https://support.apple.com/en-us/105063
  - Digital Crown：按压回表盘/主屏幕、双击切换器、长按 Siri、旋转滚动/缩放。
  - 侧边按钮：watchOS 10及以后打开控制中心；较早系统版本打开 Dock。
  - Ultra Action Button：执行配置的快捷操作；长按可切换功能并触发警笛。
  - 双指互点和轻翻手腕仅在支持的较新机型上提供。
- Apple Watch 入门指南：https://support.apple.com/guide/watch/get-started-with-applewatch-apd1456230aa/watchos
  - 表盘图库、主屏幕 App、App Store、控制中心。
- watchOS 2 官方更新说明：https://support.apple.com/en-gb/106617
  - 照片表盘、延时摄影表盘、Time Travel、床头钟模式、第三方复杂功能。
- watchOS 3 官方发布说明：https://www.apple.com/newsroom/2016/06/apple-previews-watchos-3/
  - Dock、控制中心、Breathe、活动分享、表盘切换。
- watchOS 4 官方更新说明：https://support.apple.com/en-us/111739
  - Siri表盘、Toy Story动画表盘、万花筒表盘、活动动画与HIIT。
- watchOS 7 官方发布说明：https://www.apple.com/newsroom/2020/06/watchos-7-adds-significant-personalization-health-and-fitness-features-to-apple-watch/
  - 表盘分享、睡眠追踪、洗手检测、舞蹈训练、Memoji。
- watchOS 9 官方发布说明：https://www.apple.com/newsroom/2022/09/watchOS-9-is-available-today/
  - 新表盘、Workout指标、睡眠阶段、指南针重设计、药物App。

## 建模与仿真的数据原则

1. 每个尺寸版本独立保存表壳高度、宽度、厚度和屏幕分辨率；不能将所有表款强行套用同一组尺寸。
2. 不同世代区分表壳材料与颜色；GPS、GPS + Cellular、SE、Ultra不能共用同一组功能假设。
3. 传感器、表背、扬声器/麦克风、表冠、侧边按钮、Ultra Action Button按代际显示。
4. Apple Watch 使用磁吸式无线充电，不设置USB/Lightning有线充电端口。
5. watchOS 的 Dock/控制中心位置、Smart Stack、表盘与App清单按系统时代区分。
6. 没有官方资料支持的尺寸、型号或动画参数标记为近似/待核对，不伪装成精确官方规格。
