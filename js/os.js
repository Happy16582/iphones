/*
 * 屏幕操作系统模拟：开机、锁屏、主屏幕、App、关机等。
 * 绘制坐标单位为 pt（与真实 iOS 逻辑分辨率一致），画布为 2 倍像素。
 */
(function () {
  const S = 2;
  const FONT = '-apple-system, "SF Pro Display", "SF Pro Text", "Helvetica Neue", "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif';
  const F = (w, s) => `${w} ${s}px ${FONT}`;
  // Draw the Apple mark as vector geometry: U+F8FF is a private-use glyph and
  // is missing from many Android system fonts, so never depend on font fallback.
  function drawAppleMark(g, cx, cy, size, color = '#fff') {
    const k = size / 100;
    g.save(); g.translate(cx, cy); g.scale(k, k); g.fillStyle = color;
    g.beginPath();
    g.moveTo(3, 48); g.bezierCurveTo(3, 25, 20, 12, 37, 18);
    g.bezierCurveTo(47, 22, 52, 22, 64, 17); g.bezierCurveTo(83, 10, 98, 26, 96, 45);
    g.bezierCurveTo(94, 60, 82, 72, 77, 86); g.bezierCurveTo(72, 99, 61, 100, 50, 94);
    g.bezierCurveTo(41, 90, 35, 91, 25, 96); g.bezierCurveTo(13, 101, 7, 88, 3, 75);
    g.bezierCurveTo(-1, 65, 0, 55, 3, 48); g.closePath(); g.fill();
    // Bite and leaf are cut/drawn explicitly to keep the mark crisp at any scale.
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(91, 46, 13, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over'; g.beginPath();
    g.moveTo(52, 14); g.bezierCurveTo(53, 1, 67, -7, 80, -5);
    g.bezierCurveTo(79, 8, 68, 17, 52, 18); g.closePath(); g.fill();
    g.restore();
  }
  function drawAndroidMark(g,cx,cy,size,color='#3ddc84'){
    const k=size/100;g.save();g.translate(cx,cy);g.scale(k,k);g.fillStyle=color;
    g.beginPath();g.moveTo(-36,-18);g.arc(0,-18,36,Math.PI,0);g.lineTo(36,18);g.lineTo(-36,18);g.closePath();g.fill();
    g.beginPath();g.moveTo(-34,-17);g.lineTo(-34,27);g.quadraticCurveTo(-34,35,-26,35);g.lineTo(-21,35);g.lineTo(-21,49);g.quadraticCurveTo(-21,57,-13,57);g.quadraticCurveTo(-5,57,-5,49);g.lineTo(-5,35);g.lineTo(5,35);g.lineTo(5,49);g.quadraticCurveTo(5,57,13,57);g.quadraticCurveTo(21,57,21,49);g.lineTo(21,35);g.lineTo(26,35);g.quadraticCurveTo(34,35,34,27);g.lineTo(34,-17);g.closePath();g.fill();
    g.strokeStyle=color;g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(-24,-42);g.lineTo(-38,-60);g.moveTo(24,-42);g.lineTo(38,-60);g.stroke();
    g.fillStyle='#102318';g.beginPath();g.arc(-13,-23,4,0,Math.PI*2);g.arc(13,-23,4,0,Math.PI*2);g.fill();
    g.beginPath();g.moveTo(-43,-12);g.lineTo(-43,22);g.moveTo(43,-12);g.lineTo(43,22);g.stroke();
    g.restore();
  }
  const rr = (g, x, y, w, h, r) => window.rrPath(g, x, y, w, h, r);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const NAMES = {
    messages: '信息', calendar: '日历', photos: '照片', camera: '相机', youtube: 'YouTube', stocks: '股市', maps: '地图', weather: '天气',
    clock: '时钟', calc: '计算器', notes: '备忘录', settings: '设置', phone: '电话', mail: '邮件', safari: 'Safari', music: '音乐', ipod: 'iPod',
    itunes: 'iTunes Store', appstore: 'App Store', reminders: '提醒事项', health: '健康', wallet: '钱包', contacts: '通讯录', facetime: 'FaceTime',
    files: '文件', tv: '视频', gamecenter: 'Game Center', compass: '指南针'
  };
  function appLists(osv, modern) {
    if (osv <= 1) return { grid: ['messages', 'calendar', 'photos', 'camera', 'youtube', 'stocks', 'maps', 'weather', 'clock', 'calc', 'notes', 'settings'], dock: ['phone', 'mail', 'safari', 'ipod'] };
    if (osv <= 3) return { grid: ['messages', 'calendar', 'photos', 'camera', 'youtube', 'stocks', 'maps', 'weather', 'clock', 'calc', 'notes', 'settings', 'itunes', 'appstore', 'compass', 'contacts'], dock: ['phone', 'mail', 'safari', 'ipod'] };
    if (osv <= 6) return { grid: ['messages', 'calendar', 'photos', 'camera', 'youtube', 'stocks', 'maps', 'weather', 'notes', 'clock', 'calc', 'settings', 'itunes', 'appstore', 'gamecenter', 'facetime', 'reminders', 'contacts', 'compass', 'tv'], dock: ['phone', 'mail', 'safari', 'music'] };
    if (!modern) return { grid: ['messages', 'calendar', 'photos', 'camera', 'weather', 'clock', 'maps', 'tv', 'notes', 'reminders', 'stocks', 'gamecenter', 'itunes', 'appstore', 'health', 'wallet', 'settings', 'calc', 'compass', 'contacts', 'facetime', 'files', 'mail', 'youtube'], dock: ['phone', 'mail', 'safari', 'music'] };
    return { grid: ['facetime', 'calendar', 'photos', 'camera', 'mail', 'clock', 'maps', 'weather', 'reminders', 'notes', 'stocks', 'tv', 'appstore', 'health', 'wallet', 'settings', 'calc', 'files', 'compass', 'contacts', 'itunes', 'gamecenter'], dock: ['phone', 'safari', 'messages', 'music'] };
  }

  class PhoneOS {
    constructor(d) {
      this.d = d;
      this.isMac = d.family === 'mac';
      this.isWindows = !!(d.windowsPC||d.windowsPhone);
      this.windowsPhoneMode=!!d.windowsPhone;this.windowsPhoneAppTitle='';this.windowsPhoneScroll=0;
      this.windowsStart=false;this.windowsAppTitle='';
      this.isAppleTV = d.family === 'apple-tv';
      this.osv = d.osv;
      this.nonTouchIpod = !!(d.family && d.family.startsWith('ipod-') && d.family !== 'ipod-touch');
      this.appleWatch = d.family === 'apple-watch';
      this.watchApp = false;
      this.watchFace = 0;
      this.watchMode = 'face'; this.watchAppName = '活动'; this.watchSelected = 0; this.watchFaceEdit = false;
      this.watchNotificationCount = 2; this.watchDock = 0; this.watchScroll = 0; this.watchAnimT = 0; this.watchWorkout = false; this.watchLastInteraction=this.t;
      this.watchLastCrownTap = -Infinity; this.watchLastSideTap = -Infinity; this.watchLastTap = -Infinity; this.watchDoubleTapCount = 0; this.watchSiriUntil = 0; this.watchHapticPulse = 0;
      this.watchApps = this.watchAppCatalog();
      this.ipodSelected = 0;
      this.ipodNowPlaying = false;
      this.ipodPage = 0;
      this.ipodApp = null;
      this.ipodListSelected = 0;
      this.skeuo = d.osv < 7;
      this.hasHome = !!(d.front && d.front.home);
      this.touchID = !!d.touchID;
      this.notch = d.display.notch || null;
      this.glass = d.osv >= 26;
      this.sideTouchID = !!d.sideTouchID;
      this.disp = 'outer';
      this.applyDisplay(d.fold ? d.fold.outer : d.display);
      // Keep high-resolution Mac canvases memory-safe on mobile GPUs while preserving native panel aspect ratios.
      this.renderScale = (this.isMac||this.isWindows) ? Math.min(S, 2048 / Math.max(this.W, this.H)) : S;
      this.modern = !this.hasHome;
      this.lockStyle = this.skeuo ? 'slider' : (this.osv < 10 ? 'swipe' : (this.hasHome ? 'press' : 'faceid'));
      this.cv = document.createElement('canvas');
      this.cv.width = this.cv.height = 2;
      this.g = this.cv.getContext('2d');
      this.texture = new THREE.CanvasTexture(this.cv);
      this.texture.encoding = THREE.sRGBEncoding; this.texture.anisotropy = 8;
      this.state = 'off'; this.t0 = 0; this.t = 0;
      this.muted = false; this.vol = 0.5; this.hud = null; this.flashlight = false;
      this.drag = null; this.knob = 0; this.lockDX = 0; this.lockDY = 0;
      this.apps = this.isWindows ? {grid:['computer','browser','documents','recycle','settings','photos','music','store','terminal'],dock:['browser','documents','settings']} : (this.isAppleTV ? {grid:['tvplus','movies','shows','music','photos','appstore','settings','computers'],dock:['tvplus','movies','shows','music']} : (this.isMac ? {grid:['finder','safari','mail','calendar','photos','music','settings','terminal','messages','preview','maps','facetime'],dock:['finder','safari','mail','photos']} : appLists(this.osv, this.modern)));
      if (d.family === 'ipad') {
        this.apps.grid = this.apps.grid.filter(k => k !== 'phone');
        this.apps.dock = this.apps.dock.filter(k => k !== 'phone');
      }
      if (d.family === 'ipod-touch') {
        this.apps.grid = this.apps.grid.filter(k => k !== 'phone' && (d.osv >= 5 || k !== 'messages') && (d.generation >= 4 || k !== 'camera'));
        this.apps.dock = this.apps.dock.filter(k => k !== 'phone');
        if (d.generation === 1 && !this.apps.grid.includes('itunes')) this.apps.grid.push('itunes');
      }
      if (d.family === 'google-tablet') { this.apps.grid=this.apps.grid.filter(k=>k!=='phone');this.apps.dock=this.apps.dock.filter(k=>k!=='phone'); }
      this.calc = { disp: '0', acc: null, op: null, fresh: true };
      this.photos = []; this.dial = ''; this.playing = true; this.musicT = 0;
      this.lastDraw = -1; this.dirtyOff = true;
      this.accent = d.colors[0].back;
      this.layout();
      this.onFlash = null; this.onMute = null; this.onChange = null;
    }

    applyDisplay(c) {
      [this.W, this.H] = c.pts;
      this.island = c.island || null;
      this.hole = !!c.hole;
      this.cols = c.cols || 4;
      this.iconS = c.iconS || 0;
      this.aod = !!this.island;
      this.isl = this.island ? { w: this.island[0], h: this.island[1], tw: this.island[0], th: this.island[1], mode: null, until: 0 } : null;
    }
    // 折叠屏：切换到内屏 / 外屏，保留系统状态
    setDisplay(name) {
      if (!this.d.fold || this.disp === name) return;
      this.disp = name;
      this.applyDisplay(this.d.fold[name]);
      this.layout(); this.wallLock = null; this.dirtyOff = true; this.lastDraw = -1;
      if (this.state === 'app') this.appAnim = null;
      if (this.state === 'home') this.homeIntro = this.t;
    }

    // Install a virtual firmware family into the live screen OS runtime.
    // Hardware geometry remains owned by the exhibit; only the simulated system personality changes.
    installFirmware(kind, version) {
      const match = String(version || '').match(/(\d+)(?:\.(\d+))?/);
      const major = match ? Number(match[1]) : 1;
      const minor = match ? Number(match[2] || 0) : 0;
      // The installed firmware, not the exhibit's factory OS label, is authoritative.
      this.systemFamily = kind;
      this.firmwareFamily = kind;
      // The installed OS family controls the screen runtime; the physical exhibit model remains unchanged.
      this.isMac = kind === 'macOS';
      this.isWindows = kind === 'Windows';
      this.windowsPhoneMode=kind==='Windows'&&(/Windows Phone|Windows 10 Mobile/i.test(String(version||''))||!!this.d.windowsPhone);
      this.windowsPhoneAppTitle='';this.windowsPhoneScroll=0;
      this.windowsStart=false;this.windowsAppTitle='';
      this.androidMode = null; this.androidOriginal = null; this.androidKernel?.shutdown?.(); this.androidKernel = null;
      this.isAppleTV = kind === 'tvOS';
      this.isVisionOS = kind === 'visionOS';
      this.firmwareVersion = String(version || '未知');
      this.firmwareMajor = major;
      this.firmwareMinor = minor;
      this.osv = major + minor / 10;
      this.iosEra = kind === 'iOS' ? (major < 7 ? 'skeuomorphic' : major < 11 ? 'flat' : major < 16 ? 'modern' : major < 26 ? 'widget' : 'glass') : kind;
      this.appleWatch = kind === 'watchOS';
      this.nonTouchIpod = kind === 'iPod';
      this.skeuo = kind === 'iOS' && this.osv < 7;
      this.modern = !this.skeuo;
      this.glass = kind === 'iOS' && major >= 26;
      this.lockStyle = this.skeuo ? 'slider' : (this.osv < 10 ? 'swipe' : (this.hasHome ? 'press' : 'faceid'));
      this.watchApp = false; this.watchMode = 'face'; this.watchFaceEdit = false;
      this.watchApps = this.watchAppCatalog();
      this.apps = this.isWindows ? {grid:['computer','browser','documents','recycle','settings','photos','music','store','terminal'],dock:['browser','documents','settings']} : (this.isAppleTV ? {grid:['tvplus','movies','shows','music','photos','appstore','settings','computers'],dock:['tvplus','movies','shows','music']} : (this.isMac ? {grid:['finder','safari','mail','calendar','photos','music','settings','terminal','messages','preview','maps','facetime'],dock:['finder','safari','mail','photos']} : appLists(this.osv, this.modern)));
      if (kind === 'iPadOS' || ['ipad','ipad-mini','ipad-air','ipad-pro'].includes(this.d.family)) {
        this.apps.grid = this.apps.grid.filter(k => k !== 'phone');
        this.apps.dock = this.apps.dock.filter(k => k !== 'phone');
      }
      if (kind === 'iPod') {
        this.ipodSelected = 0; this.ipodNowPlaying = false; this.ipodPage = 0;
        this.ipodApp = null; this.ipodListSelected = 0;
      }
      this.museumInstalled = []; this.photos = []; this.dial = '';
      this.hud = null; this.drag = null; this.knob = 0;
      this.wallLock = null; this.appAnim = null;
      this.state = 'off'; this.t0 = this.t; this.dirtyOff = true; this.lastDraw = -1;
      this.layout();
      this.emit();
      return { family: kind, major, minor };
    }

    // ---------- 公共接口 ----------
    isOn() { return !['off', 'sleep', 'shutdown'].includes(this.state); }
    brightness() {
      if (this.state === 'off') return 0;
      if (this.state === 'sleep') return this.aod ? 0.32 : 0;
      return 1;
    }
    setAccent(hex) { this.accent = hex; this.wallLock = null; }
    ensure() {
      // 首次点亮时才分配画布与壁纸，节省内存
      const pixelW=Math.round(this.W*this.renderScale),pixelH=Math.round(this.H*this.renderScale);
      if (this.cv.width !== pixelW || this.cv.height !== pixelH) { this.cv.width = pixelW; this.cv.height = pixelH; this.texture.dispose(); }
      if (!this.wallLock) this.makeWallpaper();
    }
    emit() { this.onChange && this.onChange(this.state); }
    go(state) { if(state!=='boot'&&this.downgradeJustStarted)this.downgradeJustStarted=false; this.state = state; this.t0 = this.t; this.drag = null; this.dirtyOff=true; this.lastDraw=-1; this.emit(); }

    openAssistant(kind) {
      if (!this.isOn() || this.state === 'boot' || this.state === 'shutdown' || this.state === 'powermenu') return false;
      this.assistantPrev = this.state;
      this.assistantKind = kind;
      this.go('assistant');
      return true;
    }
    closeAssistant() {
      if (this.state !== 'assistant') return;
      this.go(this.assistantPrev || 'home');
      this.assistantPrev = null;
    }
    powerShort() {
      if (this.state === 'off') return this.go('boot');
      if (this.state === 'boot' || this.state === 'shutdown') return;
      if (this.state === 'sleep') { const classicMac=this.isMac&&(this.macVersionInfo().classic||this.macVersionInfo().platinum); this.go(this.isWindows||classicMac?'home':'lock'); this.lockDX = this.lockDY = this.knob = 0; if (this.sideTouchID) this.pendingUnlock = this.t + 0.6; return; }
      if (this.state === 'powermenu') return this.go(this.prev || 'lock');
      this.closeAppNow();
      this.go('sleep');
    }
    powerLong() {
      if (!this.isOn() || this.state === 'boot' || this.state === 'powermenu') return;
      this.prev = this.state === 'app' ? 'app' : this.state;
      this.pmKnob = 0;
      this.go('powermenu');
    }
    home() {
      if (this.state === 'assistant') return this.closeAssistant();
      if (this.state === 'sleep') { this.go('lock'); return; }
      if (!this.hasHome) return;
      if (this.state === 'lock') {
        if (this.touchID && this.osv >= 10) return this.unlock();
        if (this.touchID) { this.hint = this.t; return; }
        return;
      }
      if (this.state === 'app') return this.closeApp();
      if (this.state === 'powermenu') return this.go(this.prev);
    }
    goHome() {
      if (this.state === 'assistant') return this.closeAssistant();
      if (this.state === 'app') return this.closeApp();
      if (this.state === 'lock') return this.unlock();
      if (this.state === 'sleep') return this.go('lock');
    }
    quickUnlock() { if (this.state === 'sleep') this.go('lock'); if (this.state === 'lock') this.unlock(); }
    volume(dir) {
      if (!this.isOn() && this.state !== 'sleep') return;
      this.vol = clamp(this.vol + dir / 16, 0, 1);
      this.hud = { type: 'vol', t0: this.t };
    }
    toggleMute() {
      this.muted = !this.muted;
      this.onMute && this.onMute(this.muted);
      if (!this.isOn()) return;
      this.hud = { type: 'mute', t0: this.t };
      if (this.isl) this.islandShow('mute', 1.8);
    }
    action() {
      if (!this.isOn()) return;
      this.toggleMute();
    }
    cameraControl() {
      if (this.state === 'sleep') this.go('lock');
      if (!this.isOn() || this.state === 'boot' || this.state === 'powermenu') return;
      if (this.state === 'app' && this.app === 'camera') return this.shutter();
      this.openApp('camera', null, this.state === 'lock' ? 'lock' : 'home');
    }
    setFlashlight(on) { this.flashlight = on; this.onFlash && this.onFlash(on); if (this.isl && on) this.islandShow('flash', 1.4); }

    unlock() {
      if (this.isl) this.islandShow('unlock', 0.9);
      this.lockDX = this.lockDY = this.knob = 0;
      this.go('home'); this.homeIntro = this.t;
    }
    openApp(key, rect, back) {
      this.app = key; this.appBack = back || 'home';
      const W = this.W, H = this.H;
      this.appRect = rect || { x: W / 2 - 30, y: H / 2 - 30, w: 60, h: 60 };
      this.appAnim = { dir: 1, t0: this.t };
      if (key === 'camera') this.camT = this.t;
      this.go('app');
    }
    closeApp() {
      if (this.state !== 'app' || (this.appAnim && this.appAnim.dir < 0)) return;
      this.appAnim = { dir: -1, t0: this.t };
    }
    closeAppNow() { if (this.state === 'app') { this.state = this.appBack; this.appAnim = null; } }
    islandShow(mode, dur) {
      if (this.hole) return;
      const [iw, ih] = this.island;
      const sizes = { unlock: [iw + 36, ih], mute: [Math.min(this.W - 60, 230), ih + 4], flash: [iw + 70, ih], vol: [iw + 90, ih] };
      this.isl.mode = mode; this.isl.until = this.t + dur; this.isl.modeT = this.t;
      [this.isl.tw, this.isl.th] = sizes[mode] || [iw, ih];
    }

    ipodMenuItems() {
      if (this.d.ipodType === 'classic') {
        if(this.ipodApp==='Music')return ['播放列表','艺人','专辑','歌曲','流派','作曲者','搜索',...(this.d.generation>=6?['Cover Flow']:['随机播放'])];
        if(this.ipodApp==='Cover Flow')return ['CITY','NIGHT','LIVE'];
        if(this.ipodApp==='Album')return ['歌曲 1','歌曲 2','歌曲 3','全部播放'];
        return ['音乐','视频','照片','播客','附加功能','设置','随机播放','正在播放'];
      }
      return ['音乐','照片','视频','附加功能','设置'];
    }
    ipodSelect() {
      if (this.d.ipodType !== 'classic') { this.ipodNowPlaying = !this.ipodNowPlaying; return; }
      if (!this.ipodApp) {
        const items=['Music','Videos','Photos','Podcasts','Extras','Settings','Shuffle Songs','Now Playing'];
        this.ipodApp=items[this.ipodSelected]||'Music';
        if(this.ipodApp==='Now Playing')this.ipodNowPlaying=true;
        this.ipodSelected=0;
      } else if (this.ipodApp === 'Music') {
        const items=['Playlists','Artists','Albums','Songs','Genres','Composers','Search',...(this.d.generation>=6?['Cover Flow']:['Shuffle Songs'])];
        this.ipodApp=items[this.ipodSelected]||'Playlists';this.ipodSelected=0;
      } else if (this.ipodApp === 'Cover Flow') this.ipodApp='Album';
      else if (this.ipodApp === 'Album') this.ipodApp='Now Playing';
      else if (this.ipodApp === 'Now Playing') this.playing=!this.playing;
      else { this.ipodApp='Music';this.ipodSelected=0; }
    }
    ipodBack() {
      if(this.d.ipodType!=='classic'){this.ipodApp=null;this.ipodNowPlaying=false;return;}
      if(this.ipodApp==='Now Playing')this.ipodApp='Album';
      else if(this.ipodApp==='Album')this.ipodApp='Cover Flow';
      else if(this.ipodApp==='Cover Flow')this.ipodApp='Music';
      else if(this.ipodApp&&this.ipodApp!=='Music')this.ipodApp='Music';
      else this.ipodApp=null;
      this.ipodSelected=0;
    }

    // ---------- 指针 ----------
    pointer(type, x, y) {
      const W = this.W, H = this.H;
      if(this.systemVersionPicker||this.systemVersionNotice){
        if(type==='down'){this.systemVersionPtr={x,y};return;}
        if(type==='move'&&this.systemVersionPtr){this.systemVersionPtr.lastY=y;return;}
        if(type==='up'&&this.systemVersionPtr){const p=this.systemVersionPtr;this.systemVersionPtr=null;const dy=y-p.y;if(this.systemVersionPicker&&Math.abs(dy)>18){const picker=this.systemVersionPicker,rowsTop=this.systemVersionPanel().y+67,rowH=43,visible=Math.max(1,Math.floor((this.systemVersionPanel().h-133)/rowH)),max=Math.max(0,picker.releases.length-visible);picker.scroll=Math.max(0,Math.min(max,picker.scroll+Math.round(-dy/rowH)));this.dirtyOff=true;this.lastDraw=-1;}else if(Math.hypot(x-p.x,y-p.y)<12)this.systemVersionTap(x,y);return;}
        return;
      }
      if (this.isMac) { this.macPointer(type,x,y); return; }
      if (this.appleWatch) {
        if(type==='down'){this.ptr={x0:x,y0:y,x1:x,y1:y,t0:this.t};return;}
        if(type==='move'&&this.ptr){this.ptr.x1=x;this.ptr.y1=y;return;}
        if(type==='up'&&this.ptr){
          const p=this.ptr,dx=x-p.x0,dy=y-p.y0;this.ptr=null;
          this.watchTouch(p.x0,p.y0,dx,dy,this.t-p.t0);
          this.dirtyOff=true;this.lastDraw=-1;return;
        }
        return;
      }
      if (this.nonTouchIpod) {
        if (type === 'down') { this.ptr = {x0:x,y0:y}; return; }
        if (type === 'up' && this.ptr) {
          const dx=x-this.ptr.x0, dy=y-this.ptr.y0; this.ptr=null;
          if (this.d.noScreen) return;
          if (this.d.ipodType==='nano' && this.d.generation===7) {
            if (Math.abs(dx)>22 || Math.abs(dy)>22) {
              if (this.ipodApp && dx>22) this.ipodApp=null;
              else if (!this.ipodApp && dx < -22) this.ipodPage=1;
              else if (!this.ipodApp && dx > 22) this.ipodPage=0;
              else if (this.ipodApp && Math.abs(dy)>22) this.ipodListSelected=(this.ipodListSelected+(dy<0?1:-1)+8)%8;
            } else if (this.ipodApp) {
              if (this.ipodApp==='Music') this.ipodNowPlaying=true;
              else if (this.ipodApp==='Now Playing') this.ipodNowPlaying=false;
              else this.ipodListSelected=(this.ipodListSelected+1)%8;
            } else {
              const col=Math.max(0,Math.min(1,Math.floor(x/(W/2))));
              const row=Math.max(0,Math.min(2,Math.floor(y/(H/3))));
              const idx=row*2+col;
              const pages=[['Music','Videos','Fitness','Podcasts','Photos','Radio'],['Clock','Settings','Audiobooks']];
              this.ipodApp=pages[this.ipodPage][idx]||'Music';
            }
          } else {
            if (Math.abs(dy)>12) this.ipodSelected=(this.ipodSelected+(dy<0?1:-1)+5)%5;
            else if (Math.abs(dx)<12 && Math.abs(dy)<12) this.ipodNowPlaying=!this.ipodNowPlaying;
          }
          this.dirtyOff=true; this.lastDraw=-1; return;
        }
        return;
      }
      if (type === 'down') {
        this.ptr = { x0: x, y0: y, x, y, t0: this.t };
        const st = this.state;
        if (st === 'lock') {
          if(this.isMac)this.drag='macUnlock';
          else if (this.lockStyle === 'slider') {
            const k = this.knobRect();
            this.drag = (x >= k.x - 6 && x <= k.x + k.w + 6 && y >= k.y - 10 && y <= k.y + k.h + 10) ? 'knob' : null;
          } else if (this.lockStyle === 'swipe') this.drag = 'swipeR';
          else if (this.lockStyle === 'faceid') this.drag = 'swipeUp';
          else this.drag = 'tapLock';
        } else if (st === 'assistant') this.drag = 'assistantTap';
        else if (st === 'powermenu') {
          const k = this.pmKnobRect();
          this.drag = (x >= k.x - 8 && x <= k.x + k.w + 8 && y >= k.y - 8 && y <= k.y + k.h + 8) ? 'pm' : 'pmTap';
        } else if (st === 'app') {
          this.drag = (!this.hasHome && y > H - (this.d.family === 'ipad' ? 18 : 40)) ? 'homeBar' : 'appTap';
        } else if (st === 'home') {
          this.drag = (!this.hasHome && y > H - (this.d.family === 'ipad' ? 18 : 30)) ? 'homeBar' : 'homeTap';
        } else this.drag = null;
        return;
      }
      if (!this.ptr) return;
      const dx = x - this.ptr.x0, dy = y - this.ptr.y0;
      if (type === 'move') {
        this.ptr.x = x; this.ptr.y = y;
        if (this.drag === 'knob') this.knob = clamp(dx / this.knobMax(), 0, 1);
        if (this.drag === 'swipeR') this.lockDX = Math.max(0, dx);
        if (this.drag === 'swipeUp' && this.ptr.y0 > H * 0.25) this.lockDY = Math.min(0, dy);
        if (this.drag === 'pm') this.pmKnob = clamp(dx / (this.W - 40 - 64), 0, 1);
        if (this.drag === 'homeBar' && this.state === 'app') this.appPull = Math.min(0, dy);
        return;
      }
      if (type === 'up') {
        const tap = Math.hypot(dx, dy) < 9;
        const d = this.drag; this.drag = null; this.ptr = null;
        if (d === 'macUnlock') { if(tap)this.unlock(); }
        else if (d === 'knob') { if (this.knob > 0.92) this.unlock(); else this.knobBack = this.t; }
        else if (d === 'swipeR') { if (this.lockDX > W * 0.35) this.unlock(); else this.lockDX = 0; if (tap) this.hint = this.t; }
        else if (d === 'swipeUp') {
          if (this.lockDY < -H * 0.12) return this.unlock();
          this.lockDY = 0;
          if (tap) this.lockTap(x, y);
        }
        else if (d === 'tapLock') { this.hint = this.t; }
        else if (d === 'pm') { if (this.pmKnob > 0.92) this.go('shutdown'); else this.pmKnob = 0; }
        else if (d === 'pmTap') { const c = this.pmCancelRect(); if (tap && y >= c.y && y <= c.y + c.h && x >= c.x && x <= c.x + c.w) this.go(this.prev); }
        else if (d === 'homeBar') { if (this.state === 'app' && dy < -40) this.closeApp(); this.appPull = 0; }
        else if (d === 'assistantTap' && tap) this.closeAssistant();
        else if (d === 'homeTap' && tap) { if(this.isAppleTV)this.appleTVTap(x,y);else if(this.isMac)this.macDesktopTap(x,y);else this.homeTap(x,y); }
        else if (d === 'appTap' && tap) { if(this.isMac&&x<this.W*.2&&y<48)this.closeAppNow();else this.appTap(x,y); }
      }
    }
    lockTap(x, y) {
      const b = this.lockButtons();
      if (b) {
        if (Math.hypot(x - b.fx, y - b.y) < 26) return this.setFlashlight(!this.flashlight);
        if (Math.hypot(x - b.cx, y - b.y) < 26) return this.openApp('camera', { x: b.cx - 25, y: b.y - 25, w: 50, h: 50 }, 'lock');
      }
      this.hint = this.t;
    }

    // ---------- 布局 ----------
    layout() {
      const W = this.W, H = this.H, L = {};
      const isPad = this.d.family === 'ipad', isMac=this.d.family==='mac';
      L.statusH = isPad ? 28 : (this.skeuo || this.hasHome ? 20 : (this.island ? 54 : (this.notch ? 44 : 34)));
      const cols = isMac ? 7 : (isPad ? (this.osv < 13 ? 5 : 6) : this.cols);
      L.s = isMac ? 58 : (isPad ? (this.W < 1000 ? 68 : 76) : (this.iconS || (this.skeuo ? 57 : (W <= 320 ? 60 : Math.round(W * 0.157)))));
      L.gap = (W - cols * L.s) / (cols + 1);
      L.top = isMac ? 46 : (isPad ? 58 : L.statusH + (this.skeuo ? 9 : 22));
      L.rowH = isPad ? 116 : (this.skeuo || this.hasHome ? 88 : Math.round(L.s * 1.58));
      L.dockH = isMac ? 82 : (isPad ? 104 : (this.skeuo ? 92 : (this.hasHome ? 96 : 92)));
      L.dockTop = H - L.dockH - (this.modern ? 12 : 0);
      L.rows = Math.min(isPad ? 5 : 6, Math.floor((L.dockTop - 24 - L.top) / L.rowH));
      L.icons = [];
      const pinned = (this.museumInstalled || []).filter(k => this.apps.grid.includes(k));
      const grid = [...pinned, ...this.apps.grid.filter(k => !pinned.includes(k))].slice(0, L.rows * cols);
      grid.forEach((k, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        L.icons.push({ k, x: L.gap + c * (L.s + L.gap), y: L.top + r * L.rowH, s: L.s, label: true });
      });
      const dg = cols > 4 ? L.s * 0.45 : L.gap, dw = 4 * L.s + 3 * dg;
      L.dockX = cols > 4 ? (W - dw) / 2 - dg : 10; L.dockW = cols > 4 ? dw + 2 * dg : W - 20;
      this.apps.dock.forEach((k, i) => {
        const y = L.dockTop + (L.dockH - L.s) / 2 - (this.modern ? 0 : 8);
        L.icons.push({ k, x: (cols > 4 ? (W - dw) / 2 : L.gap) + i * (L.s + dg), y, s: L.s, label: !this.modern, dock: true });
      });
      this.L = L;
    }
    knobMax() { return this.W - 40 - 8 - this.knobRect().w; }
    knobRect() { const H = this.H; return { x: 24 + this.knob * (this.W - 40 - 8 - 76), y: H - 66, w: 76, h: 40 }; }
    pmKnobRect() { const top = this.skeuo ? 30 : (this.modern ? 70 : 60); return { x: 24 + this.pmKnob * (this.W - 40 - 64), y: top + 4, w: 56, h: 56 }; }
    pmCancelRect() { const W = this.W, H = this.H; return this.skeuo ? { x: 20, y: H - 70, w: W - 40, h: 46 } : { x: W / 2 - 34, y: H - 120, w: 68, h: 68 }; }
    lockButtons() { if (this.lockStyle !== 'faceid') return null; return { fx: 52, cx: this.W - 52, y: this.H - 88 }; }

    // ---------- 壁纸 ----------
    makeWallpaper() {
      const W = this.W, H = this.H;
      const mk = () => { const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const g = c.getContext('2d'); g.scale(S, S); return [c, g]; };
      const [c, g] = mk();
      const ac = new THREE.Color(this.accent); const hsl = {}; ac.getHSL(hsl);
      const hue = Math.round(hsl.h * 360);
      const blob = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
      if (this.osv <= 3) {
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#02060f'); gr.addColorStop(1, '#0b1f3a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        // 地球
        const R = W * 0.9, cx = W * 0.5, cy = H * 1.02;
        const eg = g.createRadialGradient(cx - R * 0.2, cy - R * 0.6, R * 0.1, cx, cy, R);
        eg.addColorStop(0, '#5aa6e8'); eg.addColorStop(0.55, '#1f5fa8'); eg.addColorStop(1, '#06162c');
        g.fillStyle = eg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 0.5; g.fillStyle = '#4c8d3e';
        for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(cx - R * 0.6 + i * 26, cy - R * 0.72 + Math.sin(i) * 18, 22 + (i % 3) * 8, 10, i, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 0.6; g.strokeStyle = '#8fc6ff'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R + 1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.globalAlpha = 1;
        for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; g.fillRect(Math.random() * W, Math.random() * H * 0.6, 0.8, 0.8); }
        this.wallLock = c;
        const [c2, g2] = mk(); g2.fillStyle = '#000'; g2.fillRect(0, 0, W, H); this.wallHome = c2;
        return;
      }
      if (this.osv <= 6) {
        const gr = g.createLinearGradient(0, 0, W * 0.3, H); gr.addColorStop(0, '#0a3a6b'); gr.addColorStop(0.5, '#1b74b8'); gr.addColorStop(1, '#0b2c52'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
        for (let i = 0; i < 60; i++) {
          const x = rnd() * W, y = rnd() * H, r = 3 + rnd() * 16;
          const dg = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r);
          dg.addColorStop(0, 'rgba(255,255,255,0.75)'); dg.addColorStop(0.4, 'rgba(160,210,255,0.25)'); dg.addColorStop(1, 'rgba(0,30,60,0.35)');
          g.fillStyle = dg; g.beginPath(); g.ellipse(x, y, r, r * 1.08, 0, 0, Math.PI * 2); g.fill();
        }
        this.wallLock = this.wallHome = c; return;
      }
      if (this.hasHome) {
        const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1d6fd8'); gr.addColorStop(0.5, '#6a4fd0'); gr.addColorStop(1, '#e45a8c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        blob(W * 0.2, H * 0.25, W * 0.8, 'rgba(80,220,255,0.55)'); blob(W * 0.9, H * 0.7, W * 0.9, 'rgba(255,140,80,0.45)'); blob(W * 0.4, H * 0.9, W * 0.7, 'rgba(120,60,200,0.5)');
        this.wallLock = this.wallHome = c; return;
      }
      if (!this.glass) {
        g.fillStyle = `hsl(${hue},45%,10%)`; g.fillRect(0, 0, W, H);
        blob(W * 0.15, H * 0.2, W * 1.0, `hsla(${hue},85%,55%,0.85)`);
        blob(W * 0.95, H * 0.45, W * 0.9, `hsla(${(hue + 50) % 360},85%,55%,0.7)`);
        blob(W * 0.3, H * 0.85, W * 1.1, `hsla(${(hue + 300) % 360},80%,45%,0.8)`);
        this.wallLock = this.wallHome = c; return;
      }
      // 液态玻璃
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `hsl(${hue},70%,62%)`); gr.addColorStop(1, `hsl(${(hue + 330) % 360},65%,30%)`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) {
        g.save(); g.globalAlpha = 0.35; g.fillStyle = `hsl(${(hue + i * 25) % 360},90%,${70 - i * 8}%)`;
        g.beginPath(); g.moveTo(0, H * (0.35 + i * 0.12));
        for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (0.35 + i * 0.12) + Math.sin(x / W * Math.PI * 2 + i) * 40);
        g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); g.restore();
      }
      blob(W * 0.8, H * 0.15, W * 0.7, 'rgba(255,255,255,0.35)');
      this.wallLock = this.wallHome = c;
    }

    // ---------- 主循环 ----------
    tick(nowMs) {
      this.t = nowMs / 1000;
      const st = this.state;
      if (this.pendingUnlock && this.t > this.pendingUnlock) { this.pendingUnlock = 0; if (this.state === 'lock') this.unlock(); }
      if (st === 'boot' && this.t - this.t0 > 3.6) { const classicMac=this.isMac&&(this.macVersionInfo().classic||this.macVersionInfo().platinum); this.go(this.isWindows||classicMac?'home':'lock'); this.lockDX = this.lockDY = this.knob = 0; }
      if (st === 'shutdown' && this.t - this.t0 > 1.8) { this.go('off'); this.flashlight && this.setFlashlight(false); }
      if (st === 'app' && this.appAnim && this.appAnim.dir < 0 && this.t - this.appAnim.t0 > 0.32) { this.appAnim = null; this.state = this.appBack; this.t0 = this.t; this.emit(); }
      if (this.knobBack !== undefined && this.drag !== 'knob') { this.knob *= 0.8; if (this.knob < 0.01) { this.knob = 0; this.knobBack = undefined; } }
      if (this.lockStyle !== 'slider' && !this.drag) { this.lockDX *= 0.75; this.lockDY *= 0.75; }
      if (this.isl) {
        if (this.isl.mode && this.t > this.isl.until) { this.isl.mode = null; [this.isl.tw, this.isl.th] = this.island; }
        this.isl.w += (this.isl.tw - this.isl.w) * 0.22; this.isl.h += (this.isl.th - this.isl.h) * 0.22;
      }
      // 关屏时只绘制一次
      const visible = this.brightness() > 0;
      if (!visible) {
        if (!this.dirtyOff) return false;
        this.dirtyOff = false;
        if (this.cv.width === 2) return false;
        const g = this.g; g.fillStyle = '#000'; g.fillRect(0, 0, this.cv.width, this.cv.height);
        this.texture.needsUpdate = true; return true;
      }
      this.dirtyOff = true;
      this.ensure();
      if (nowMs - this.lastDraw < 30) return false;
      this.lastDraw = nowMs;
      this.draw();
      this.texture.needsUpdate = true;
      return true;
    }

    appleTVTap(x,y){
      if(this.state==='off'||this.state==='sleep'){this.powerOn();return;}
      if(this.tvPlaying){this.tvPlaying=false;this.go('home');return;}
      const col=Math.max(0,Math.min(2,Math.floor((x-54)/(this.W*.29)))),row=y<275?0:1;
      this.tvSelected=row*3+col;
      if(y>=130&&y<405&&x>54&&x<this.W*.9){this.tvPlaying=true;this.tvPlayingTitle=['Apple TV+ 原创内容','电影','电视节目','音乐','照片','App Store'][this.tvSelected];}
      this.dirtyOff=true;this.lastDraw=-1;
    }
    drawAppleTV(g){
      const W=this.W,H=this.H;g.save();g.setTransform(S,0,0,S,0,0);g.fillStyle='#070b14';g.fillRect(0,0,W,H);
      if(this.state==='off'||this.state==='sleep'){g.restore();return;}
      if(this.state==='boot'){drawAppleMark(g,W/2,H/2,76,'#fff');g.restore();return;}
      const grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#101b34');grad.addColorStop(1,'#080b14');g.fillStyle=grad;g.fillRect(0,0,W,H);
      g.fillStyle='#fff';drawAppleMark(g,68,43,28,'#fff');g.font=F(600,30);g.textAlign='left';g.fillText('tv',91,58);g.font=F(400,15);g.fillStyle='#cbd3e5';g.fillText('现在就看',54,100);
      const cards=[['Apple TV+','原创影视','#253b62'],['电影','精选影片','#70433d'],['电视节目','热门剧集','#42636a'],['音乐','聆听音乐','#7a4a78'],['照片','家庭共享','#46634a'],['App Store','更多精彩','#45516e']];
      cards.forEach((a,i)=>{const x=54+(i%3)*(W*.29),y=130+Math.floor(i/3)*145,w=W*.25,h=116;g.fillStyle=a[2];rr(g,x,y,w,h,13);g.fill();g.fillStyle='#fff';g.font=F(600,20);g.fillText(a[0],x+16,y+42);g.font=F(400,12);g.fillText(a[1],x+16,y+72);if(i===(this.tvSelected||0)){g.strokeStyle='#fff';g.lineWidth=4;rr(g,x-3,y-3,w+6,h+6,16);g.stroke();}});
      g.fillStyle='#aab4c8';g.font=F(400,12);g.fillText('遥控器：方向键选择 · 中央键打开 · 返回键回到主屏幕',54,H-28);
      if(this.tvPlaying){g.fillStyle='rgba(0,0,0,.88)';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font=F(600,28);g.textAlign='center';g.fillText(this.tvPlayingTitle||'正在播放',W/2,H/2);g.font=F(400,14);g.fillText('模拟播放 · 按返回键退出',W/2,H/2+42);}
      g.restore();
    }
    showSystemVersionPicker(mode,releases,onApply){
      this.systemVersionPicker={mode,releases:Array.isArray(releases)?releases:[],selected:mode==='update'?Math.max(0,(releases||[]).length-1):Math.max(0,(releases||[]).length-1),scroll:0,onApply};
      this.systemVersionNotice=null;this.dirtyOff=true;this.lastDraw=-1;
    }
    showSystemVersionNotice(notice){
      this.systemVersionPicker=null;this.systemVersionNotice={...notice,expanded:false};this.dirtyOff=true;this.lastDraw=-1;
    }
    closeSystemVersionUI(){this.systemVersionPicker=null;this.systemVersionNotice=null;this.dirtyOff=true;this.lastDraw=-1;}
    drawDowngradeBootCode(g){
      if(this.state!=='boot'||!this.downgradeBootBanner)return;
      const W=this.W,lines=['Configuring jailbreak.','The system is being downgraded.','detection equipment: '+this.downgradeBootBanner.deviceName];
      if(this.downgradeJustStarted)lines.push('Degrading in progress 正在降级');
      g.save();g.fillStyle='#8fe5a7';g.font=F(400,Math.max(8,Math.min(10,W*.025)));g.textAlign='left';g.textBaseline='top';
      lines.forEach((line,i)=>g.fillText(line,7,7+i*Math.max(12,W*.03),W-14));g.restore();
    }
    systemVersionPanel(){
      const W=this.W,H=this.H,w=Math.min(W-18,360),h=Math.min(H-18,430);
      return {x:(W-w)/2,y:(H-h)/2,w,h};
    }
    drawSystemVersionOverlay(g){
      const picker=this.systemVersionPicker,notice=this.systemVersionNotice;if(!picker&&!notice)return;
      const W=this.W,H=this.H,p=this.systemVersionPanel(),x=p.x,y=p.y,w=p.w,h=p.h;
      g.save();g.fillStyle='rgba(0,0,0,.68)';g.fillRect(0,0,W,H);g.fillStyle='#f7f7fa';rr(g,x,y,w,h,16);g.fill();
      g.fillStyle='#1c1c20';g.textAlign='center';g.textBaseline='middle';
      if(picker){
        const title=picker.mode==='update'?'软件更新':'降级系统';g.font=F(700,Math.max(15,Math.min(20,W*.052)));g.fillText(title,W/2,y+25);
        g.font=F(400,10);g.fillStyle='#6d7078';g.fillText((this.d.name||'当前设备')+' · '+(picker.mode==='update'?'机型兼容升级版本':'历史兼容版本 · 仅博物馆模拟降级'),W/2,y+48);
        const rowsTop=y+67,rowH=43,footer=y+h-66,visible=Math.max(1,Math.floor((footer-rowsTop)/rowH)),rows=picker.releases.slice(picker.scroll,picker.scroll+visible);
        if(!picker.releases.length){g.fillStyle='#666';g.font=F(500,12);g.fillText(picker.mode==='update'?'当前已是该设备可用的最高版本':'没有可用的更低版本',W/2,rowsTop+35);}
        rows.forEach((r,i)=>{const index=picker.scroll+i,ry=rowsTop+i*rowH,selected=index===picker.selected;g.fillStyle=selected?'#dceaff':'#fff';rr(g,x+10,ry,w-20,rowH-4,8);g.fill();g.textAlign='left';g.fillStyle='#1b1d22';g.font=F(600,12);g.fillText(r.version,x+23,ry+14);g.fillStyle='#69717e';g.font=F(400,9);g.fillText(r.summary||r.label||'Apple 官方兼容版本',x+23,ry+29);g.textAlign='right';g.fillStyle=selected?'#1267bd':'#9ba0a8';g.font=F(700,14);g.fillText(selected?'✓':'›',x+w-25,ry+20);});
        g.textAlign='center';g.fillStyle='#737984';g.font=F(400,8);g.fillText(picker.mode==='downgrade'?'Apple 已停止签名的旧固件不能真实回刷；此处仅模拟降级':'仅列出此机型兼容版本；真实安装还取决于 Apple 当前签名状态',W/2,footer-8);
        if(picker.releases.length>visible){g.fillStyle='#737984';g.font=F(400,8);g.fillText('上下滑动浏览 '+(picker.scroll+1)+'–'+Math.min(picker.scroll+visible,picker.releases.length)+' / '+picker.releases.length,W/2,footer-20);}
        const actionY=y+h-48;g.fillStyle=picker.mode==='update'?'#0878e8':'#bd3544';rr(g,x+10,actionY,w-20,30,9);g.fill();g.fillStyle='#fff';g.font=F(700,11);g.fillText(picker.mode==='update'?'安装所选更新':'降级并重启',W/2,actionY+15);
        g.fillStyle='#6e737c';g.font=F(500,10);g.fillText('取消',W/2,y+h-8);
      }else{
        const title='发布提示者 Apple';g.font=F(700,Math.max(14,Math.min(19,W*.05)));g.fillText(title,W/2,y+27);
        g.fillStyle='#3a3d45';g.font=F(600,13);g.fillText(notice.version||'系统更新完成',W/2,y+56);
        g.fillStyle='#5b606a';g.font=F(400,10);g.textAlign='left';
        const notes=notice.expanded?(notice.notes||[]):(notice.notes||[]).slice(0,3),start=y+83,maxLines=Math.max(3,Math.floor((h-160)/19));
        notes.slice(0,maxLines).forEach((line,i)=>{const str='• '+line;g.fillText(str,x+18,start+i*19,w-36);});
        if(!notice.expanded&&notice.notes?.length>3){g.fillStyle='#8b8f98';g.fillText('还有 '+(notice.notes.length-3)+' 项更新内容…',x+18,start+notes.length*19,w-36);}
        const moreY=y+h-78;g.fillStyle='#0878e8';g.font=F(600,10);g.textAlign='center';g.fillText(notice.expanded?'收起更新内容':'查看完整的更新内容',W/2,moreY);
        g.fillStyle='#0878e8';rr(g,x+12,y+h-58,w-24,34,9);g.fill();g.fillStyle='#fff';g.font=F(700,12);g.fillText('确定',W/2,y+h-41);
      }
      g.restore();
    }
    systemVersionTap(x,y){
      const p=this.systemVersionPanel(),picker=this.systemVersionPicker,notice=this.systemVersionNotice;
      if(picker){
        const rowsTop=p.y+67,rowH=43,footer=p.y+p.h-66,visible=Math.max(1,Math.floor((footer-rowsTop)/rowH)),actionY=p.y+p.h-48;
        if(y>=rowsTop&&y<footer){const index=picker.scroll+Math.floor((y-rowsTop)/rowH);if(index<picker.releases.length){picker.selected=index;this.dirtyOff=true;this.lastDraw=-1;}return;}
        if(y>=actionY&&y<actionY+30&&picker.releases[picker.selected]){const selected=picker.releases[picker.selected],apply=picker.onApply;this.systemVersionPicker=null;this.dirtyOff=true;this.lastDraw=-1;if(apply)apply(selected);return;}
        if(y>=p.y+p.h-22||x<p.x||x>p.x+p.w){this.closeSystemVersionUI();return;}
        return;
      }
      if(notice){
        if(y>=p.y+p.h-60&&y<=p.y+p.h-22){this.closeSystemVersionUI();return;}
        if(y>=p.y+p.h-98&&y<p.y+p.h-60){notice.expanded=!notice.expanded;this.dirtyOff=true;this.lastDraw=-1;return;}
        if(x<p.x||x>p.x+p.w||y<p.y||y>p.y+p.h){this.closeSystemVersionUI();}
      }
    }
    draw() {
      const g=this.g,W=this.W,H=this.H,st=this.state;
      if(this.appleWatch){this.drawAppleWatch(g);if(st==='boot'){g.save();g.setTransform(S,0,0,S,0,0);this.drawDowngradeBootCode(g);g.restore();}if(this.systemVersionPicker||this.systemVersionNotice){g.save();g.setTransform(S,0,0,S,0,0);this.drawSystemVersionOverlay(g);g.restore();}return;}
      if(this.isAppleTV){this.drawAppleTV(g);if(st==='boot'){g.save();g.setTransform(S,0,0,S,0,0);this.drawDowngradeBootCode(g);g.restore();}if(this.systemVersionPicker||this.systemVersionNotice){g.save();g.setTransform(S,0,0,S,0,0);this.drawSystemVersionOverlay(g);g.restore();}return;}
      if(this.nonTouchIpod){this.drawIpodFirmware(g);if(st==='boot'){g.save();g.setTransform(S,0,0,S,0,0);this.drawDowngradeBootCode(g);g.restore();}if(this.systemVersionPicker||this.systemVersionNotice){g.save();g.setTransform(S,0,0,S,0,0);this.drawSystemVersionOverlay(g);g.restore();}return;}
      if(this.isMac){
        const scale=this.renderScale||S;g.save();g.setTransform(scale,0,0,scale,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);
        if(st==='off'||st==='sleep'){}
        else if(st==='boot')this.drawMacBoot(g);
        else if(st==='shutdown')this.drawMacShutdown(g);
        else if(st==='lock')this.drawMacLock(g);
        else if(st==='home')this.drawMacDesktop(g);
        else if(st==='app'){this.drawMacDesktop(g);this.drawMacApp(g);}
        else if(st==='powermenu'){this.drawMacDesktop(g);this.drawMacPowerMenu(g);}
        else this.drawMacDesktop(g);
        if(st==='boot')this.drawDowngradeBootCode(g);this.drawSystemVersionOverlay(g);
        g.restore();return;
      }
      g.save();g.setTransform(S,0,0,S,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);
      if(st==='boot')this.drawBoot(g);
      else if(st==='shutdown')this.drawShutdown(g);
      else if(st==='assistant')this.drawAssistant(g);
      else if(st==='sleep')this.drawLock(g,true);
      else {
        const base=st==='powermenu'?this.prev:st;
        if(base==='lock')this.drawLock(g);
        if(base==='home'||base==='app'){if(base==='app'&&this.appBack==='lock')this.drawLock(g);else this.drawHome(g);}
        if(base==='app')this.drawAppLayer(g);
        if(this.hud)this.drawHUD(g);
        if(st==='powermenu')this.drawPowerMenu(g);
      }
      if(st==='boot')this.drawDowngradeBootCode(g);this.drawSystemVersionOverlay(g);
      if(st!=='boot'&&st!=='shutdown')this.drawCutout(g);
      g.restore();
    }
    drawMacPowerMenu(g) {
      const W=this.W,H=this.H;g.fillStyle='rgba(0,0,0,.38)';g.fillRect(0,0,W,H);
      const w=Math.min(W*.58,440),h=170,x=(W-w)/2,y=(H-h)/2;
      g.fillStyle='rgba(245,246,249,.97)';rr(g,x,y,w,h,12);g.fill();
      g.fillStyle='#252830';drawAppleMark(g,W/2,y+25,22,'#fff');
      ['重新启动…','关机…','取消'].forEach((s,i)=>{g.fillStyle='#343943';g.font=F(400,13);g.fillText(s,W/2,y+68+i*32);});
    }

    watchAppCatalog() {
      const v=this.watchOSMajor(),id=String(this.d.id||'');
      const sm=id.match(/watch-s(\d+)-/),series=sm?Number(sm[1]):0;
      const ultra=!!this.d.watchUltra,se=id.includes('-se');
      const apps=['活动','训练','心率','信息','电话','邮件','日历','天气','地图','照片','音乐','相机遥控器','遥控器','股票','钱包','闹钟','世界时钟','计时器','秒表','设置'];
      if(v>=2)apps.push('家庭');
      if(v>=3)apps.push('呼吸');
      if(v>=5)apps.push('播客','对讲机');
      if(v>=5&&((series>=4&&!se)||ultra))apps.push('心电图');
      if(v>=6)apps.push('噪声','App Store','计算器','语音备忘录');
      if(v>=7)apps.push('睡眠','Memoji','手洗','快捷指令');
      if(v>=7&&((series>=6&&!se)||ultra))apps.push('血氧');
      if(v>=8)apps.push('正念','联系人','查找设备');
      if(v>=9)apps.push('药物');
      if(v>=9&&(series>=5||ultra||id.includes('se2')||id.includes('se3')))apps.push('指南针');
      if(v>=9&&ultra)apps.push('深度计');
      if(v>=11)apps.push('翻译','潮汐','生命体征');
      if(v>=26)apps.push('睡眠评分');
      if(v>=27)apps.push('健康准备度');
      if(v>=26&&(id.includes('ultra3')||id.includes('ultra4')))apps.push('卫星通信');
      return apps;
    }
    watchOSMajor() {
      const source = this.firmwareFamily === 'watchOS' ? this.firmwareVersion : (this.d.watchOS || this.d.os || '');
      const m = String(source).match(/(\d+)/);
      return m ? Number(m[1]) : 1;
    }
    watchCrownRotate(delta) {
      if(!this.appleWatch||!delta)return;
      const mode=this.watchMode,major=this.watchOSMajor();this.watchHapticPulse=this.t;this.watchLastInteraction=this.t;
      if(mode==='appViewMenu'){this.watchSelected=(this.watchSelected+(delta>0?1:1))%2;}
      else if(mode==='forceTouch'){this.watchScroll=Math.max(0,Math.min(2,this.watchScroll+(delta>0?1:-1)));}
      else if(mode==='face'){
        if(major>=10){this.watchMode='smartstack';this.watchScroll=Math.max(0,Math.min(3,this.watchScroll+(delta>0?1:-1)));}
        else if(major>=2&&major<=4){this.watchMode='timeTravel';this.watchScroll=Math.max(0,Math.min(12,this.watchScroll+(delta>0?1:-1)));}
        else this.watchFace=(this.watchFace+(delta>0?1:this.watchFaceCount()-1))%this.watchFaceCount();
      } else if(['grid','list','dock','appSwitcher'].includes(mode)){
        const count=mode==='appSwitcher'?Math.max(1,this.watchRecentApps().length):this.watchApps.length;
        this.watchSelected=(this.watchSelected+(delta>0?1:count-1))%count;
        this.watchScroll=Math.max(0,Math.floor(this.watchSelected/(mode==='grid'?5:1))-2);
      } else if(mode==='faceGallery')this.watchSelected=(this.watchSelected+(delta>0?1:this.watchFaceCount()-1))%this.watchFaceCount();
      else if(['app','smartstack','notifications','control','timeTravel','settings'].includes(mode))this.watchScroll=Math.max(0,Math.min(12,this.watchScroll+(delta>0?1:-1)));
      this.dirtyOff=true;this.lastDraw=-1;
    }
    watchFaceCount(){return this.watchOSMajor()>=10?8:(this.watchOSMajor()>=5?7:6);}
    watchSupportsDoubleTap(){
      const id=String(this.d.id||'');
      return id.includes('watch-s9-')||id.includes('watch-s10-')||id.includes('watch-s11-')||id.includes('watch-s12-')||id.includes('watch-ultra2-')||id.includes('watch-ultra3-')||id.includes('watch-ultra4-')||id.includes('watch-se3-');
    }
    watchDoubleTap(){
      if(!this.watchSupportsDoubleTap())return false;
      this.watchDoubleTapCount++;this.watchHapticPulse=this.t;
      if(this.watchMode==='face'){this.watchMode='smartstack';this.watchScroll=0;}
      else if(this.watchMode==='smartstack')this.watchMode='face';
      else if(this.watchMode==='app'){
        if(['音乐','播客'].includes(this.watchAppName))this.playing=!this.playing;
        else if(['训练','计时器','秒表'].includes(this.watchAppName))this.watchWorkout=!this.watchWorkout;
        else if(this.watchAppName==='电话')this.watchTapAction='answer';
        else this.watchTapAction=this.watchAppName;
      }
      this.dirtyOff=true;this.lastDraw=-1;return true;
    }

    watchRecentApps(){return this.watchRecent||['训练','音乐','心率'];}
    watchCrownPress(duration=0) {
      if(this.state==='off'){this.go('boot');return;} if(this.state==='boot')return;
      this.watchLastInteraction=this.t;this.watchHapticPulse=this.t;
      if(duration>.65){this.watchMode='siri';this.watchSiriUntil=this.t+30;this.watchAnimT=this.t;}
      else if(this.t-this.watchLastCrownTap<.42){this.watchMode='appSwitcher';this.watchSelected=0;this.watchScroll=0;this.watchLastCrownTap=-Infinity;}
      else {
        this.watchLastCrownTap=this.t;
        if(this.watchMode==='appViewMenu'){this.watchMode=this.watchSelected?'list':'grid';this.watchSelected=0;this.watchScroll=0;}
        else if(['face','smartstack','notifications','control','timeTravel'].includes(this.watchMode)){this.watchMode='grid';this.watchSelected=0;this.watchScroll=0;}
        else if(['grid','list','dock'].includes(this.watchMode))this.watchMode='face';
        else if(this.watchMode==='app'){this.watchRecent=[this.watchAppName,...this.watchRecentApps().filter(x=>x!==this.watchAppName)].slice(0,5);this.watchMode='face';}
        else if(this.watchMode==='forceTouch')this.watchMode='app';
        else if(this.watchMode==='appSwitcher'){const app=this.watchRecentApps()[this.watchSelected];if(app){this.watchAppName=app;this.watchMode='app';}}
        else if(['siri','settings'].includes(this.watchMode))this.watchMode='face';
      }
      this.dirtyOff=true;this.lastDraw=-1;
    }
    watchSidePress(duration=0) {
      if(this.state==='off'){this.go('boot');return;}this.watchHapticPulse=this.t;
      if(duration>.7)this.watchMode='emergency';
      else if(this.t-this.watchLastSideTap<.42){this.watchMode='applePay';this.watchLastSideTap=-Infinity;}
      else {this.watchLastSideTap=this.t;this.watchMode=this.watchOSMajor()>=10?(this.watchMode==='control'?'face':'control'):(this.watchMode==='dock'?'face':'dock');}
      this.watchScroll=0;this.dirtyOff=true;this.lastDraw=-1;
    }
    watchActionPress(duration=0) {
      this.watchHapticPulse=this.t;
      if(duration>.65){this.watchMode='siren';this.watchAnimT=this.t;}
      else {this.watchAppName='训练';this.watchMode='app';this.watchWorkout=!this.watchWorkout;this.watchAnimT=this.t;}
      this.dirtyOff=true;this.lastDraw=-1;
    }
    watchTouch(x,y,dx,dy,duration) {
      const W=this.W,H=this.H,mode=this.watchMode,major=this.watchOSMajor();
      if(duration<.28&&mode!=='faceGallery'&&this.watchSupportsDoubleTap()){
        if(this.t-this.watchLastTap<.42){this.watchLastTap=-Infinity;this.watchDoubleTap();return;}
        this.watchLastTap=this.t;
      }
      if(Math.abs(dx)>22||Math.abs(dy)>22){
        if(mode==='face'){
          if(Math.abs(dx)>Math.abs(dy)){this.watchFace=(this.watchFace+(dx<0?1:this.watchFaceCount()-1))%this.watchFaceCount();}
          else if(dy>0)this.watchMode='notifications';
          else this.watchMode=major>=10?'smartstack':'control';
        } else if(mode==='notifications'||mode==='control'||mode==='smartstack'||mode==='timeTravel'){
          if(dy>20)this.watchMode='face';else if(dx>20)this.watchMode='face';else this.watchScroll=Math.max(0,this.watchScroll+(dy<0?1:-1));
        } else if(mode==='appSwitcher'){if(dy>18)this.watchSelected=Math.min(this.watchRecentApps().length-1,this.watchSelected+1);else if(dy< -18)this.watchSelected=Math.max(0,this.watchSelected-1);}
        else if(mode==='grid'||mode==='list'||mode==='dock')this.watchSelected=(this.watchSelected+(dy<0?5:-5)+this.watchApps.length)%this.watchApps.length;
        else if(mode==='app'){if(dx>20||dy>30)this.watchMode='grid';else this.watchScroll=Math.max(0,this.watchScroll+(dy<0?1:-1));}
      } else if(mode==='face'){
        if(duration>.55){this.watchMode='faceGallery';this.watchSelected=this.watchFace;}
        else if(y>H*.65){this.watchAppName='活动';this.watchMode='app';}
        else if(x<W*.32&&y<H*.35){this.watchAppName='天气';this.watchMode='app';}
        else if(x>W*.68&&y<H*.35){this.watchAppName='日历';this.watchMode='app';}
        else if(y>H*.4&&y<H*.68){this.watchAppName='心率';this.watchMode='app';}
      } else if(mode==='faceGallery'){
        const col=x>=W*.5?1:0,row=Math.max(0,Math.min(3,Math.round((y/H-.27)/.16))),idx=Math.max(0,Math.min(this.watchFaceCount()-1,row*2+col));
        this.watchFace=idx;this.watchSelected=idx;this.watchMode='face';
      } else if(mode==='grid'||mode==='list'||mode==='dock'){
        if(duration>.55){this.watchMode='appViewMenu';}
        else {
          const cols=mode==='grid'?5:1,cellW=W/cols,cellH=mode==='grid'?42:H/Math.max(5,this.watchApps.length);
          const row=Math.max(0,Math.round((y-H/2+this.watchScroll*42)/42+2));const col=Math.max(0,Math.min(4,Math.round((x-W/2-(row%2?23:0))/46+2)));const idx=mode==='grid'?Math.max(0,Math.min(this.watchApps.length-1,row*5+col)):Math.max(0,Math.min(this.watchApps.length-1,Math.floor((y+this.watchScroll*cellH)/cellH)));
          this.watchSelected=idx;this.watchAppName=this.watchApps[idx];this.watchMode='app';this.watchAnimT=this.t;
        }
      } else if(mode==='appViewMenu'){this.watchMode=y<H*.5?'grid':'list';this.watchSelected=0;this.watchScroll=0;}
      else if(mode==='app'&&duration>.55&&this.d.watchForceTouch){this.watchMode='forceTouch';this.watchAnimT=this.t;}
      else if(mode==='forceTouch'){this.watchMode='app';this.watchTapAction='context';}
      else if(mode==='appSwitcher'){const app=this.watchRecentApps()[this.watchSelected];if(app){this.watchAppName=app;this.watchMode='app';}}
      else if(['siri','applePay','emergency','siren'].includes(mode)){this.watchMode='face';}
      else if(mode==='app'){
        if(y<H*.18&&x<W*.38)this.watchMode='grid';
        else if(this.watchAppName==='训练'&&y>H*.72)this.watchWorkout=!this.watchWorkout;
        else if(this.watchAppName==='计时器'||this.watchAppName==='秒表')this.watchScroll++;
        else if(this.watchAppName==='音乐')this.watchScroll++;
        else if(this.watchAppName==='设置')this.watchScroll++;
        else if(this.watchAppName==='心率')this.watchScroll++;
      } else if(mode==='notifications'||mode==='control'||mode==='smartstack'||mode==='timeTravel'){
        if(y<H*.18)this.watchMode='face';
        else this.watchScroll++;
      }
      this.dirtyOff=true;this.lastDraw=-1;
    }
    drawAppleWatch(g) {
      const W=this.W,H=this.H,d=this.d,major=this.watchOSMajor(),now=new Date();
      const text=(str,x,y,size=13,color='#fff',weight=600,align='center')=>{g.fillStyle=color;g.font=F(weight,size);g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y);};
      const round=(x,y,w,h,r,c)=>{g.fillStyle=c;rr(g,x,y,w,h,r);g.fill();};
      const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
      const card=(x,y,w,h,c='#20242a')=>round(x,y,w,h,12,c);
      g.save();g.setTransform(S,0,0,S,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);
      const asleep=this.state==='sleep',savedWatchMode=this.watchMode;
      if(this.state==='off'||(asleep&&!d.watchAOD)){g.restore();return;}
      if(asleep)this.watchMode='face';
      if(this.state==='boot'){
        const p=.85+.15*Math.sin(this.t*2.8);g.globalAlpha=Math.max(.25,Math.min(1,(this.t-this.t0)/1.1));
        window.drawApple(g,W/2,H/2,Math.min(W,H)*.24*p,'#f7f7f7');g.restore();return;
      }
      if(d.watchAOD&&this.watchMode==='face'&&this.t-this.watchLastInteraction>8)g.globalAlpha=.34;
      if(['grid','app','control','notifications','smartstack','timeTravel','dock','faceGallery'].includes(this.watchMode)){
        const k=Math.max(0,Math.min(1,(this.t-this.watchAnimT)/.24));
        g.globalAlpha=.72+.28*k;g.translate(W/2,H/2);g.scale(.94+.06*k,.94+.06*k);g.translate(-W/2,-H/2);
      }
      const top=major>=10?22:18;
      const status=()=>{text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}),W*.15,top*.55,10,'#fff',600,'left');circle(W*.84,top*.55,2,'#fff');round(W*.88,top*.34,18,8,2,'rgba(255,255,255,.8)');round(W*.89,top*.48,Math.max(2,14*(this.d.watchBattery||.82)),4,1,'#fff');};
      const header=(title,sub='')=>{status();text(title,W/2,H*.14,Math.max(15,H*.052),'#fff',700);if(sub)text(sub,W/2,H*.205,10,'#aeb4bd',500);};
      const drawRings=(cx,cy,r,scale=1)=>{
        const rings=[['#ff375f',.92],['#30d158',.72],['#00c7ff',.52]];
        rings.forEach(([c,k],i)=>{g.strokeStyle='#292d33';g.lineWidth=Math.max(5,r*.12);g.beginPath();g.arc(cx,cy,r*k,-Math.PI/2,Math.PI*1.5);g.stroke();g.strokeStyle=c;g.lineCap='round';g.beginPath();g.arc(cx,cy,r*k,-Math.PI/2,-Math.PI/2+Math.PI*2*[.76,.61,.88][i]);g.stroke();});
      };
      if(this.watchMode==='face'){
        const f=this.watchFace%this.watchFaceCount(),cx=W/2,cy=H*.49,r=Math.min(W,H)*.35;
        if(f===0||f===4){
          const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,f===4?'#132d43':'#090d14');bg.addColorStop(1,f===4?'#386c85':'#252b36');g.fillStyle=bg;g.fillRect(0,0,W,H);
          if(f===4){for(let i=0;i<8;i++){g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;g.beginPath();g.arc(cx,cy,r*(.3+i*.1),0,Math.PI*2);g.stroke();}}
          status();text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}),cx,cy-8,H*.19,'#fff',300);
          text(now.toLocaleDateString('zh-CN',{month:'short',day:'numeric',weekday:'short'}),cx,cy+H*.105,12,'#fff',500);
          if(f===4){text('海拔  126 m',cx,cy+H*.23,10,'#c8d8e5',500);}
          else {text('星期 '+['日','一','二','三','四','五','六'][now.getDay()],cx,cy+H*.23,10,'#dce1e8',500);}
        } else if(f===1){
          const bg=g.createRadialGradient(cx,cy,4,cx,cy,r*1.5);bg.addColorStop(0,'#edb46e');bg.addColorStop(.55,'#9d5264');bg.addColorStop(1,'#17243b');g.fillStyle=bg;g.fillRect(0,0,W,H);status();
          text(now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:false}),cx,cy-3,H*.17,'#fff',300);
          text(now.toLocaleDateString('zh-CN',{month:'long',day:'numeric'}),cx,cy+H*.11,11,'#fff',500);
        } else if(f===2){
          g.fillStyle='#050608';g.fillRect(0,0,W,H);status();drawRings(cx,cy,r*.84);
          text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}),cx,cy,Math.max(20,H*.16),'#fff',600);
          text('活动记录',cx,cy+r*.95,10,'#aeb4bd',500);
        } else if(f===3){
          g.fillStyle='#000';g.fillRect(0,0,W,H);status();
          const hr=(now.getHours()%12+now.getMinutes()/60)*Math.PI/6-Math.PI/2,min=(now.getMinutes()+now.getSeconds()/60)*Math.PI/30-Math.PI/2,sec=now.getSeconds()*Math.PI/30-Math.PI/2;
          g.strokeStyle='#fff';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(hr)*r*.45,cy+Math.sin(hr)*r*.45);g.stroke();
          g.lineWidth=2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(min)*r*.7,cy+Math.sin(min)*r*.7);g.stroke();
          g.strokeStyle='#ff453a';g.lineWidth=1;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(sec)*r*.82,cy+Math.sin(sec)*r*.82);g.stroke();circle(cx,cy,3,'#fff');
          for(let i=0;i<60;i++){const a=i*Math.PI/30-Math.PI/2;circle(cx+Math.cos(a)*r*.9,cy+Math.sin(a)*r*.9,i%5===0?1.6:.7,i%5===0?'#fff':'#777');}
        } else if(f===5){
          g.fillStyle='#06080c';g.fillRect(0,0,W,H);status();text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}),cx,cy-25,H*.18,'#fff',300);
          drawRings(cx,cy+H*.13,r*.44);text('活动 · 心率 · 天气',cx,H*.87,9,'#b9c0ca',500);
        } else if(f===6&&d.watchUltra){
          g.fillStyle='#05080b';g.fillRect(0,0,W,H);status();
          g.strokeStyle='#aab4be';g.lineWidth=1.2;g.beginPath();g.arc(cx,cy,r*.82,0,Math.PI*2);g.stroke();
          for(let i=0;i<60;i++){const a=i*Math.PI/30-Math.PI/2;const ri=r*(i%5===0?.72:.77);g.strokeStyle=i%5===0?'#fff':'#78818b';g.lineWidth=i%5===0?1.5:.6;g.beginPath();g.moveTo(cx+Math.cos(a)*ri,cy+Math.sin(a)*ri);g.lineTo(cx+Math.cos(a)*r*.82,cy+Math.sin(a)*r*.82);g.stroke();}
          g.fillStyle='#ff9f0a';g.beginPath();g.moveTo(cx,cy-r*.63);g.lineTo(cx-5,cy+7);g.lineTo(cx+5,cy+7);g.closePath();g.fill();
          text('N',cx,cy-r*.94,11,'#ff9f0a',700);text('海拔 126 m',cx,cy+r*.45,10,'#dce1e8',500);text('航向 '+String(now.getMinutes()*6).padStart(3,'0')+'°',cx,cy+r*.68,10,'#aeb4bd',500);
        } else if(f===6){
          g.fillStyle='#17212c';g.fillRect(0,0,W,H);status();
          text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}),cx,cy-10,H*.18,'#fff',300);
          const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
          roman.forEach((v,i)=>{const a=i*Math.PI/6-Math.PI/2;text(v,cx+Math.cos(a)*r*.72,cy+Math.sin(a)*r*.72,9,'#e5e9ef',500);});
          text(now.toLocaleDateString('zh-CN',{month:'short',day:'numeric'}),cx,cy+r*.98,10,'#aeb4bd',500);
        } else {
          g.fillStyle='#08121d';g.fillRect(0,0,W,H);status();
          text(now.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',hour12:false}),cx,cy-r*.35,H*.17,'#fff',300);
          g.strokeStyle='#6ca5c9';g.lineWidth=2;g.beginPath();g.arc(cx,cy+r*.25,r*.56,0,Math.PI*2);g.stroke();
          for(let i=0;i<12;i++){const a=i*Math.PI/6-Math.PI/2;text(String(i===0?12:i),cx+Math.cos(a)*r*.56,cy+r*.25+Math.sin(a)*r*.56,8,'#dce9f4',500);}
          text('世界时钟',cx,cy+r*.96,10,'#b9c0ca',500);
        }
        // complications and subtle always-on edge glow
        if(major>=5){circle(W*.18,H*.2,3,'#ff9f0a');circle(W*.82,H*.2,3,'#30d158');}
      } else if(this.watchMode==='grid'){
        status();g.fillStyle='#05070a';g.fillRect(0,0,W,H);
        const names=this.watchApps,cols=5,cellH=42,cellW=46,rad=15;
        const styles={'活动':['#ff375f','◉'],'训练':['#30d158','⌁'],'心率':['#ff453a','♥'],'信息':['#30d158','●'],'电话':['#30d158','☎'],'邮件':['#0a84ff','✉'],'日历':['#fff',String(now.getDate())],'天气':['#64d2ff','☀'],'地图':['#34c759','➤'],'照片':['#fff','✿'],'音乐':['#fa9f42','♫'],'相机遥控器':['#555b64','◎'],'遥控器':['#5e5ce6','⌁'],'股票':['#30d158','⌁'],'钱包':['#30343b','▰'],'闹钟':['#5e5ce6','◷'],'世界时钟':['#0a84ff','◷'],'计时器':['#0a84ff','◴'],'秒表':['#0a84ff','◷'],'设置':['#8e8e93','⚙'],'家庭':['#ff9f0a','⌂'],'呼吸':['#5e5ce6','◉'],'播客':['#bf5af2','◉'],'对讲机':['#30d158','▣'],'心电图':['#ff453a','⌁'],'噪声':['#64d2ff','◖'],'App Store':['#0a84ff','A'],'计算器':['#8e8e93','＋'],'语音备忘录':['#ff453a','▥'],'睡眠':['#5e5ce6','☾'],'Memoji':['#ff9f0a','☺'],'手洗':['#64d2ff','✋'],'快捷指令':['#5e5ce6','⌘'],'血氧':['#ff453a','♥'],'正念':['#30d158','◎'],'联系人':['#0a84ff','●'],'查找设备':['#30d158','⌖'],'药物':['#ff9f0a','✚'],'指南针':['#ff453a','➤'],'深度计':['#64d2ff','↓'],'翻译':['#0a84ff','文'],'潮汐':['#64d2ff','≋'],'生命体征':['#ff375f','♥'],'睡眠评分':['#5e5ce6','Z'],'健康准备度':['#30d158','✓'],'卫星通信':['#0a84ff','✳']};
        names.forEach((name,i)=>{const col=i%cols,row=Math.floor(i/cols),cx=W/2+(col-2)*cellW+(row%2?23:0),cy=H/2+(row-2)*cellH-this.watchScroll*cellH;
          if(cx<8||cx>W-8||cy<top+8||cy>H-8)return;
          const [color,glyph]=styles[name]||['#5e5ce6','●'],distance=Math.hypot(cx-W/2,cy-H/2),r=rad*(i===this.watchSelected?1.3:Math.max(.78,1-distance/Math.max(W,H)*.22));
          if(i===this.watchSelected){g.shadowColor='rgba(255,255,255,.65)';g.shadowBlur=9;}
          circle(cx,cy,r,color);g.shadowBlur=0;text(glyph,cx,cy,r*.88,name==='日历'?9:r*.92,name==='日历'?'#ff3b30':'#fff',700);
        });
        const selected=names[this.watchSelected];if(selected)text(selected,W/2,H*.91,10,'#d0d4da',600);
        text('应用',W/2,H*.91,10,'#d0d4da',500);
      } else if(this.watchMode==='list'){
        status();header('应用');const start=Math.max(0,this.watchSelected-2);
        for(let i=start;i<Math.min(this.watchApps.length,start+5);i++){
          const yy=H*(.25+(i-start)*.135);card(W*.08,yy,W*.84,H*.115,i===this.watchSelected?'#394653':'#20242a');
          circle(W*.2,yy+H*.057,9,['#ff375f','#30d158','#0a84ff','#ff9f0a'][i%4]);
          text(this.watchApps[i],W*.34,yy+H*.057,11,'#fff',550,'left');
        }
      } else if(this.watchMode==='appViewMenu'){
        header('应用视图');card(W*.1,H*.3,W*.8,H*.2,'#27384b');text('网格视图',W*.5,H*.4,14,'#fff',650);
        card(W*.1,H*.56,W*.8,H*.2,'#20242a');text('列表视图',W*.5,H*.66,14,'#fff',650);text('轻点选择',W*.5,H*.84,9,'#aeb4bd',500);
      } else if(this.watchMode==='forceTouch'){
        header('快捷操作');text(this.watchAppName,W/2,H*.32,14,'#fff',600);
        ['新建','更换视图','设置'].forEach((v,i)=>{const yy=H*(.43+i*.14);card(W*.1,yy,W*.8,H*.11);text(v,W*.5,yy+H*.055,11,'#fff',550);});
      } else if(this.watchMode==='app'){
        const intro=ease((this.t-this.watchAnimT)/.24);g.save();g.globalAlpha=intro;g.translate(W/2*(1-intro),H/2*(1-intro));g.translate(-W/2,-H/2);g.scale(.88+.12*intro,.88+.12*intro);
        g.fillStyle='#05070a';g.fillRect(0,0,W,H);status();
        const app=this.watchAppName;header(app);
        const accent=app==='活动'?'#ff375f':app==='心率'?'#ff453a':app==='训练'?'#30d158':'#0a84ff';
        if(app==='活动'){drawRings(W/2,H*.49,Math.min(W,H)*.28);text('活动圆环',W/2,H*.78,12,'#fff',600);text('移动  428/500 千卡',W/2,H*.84,9,'#aeb4bd',500);}
        else if(app==='心率'){text('♥',W/2,H*.39,H*.2,'#ff453a',700);text('72',W/2,H*.57,H*.18,'#fff',300);text('次/分钟',W/2,H*.66,11,'#aeb4bd',500);g.strokeStyle='#ff453a';g.lineWidth=2;g.beginPath();for(let i=0;i<W;i+=2){const yy=H*.78+Math.sin(i*.08)*Math.sin(i*.019)*8; if(i===0)g.moveTo(i,yy);else g.lineTo(i,yy);}g.stroke();}
        else if(app==='训练'){text(this.watchWorkout?'户外跑步':'选择体能训练',W/2,H*.34,14);text(this.watchWorkout?'00:12:48':'户外跑步',W/2,H*.52,23,'#fff',300);text(this.watchWorkout?'1.24 公里':'室内步行',W/2,H*.62,12,'#aeb4bd',500);card(W*.18,H*.76,W*.64,36,accent);text(this.watchWorkout?'结束训练':'开始',W/2,H*.76+18,13);}
        else if(app==='天气'){text('☀',W/2,H*.39,H*.19,'#ffd60a',700);text('24°',W/2,H*.58,H*.18,'#fff',300);text('晴朗 · 最高 27°',W/2,H*.69,11,'#aeb4bd',500);}
        else if(app==='计时器'||app==='秒表'){text('00:05:00',W/2,H*.48,H*.14,'#fff',300);card(W*.13,H*.69,W*.32,40,'#30d158');card(W*.55,H*.69,W*.32,40,'#ff453a');text('开始',W*.29,H*.69+20,12);text('重置',W*.71,H*.69+20,12);}
        else if(app==='音乐'){text('♫',W/2,H*.38,H*.22,'#fa9f42',700);text(this.playing?'正在播放':'已暂停',W/2,H*.59,14);text('歌曲 · 艺术家',W/2,H*.67,10,'#aeb4bd',500);text('◀       ▶       ▶',W/2,H*.81,16);}
        else if(app==='信息'||app==='电话'){text(app==='信息'?'最近对话':'个人收藏',W/2,H*.38,14);for(let i=0;i<3;i++){card(W*.08,H*(.48+i*.13),W*.84,38);circle(W*.19,H*(.48+i*.13)+19,11,['#30d158','#0a84ff','#ff9f0a'][i]);text(['家人','朋友','工作'][i],W*.31,H*(.48+i*.13)+19,11,'#fff',500,'left');}}
        else if(app==='日历'){text(now.toLocaleDateString('zh-CN',{month:'long'}),W/2,H*.36,14);text(now.getDate(),W/2,H*.56,H*.22,'#fff',300);text(now.toLocaleDateString('zh-CN',{weekday:'long'}),W/2,H*.69,11,'#aeb4bd',500);}
        else if(app==='生命体征'||app==='睡眠评分'||app==='健康准备度'){text(app==='生命体征'?'生命体征摘要':app,W/2,H*.35,13,'#fff',600);const vals=app==='生命体征'?['心率 72','呼吸 15','腕温 +0.1°']:app==='睡眠评分'?['睡眠 7小时 42分','评分 86','规律性 良好']:['准备度 82','恢复 良好','建议 轻松训练'];vals.forEach((v,i)=>{card(W*.1,H*(.46+i*.12),W*.8,34);text(v,W*.5,H*(.46+i*.12)+17,11,i===0?'#30d158':'#fff',550);});}
        else if(app==='卫星通信'){text('卫星',W/2,H*.4,28,'#64d2ff',700);text('连接演示',W/2,H*.55,12,'#fff',600);text('此模拟不会发送真实消息',W/2,H*.68,9,'#aeb4bd',500);}
        else if(app==='心电图'||app==='血氧'){
          text(app==='心电图'?'心电图':'血氧',W/2,H*.34,13,'#fff',600);
          text(app==='心电图'?'窦性心律':'98%',W/2,H*.51,app==='心电图'?18:28,app==='心电图'?'#30d158':'#fff',500);
          text(app==='心电图'?'最新记录 · 现在':'血氧饱和度',W/2,H*.63,9,'#aeb4bd',500);
          g.strokeStyle=app==='心电图'?'#30d158':'#64d2ff';g.lineWidth=2;g.beginPath();
          for(let x=6;x<W-6;x+=2){const wave=Math.sin(x*.09+this.t*2)*2+(Math.sin(x*.21+this.t)*((x%44)<5?10:1));const y=H*.78+wave;if(x===6)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
        }
        else if(app==='噪声'){
          const db=58+Math.round(Math.sin(this.t*1.2)*5),r=Math.min(W,H)*.28;
          g.strokeStyle='#333943';g.lineWidth=9;g.beginPath();g.arc(W/2,H*.52,r,Math.PI*.78,Math.PI*2.22);g.stroke();
          g.strokeStyle=db>75?'#ff453a':'#30d158';g.beginPath();g.arc(W/2,H*.52,r,Math.PI*.78,Math.PI*(.78+1.44*(db/100)));g.stroke();
          text(String(db),W/2,H*.51,27,'#fff',300);text('分贝 dB',W/2,H*.64,10,'#aeb4bd',500);
        }
        else if(app==='正念'||app==='呼吸'){
          const phase=.5+.5*Math.sin(this.t*1.15),r=Math.min(W,H)*(.13+.13*phase);
          const glow=g.createRadialGradient(W/2,H*.52,2,W/2,H*.52,r*1.8);glow.addColorStop(0,'rgba(100,210,255,.55)');glow.addColorStop(1,'rgba(94,92,230,0)');
          g.fillStyle=glow;g.beginPath();g.arc(W/2,H*.52,r*1.8,0,Math.PI*2);g.fill();circle(W/2,H*.52,r,'#5e5ce6');
          text(phase>.5?'吸气':'呼气',W/2,H*.52,13,'#fff',600);text('保持平静',W/2,H*.78,10,'#aeb4bd',500);
        }
        else if(app==='睡眠'){
          text('☾',W/2,H*.39,38,'#b6a5ff',600);text('睡眠计划',W/2,H*.55,13,'#fff',600);text('目标 8 小时',W/2,H*.66,11,'#aeb4bd',500);
          card(W*.12,H*.76,W*.76,8, '#30343b');round(W*.12,H*.76,W*.76*.78,8,4,'#8b7cf6');
        }
        else if(app==='计算器'){
          text(this.watchCalc||'0',W*.88,H*.32,27,'#fff',300,'right');
          const keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];
          keys.forEach((k,i)=>{const x=W*(.19+(i%4)*.21),y=H*(.48+Math.floor(i/4)*.105);circle(x,y,Math.min(W,H)*.075,['÷','×','−','+','='].includes(k)?'#ff9f0a':'#333943');text(k,x,y,12,'#fff',600);});
        }
        else if(app==='语音备忘录'){
          circle(W/2,H*.43,23,'#ff453a');text('●',W/2,H*.43,18,'#fff',700);
          g.strokeStyle='#ff6b72';g.lineWidth=2;g.beginPath();for(let x=6;x<W-6;x+=3){const y=H*.68+Math.sin(x*.17+this.t*4)*Math.abs(Math.sin(x*.04))*13;if(x===6)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
          text('录音',W/2,H*.83,10,'#aeb4bd',500);
        }
        else if(app==='播客'){
          circle(W/2,H*.43,Math.min(W,H)*.18,'#bf5af2');text('◉',W/2,H*.43,31,'#fff',700);text('正在收听',W/2,H*.67,12,'#fff',600);text('节目 · 最新一集',W/2,H*.76,9,'#aeb4bd',500);
        }
        else if(app==='App Store'){
          text('A',W/2,H*.42,40,'#64d2ff',700);text('探索 Apple Watch App',W/2,H*.59,11,'#fff',600);card(W*.12,H*.7,W*.76,38,'#202c40');text('精选 · 分类 · 搜索',W/2,H*.7+19,10,'#fff',500);
        }
        else if(app==='家庭'){
          text('⌂',W/2,H*.4,34,'#ff9f0a',700);['客厅灯','卧室','空调'].forEach((v,i)=>{card(W*.1,H*(.55+i*.1),W*.8,30);text(v,W*.2,H*(.55+i*.1)+15,10,'#fff',500,'left');});
        }
        else if(app==='查找设备'){
          circle(W/2,H*.45,Math.min(W,H)*.22,'#123d2c');text('⌖',W/2,H*.45,30,'#30d158',700);text('设备在附近',W/2,H*.7,11,'#fff',600);
        }
        else if(app==='药物'){
          text('药物记录',W/2,H*.35,13,'#fff',600);card(W*.1,H*.47,W*.8,42,'#293342');text('维生素 · 已记录',W*.5,H*.47+21,10,'#fff',500);card(W*.1,H*.63,W*.8,42,'#293342');text('下一次 · 20:00',W*.5,H*.63+21,10,'#aeb4bd',500);
        }
        else if(app==='翻译'){
          text('你好',W/2,H*.4,24,'#fff',500);text('Hello',W/2,H*.56,20,'#64d2ff',500);text('普通话  →  English',W/2,H*.72,9,'#aeb4bd',500);
        }
        else if(app==='潮汐'){
          const waveY=H*.58+Math.sin(this.t*1.6)*5;g.fillStyle='#0a84ff';g.beginPath();g.moveTo(0,waveY);for(let x=0;x<=W;x+=3)g.lineTo(x,waveY+Math.sin(x*.055+this.t*1.5)*8);g.lineTo(W,H);g.lineTo(0,H);g.closePath();g.fill();text('涨潮',W/2,H*.35,16,'#fff',600);text('水位 1.2 m',W/2,H*.79,10,'#fff',500);
        }
        else if(app==='联系人'||app==='邮件'){
          const rows=app==='邮件'?['来自家人','会议提醒','订单通知']:['家人','朋友','工作联系人'];
          rows.forEach((v,i)=>{card(W*.08,H*(.35+i*.14),W*.84,42);circle(W*.2,H*(.35+i*.14)+21,12,['#30d158','#0a84ff','#ff9f0a'][i]);text(v,W*.34,H*(.35+i*.14)+21,10,'#fff',500,'left');});
        }
        else if(app==='对讲机'){
          circle(W/2,H*.48,Math.min(W,H)*.2,'#30d158');text('◖',W/2,H*.48,28,'#fff',700);text('按住以通话',W/2,H*.75,11,'#fff',500);
        }
        else if(app==='指南针'||app==='深度计'){circle(W/2,H*.52,Math.min(W,H)*.28,'#101d2a');g.strokeStyle='#d8e3ed';g.lineWidth=1.5;g.beginPath();g.arc(W/2,H*.52,Math.min(W,H)*.24,0,Math.PI*2);g.stroke();text(app==='指南针'?'N':'0.0 m',W/2,H*.52,24,'#fff',300);text(app==='指南针'?'北 · 0°':'当前深度',W/2,H*.72,10,'#aeb4bd',500);}
        else {const lines=app==='设置'?['蓝牙','Wi‑Fi','显示与亮度','声音与触感','密码','通用']:app==='睡眠'?['睡眠计划','睡眠阶段','闹钟']:app==='正念'?['反思','呼吸','状态']:['最近项目','全部项目','设置'];lines.forEach((v,i)=>{card(W*.08,H*(.32+i*.105),W*.84,32);text(v,W*.17,H*(.32+i*.105)+16,11,'#fff',500,'left');});}
        text('‹',W*.12,H*.14,23,'#0a84ff',500);g.restore();
      } else if(this.watchMode==='control'){
        header('控制中心');const tiles=[['◉','Wi‑Fi'],['◌','蜂窝'],['⌁','查找 iPhone'],['☾','专注模式'],['◖','静音'],['◷','手电筒'],['ϟ','电量'],['水','排水锁']];
        tiles.forEach((a,i)=>{const x=W*(.25+(i%2)*.5),y=H*(.32+Math.floor(i/2)*.14);circle(x,y,17,i===6?'#30d158':'#343a43');text(a[0],x,y,15,'#fff',700);text(a[1],x,y+25,8,'#d6d9de',500);});
      } else if(this.watchMode==='notifications'){
        header('通知中心');for(let i=0;i<3;i++){card(W*.07,H*(.27+i*.2),W*.86,H*.16);text(['信息','活动','日历'][i],W*.16,H*(.3+i*.2),10,'#aeb4bd',600,'left');text(['收到一条新消息','今天的活动进度','下一个日程即将开始'][i],W*.16,H*(.36+i*.2),11,'#fff',500,'left');}
      } else if(this.watchMode==='smartstack'||this.watchMode==='timeTravel'){
        header(major>=10?'智能叠放':'时间旅行');const cards=[['天气','24° · 晴朗','#ff9f0a'],['日历','下一项：会议','#0a84ff'],['活动','移动目标 85%','#ff375f'],['音乐','正在播放','#30d158']];
        cards.forEach((a,i)=>{const yy=H*(.27+i*.17)-this.watchScroll*8;card(W*.08,yy,W*.84,H*.14);text(a[0],W*.17,yy+H*.045,10,a[2],700,'left');text(a[1],W*.17,yy+H*.09,12,'#fff',600,'left');});
      } else if(this.watchMode==='dock'||this.watchMode==='list'){
        header('最近使用');this.watchApps.slice(0,5).forEach((a,i)=>{card(W*.08,H*(.28+i*.13),W*.84,38);text(a,W*.2,H*(.28+i*.13)+19,12,'#fff',500,'left');});
      } else if(this.watchMode==='appSwitcher'){
        header('最近使用');const recent=this.watchRecentApps();
        recent.slice(0,3).forEach((name,i)=>{const yy=H*(.27+i*.2);card(W*.12,yy,W*.76,H*.17,i===this.watchSelected?'#394553':'#20242a');text(name,W*.5,yy+H*.055,13,'#fff',650);text('轻点以继续',W*.5,yy+H*.11,9,'#aeb4bd',500);});
      } else if(this.watchMode==='siri'){
        status();const pulse=.5+.5*Math.sin(this.t*4);text('Siri',W/2,H*.27,20,'#fff',650);
        const grad=g.createLinearGradient(0,H*.55,W,H*.55);grad.addColorStop(0,'#5e5ce6');grad.addColorStop(.5,'#64d2ff');grad.addColorStop(1,'#bf5af2');
        g.strokeStyle=grad;g.lineWidth=3;g.lineCap='round';g.beginPath();
        for(let x=8;x<W-8;x+=3){const y=H*.57+Math.sin(x*.09+this.t*5)*((5+18*pulse)*Math.sin(Math.PI*x/W));if(x===8)g.moveTo(x,y);else g.lineTo(x,y);}g.stroke();
        text('我能帮你做什么？',W/2,H*.76,11,'#dce1e8',500);
      } else if(this.watchMode==='applePay'){
        header('钱包');card(W*.08,H*.3,W*.84,H*.38,'#183c67');text('Apple Pay',W*.5,H*.42,19,'#fff',700);text('银行卡',W*.5,H*.54,11,'#dce7f5',500);text('靠近读卡器以付款',W*.5,H*.76,10,'#aeb4bd',500);
      } else if(this.watchMode==='emergency'){
        header('SOS 紧急联络');card(W*.1,H*.32,W*.8,H*.16,'#b51f2d');text('紧急 SOS',W*.5,H*.4,14,'#fff',700);card(W*.1,H*.54,W*.8,H*.16,'#30343b');text('医疗急救卡',W*.5,H*.62,12,'#fff',600);text('长按侧边按钮可取消',W*.5,H*.82,9,'#aeb4bd',500);
      } else if(this.watchMode==='siren'){
        const flash=Math.sin(this.t*13)>0;g.fillStyle=flash?'#ff3b30':'#07090c';g.fillRect(0,0,W,H);text('警笛',W/2,H*.38,22,'#fff',700);text('Apple Watch Ultra',W/2,H*.53,10,'#fff',500);text('轻点屏幕停止',W/2,H*.72,10,'#fff',500);
      } else if(this.watchMode==='faceGallery'){
        header('表盘图库');for(let i=0;i<this.watchFaceCount();i++){const x=W*(.2+(i%2)*.6),y=H*(.27+Math.floor(i/2)*.16);card(x-34,y-22,68,44,['#111','#26445d','#552d47','#17191c','#142f3e','#23202e','#111b21','#08121d'][i]);text(['模块','照片','活动','模拟','太阳','模块化',this.d.watchUltra?'航点':'都市','世界时钟'][i],x,y+28,9,'#fff',500);if(i===this.watchFace){g.strokeStyle='#fff';g.lineWidth=1.5;rr(g,x-37,y-25,74,50,10);g.stroke();}}
        text('轻点选择表盘',W/2,H*.94,10,'#b9c0ca',500);
      }
      if(this.watchHapticPulse>0&&this.t-this.watchHapticPulse<.24){
        const k=clamp(1-(this.t-this.watchHapticPulse)/.24,0,1);
        g.strokeStyle='rgba(255,255,255,'+(.38*k)+')';g.lineWidth=1.4;g.beginPath();g.arc(W/2,H*.52,Math.min(W,H)*(.12+.22*(1-k)),0,Math.PI*2);g.stroke();
      }
      if(asleep){this.watchMode=savedWatchMode;g.fillStyle='rgba(0,0,0,.76)';g.fillRect(0,0,W,H);}
      g.restore();
    }

    drawIpodFirmware(g) {
      const W=this.W,H=this.H,d=this.d;
      g.save(); g.setTransform(S,0,0,S,0,0);
      const nano7=d.ipodType==='nano'&&d.generation===7;
      const nano6=d.ipodType==='nano'&&d.generation===6;
      const color=d.colors?.[0]?.back||'#aab3bd';
      const dark=nano6||nano7;
      if(this.state==='off'||this.state==='sleep'){g.fillStyle='#050608';g.fillRect(0,0,W,H);g.restore();return;}
      if(this.state==='boot'){g.fillStyle=nano7?color:'#111';g.fillRect(0,0,W,H);window.drawApple(g,W/2,H/2,Math.min(W,H)*.28,nano7?'#fff':'#f5f5f5');g.restore();return;}
      if(d.noScreen){g.fillStyle='#101216';g.fillRect(0,0,W,H);g.restore();return;}
      if(nano7){
        const pages=[['Music','Videos','Fitness','Podcasts','Photos','Radio'],['Clock','Settings','Audiobooks']];
        const icons={'Music':['♫','#ed9b37'],'Videos':['▤','#428fd0'],'Fitness':['⌁','#df4654'],'Podcasts':['◉','#8b5cc7'],'Photos':['▧','#399bd4'],'Radio':['⌁','#344e78'],'Clock':['◷','#4d91ce'],'Settings':['⚙','#8b929b'],'Audiobooks':['▤','#c58d52']};
        const labels={'Music':'音乐','Videos':'视频','Fitness':'健身','Podcasts':'播客','Photos':'照片','Radio':'收音机','Clock':'时钟','Settings':'设置','Audiobooks':'有声读物'};
        const rounded=(x,y,w,h,r,fill)=>{g.fillStyle=fill;rr(g,x,y,w,h,r);g.fill();};
        const top=20;
        if(!this.ipodApp){
          const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#8ea1b4');bg.addColorStop(.48,'#c1cbd4');bg.addColorStop(1,'#71869b');g.fillStyle=bg;g.fillRect(0,0,W,H);
          g.fillStyle='rgba(255,255,255,.92)';g.textAlign='left';g.textBaseline='middle';g.font=F(600,Math.max(9,H*.027));g.fillText('9:41',10,11);
          g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=1.2;rr(g,W-22,6,13,7,1.5);g.stroke();g.fillStyle='#fff';rr(g,W-20,8,9,3,1);g.fill();g.fillRect(W-8,8,1.8,3);
          const items=pages[this.ipodPage];
          items.forEach((name,i)=>{
            const col=i%2,row=Math.floor(i/2),cx=W*(col+.5),cy=H*.17+row*H*.29,r=Math.min(W*.19,H*.075);
            g.save();g.shadowColor='rgba(0,0,0,.22)';g.shadowBlur=4;g.fillStyle=icons[name][1];g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill();g.restore();
            g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=F(700,Math.max(18,r*.95));g.fillText(icons[name][0],cx,cy+1);
            g.fillStyle='#fff';g.font=F(500,Math.max(10,H*.035));g.fillText(labels[name],cx,cy+r+H*.045);
          });
          g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(W/2-5,H-12,2.2,0,7);g.fill();g.beginPath();g.arc(W/2+5,H-12,2.2,0,7);g.fill();
          g.fillStyle='#fff';g.beginPath();g.arc(W/2+(this.ipodPage?5:-5),H-12,2.2,0,7);g.fill();
        } else {
          g.fillStyle='#f7f7f7';g.fillRect(0,0,W,H);
          g.fillStyle='#222';g.font=F(600,Math.max(12,H*.038));g.textAlign='left';g.textBaseline='middle';
          g.fillText(this.ipodApp,12,top+14);
          g.strokeStyle='#d7d7d7';g.beginPath();g.moveTo(0,top+30);g.lineTo(W,top+30);g.stroke();
          if(this.ipodApp==='Music' || this.ipodApp==='Now Playing'){
            if(this.ipodNowPlaying || this.ipodApp==='Now Playing'){
              const art=Math.min(W*.66,H*.32),ax=(W-art)/2,ay=H*.18;
              const grad=g.createLinearGradient(ax,ay,ax+art,ay+art);grad.addColorStop(0,'#f2a35c');grad.addColorStop(.5,'#db5d58');grad.addColorStop(1,'#543f70');
              rounded(ax,ay,art,art,5,grad);g.fillStyle='rgba(255,255,255,.75)';g.font=F(700,art*.22);g.textAlign='center';g.fillText('♫',W/2,ay+art*.56);
              g.fillStyle='#222';g.font=F(600,Math.max(12,H*.045));g.fillText('歌曲名称',W/2,ay+art+28);
              g.fillStyle='#777';g.font=F(400,Math.max(10,H*.033));g.fillText('艺术家 · 专辑',W/2,ay+art+48);
              g.fillStyle='#aaa';rounded(W*.12,H*.82,W*.76,3,2,'#ddd');rounded(W*.12,H*.82,W*.34,3,2,'#777');
              g.fillStyle='#555';g.font=F(500,Math.max(10,H*.035));g.fillText('◀      ❚❚      ▶',W/2,H*.91);
            } else {
              const rows=['播放列表','艺术家','专辑','歌曲','流派','作曲者'];
              rows.forEach((v,i)=>{const y=top+34+i*H*.115;g.fillStyle='#222';g.font=F(500,Math.max(11,H*.04));g.textAlign='left';g.fillText(v,12,y+H*.055);g.fillStyle='#aaa';g.textAlign='right';g.fillText('›',W-12,y+H*.055);g.strokeStyle='#ddd';g.beginPath();g.moveTo(10,y+H*.09);g.lineTo(W-10,y+H*.09);g.stroke();});
            }
          } else {
            const content= this.ipodApp==='Videos'?['电影','音乐视频','电视节目']:this.ipodApp==='Fitness'?['步数','距离','时间','卡路里']:this.ipodApp==='Radio'?['FM 收音机','电台列表','最近收听']:this.ipodApp==='Photos'?['照片图库','相簿']:this.ipodApp==='Podcasts'?['所有播客','未播放']:this.ipodApp==='Clock'?['表盘','秒表','计时器']:this.ipodApp==='Settings'?['通用','音乐','亮度','墙纸','日期与时间']:['有声读物'];
            content.forEach((v,i)=>{const y=top+36+i*H*.105;g.fillStyle='#222';g.font=F(500,Math.max(11,H*.04));g.textAlign='left';g.fillText(v,12,y+H*.05);g.fillStyle='#aaa';g.textAlign='right';g.fillText('›',W-12,y+H*.05);g.strokeStyle='#ddd';g.beginPath();g.moveTo(10,y+H*.085);g.lineTo(W-10,y+H*.085);g.stroke();});
          }
        }
        g.restore();return;
      }
      if(nano6){
        g.fillStyle='#17191d';g.fillRect(0,0,W,H);
        const apps=['♫','◷','⚙','♥','◉','▣'];
        apps.forEach((v,i)=>{const col=i%3,row=Math.floor(i/3),cx=W*(col+.5),cy=H*(row+.5),r=Math.min(W,H)*.19;g.fillStyle=['#e9a33d','#54a5d8','#8e9298','#dc5277','#8d65ca','#4ab58b'][i];g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=F(700,r);g.fillText(v,cx,cy);});
        g.restore();return;
      }
      const classic=d.ipodType==='classic',mono=classic&&d.generation<=2;
      const bg=mono?'#d7dfc5':'#f5f5f5',fg=mono?'#25301c':'#202020',blue=mono?'#657b4f':'#2867a5';
      if(classic&&this.ipodApp==='Cover Flow'){
        g.fillStyle='#101114';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font=F(700,Math.max(10,H*.075));g.textAlign='left';g.fillText('Cover Flow',8,16);
        const artW=W*.46,artH=H*.56,cy=H*.52;
        const covers=[['#b54b36','#e9b56d','CITY'],['#244c76','#7ca4c7','NIGHT'],['#6d416d','#d58ba5','LIVE']];
        covers.forEach((_,i)=>{const a=covers[(this.ipodSelected+i+2)%covers.length],x=W/2+(i-1)*W*.48-artW/2,grad=g.createLinearGradient(x,cy-artH/2,x+artW,cy+artH/2);grad.addColorStop(0,a[0]);grad.addColorStop(1,a[1]);g.fillStyle=grad;rr(g,x,cy-artH/2,artW,artH,3);g.fill();g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,cy+artH*.18,artW,artH*.32);g.fillStyle='#fff';g.font=F(700,Math.max(8,artW*.13));g.textAlign='center';g.fillText(a[2],x+artW/2,cy+artH*.34);});
        g.fillStyle='#fff';g.textAlign='center';g.font=F(600,Math.max(9,H*.045));g.fillText('选择专辑 · 按下中央按钮',W/2,H*.91);g.restore();return;
      }
      if(classic&&this.ipodApp==='Album'){
        g.fillStyle='#f5f5f5';g.fillRect(0,0,W,H);g.fillStyle='#222';g.font=F(700,Math.max(10,H*.07));g.textAlign='left';g.fillText('专辑',8,18);['歌曲 1','歌曲 2','歌曲 3','全部播放'].forEach((v,i)=>{const y=H*.24+i*H*.17;if(i===this.ipodSelected){g.fillStyle='#2867a5';g.fillRect(0,y-12,W,H*.15);}g.fillStyle=i===this.ipodSelected?'#fff':'#222';g.font=F(500,Math.max(9,H*.05));g.fillText(v,10,y);});g.restore();return;
      }
      if(classic&&this.ipodApp==='Now Playing'){
        g.fillStyle='#111';g.fillRect(0,0,W,H);const art=Math.min(W*.48,H*.38),x=(W-art)/2,y=H*.18;const grad=g.createLinearGradient(x,y,x+art,y+art);grad.addColorStop(0,'#e4a35b');grad.addColorStop(.55,'#b65355');grad.addColorStop(1,'#303c67');rr(g,x,y,art,art,3);g.fillStyle=grad;g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(700,art*.22);g.fillText('♫',W/2,y+art*.58);g.font=F(600,Math.max(9,H*.045));g.fillText('歌曲名称',W/2,y+art+22);g.font=F(400,Math.max(8,H*.035));g.fillText('艺术家 · 专辑',W/2,y+art+39);g.fillText(this.playing?'▶ 正在播放':'Ⅱ 已暂停',W/2,H*.91);g.restore();return;
      }
      g.fillStyle=bg;g.fillRect(0,0,W,H);
      const bar=Math.max(16,H*.15);g.fillStyle=mono?'#87966e':'#d9e2ed';g.fillRect(0,0,W,bar);g.fillStyle=fg;g.font=F(700,Math.max(10,bar*.52));g.textAlign='left';g.textBaseline='middle';g.fillText(classic?(this.ipodApp==='Music'?'音乐':'iPod'):d.ipodType==='mini'?'iPod mini':'iPod nano',6,bar/2);
      const rows=classic?this.ipodMenuItems():(this.ipodApp==='Now Playing'?['正在播放','返回菜单']:['音乐','照片','视频','附加功能','设置']);
      const rh=(H-bar)/rows.length;rows.forEach((name,i)=>{const y=bar+i*rh;if(i===this.ipodSelected){g.fillStyle=blue;g.fillRect(0,y,W,rh);}g.fillStyle=i===this.ipodSelected?'#fff':fg;g.font=F(i===this.ipodSelected?700:500,Math.max(9,rh*.42));g.textAlign='left';g.fillText(name,7,y+rh*.56);g.textAlign='right';g.fillText('›',W-7,y+rh*.56);});
      g.restore();
    }
    // ---------- 组件 ----------
    timeStr() { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; }
    dateStr() { const d = new Date(); return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}`; }

    drawBoot(g) {
      const W = this.W, H = this.H, e = this.t - this.t0;
      const white = this.osv >= 7 && this.colorFrontWhite;
      g.fillStyle = white ? '#fff' : '#000'; g.fillRect(0, 0, W, H);
      const a = clamp((e - 0.25) / 0.5, 0, 1) * clamp((3.5 - e) / 0.4, 0, 1);
      g.globalAlpha = a;
      window.drawApple(g, W / 2, H / 2 - 4, this.skeuo ? 80 : 74, white ? '#111' : '#f2f2f2');
      if (this.osv >= 7 && e > 1.2) {
        const p = clamp((e - 1.2) / 2.0, 0, 1);
        g.fillStyle = white ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)'; rr(g, W / 2 - 70, H / 2 + 80, 140, 4, 2); g.fill();
        g.fillStyle = white ? '#111' : '#fff'; rr(g, W / 2 - 70, H / 2 + 80, 140 * p, 4, 2); g.fill();
      }
      g.globalAlpha = 1;
    }
    drawShutdown(g) {
      const W = this.W, H = this.H, e = this.t - this.t0;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      g.globalAlpha = clamp(1 - (e - 1.2) / 0.5, 0, 1);
      this.spinner(g, W / 2, H / 2, 14, '#fff');
      g.globalAlpha = 1;
    }
    spinner(g, x, y, r, col) {
      const n = 12, k = Math.floor(this.t * 12) % n;
      g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineWidth = r * 0.22;
      for (let i = 0; i < n; i++) {
        g.strokeStyle = col; g.globalAlpha *= 1; const a = ((i - k + n) % n) / n;
        g.save(); g.globalAlpha = 0.15 + 0.85 * (1 - a); g.rotate(i / n * Math.PI * 2); g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(0, -r); g.stroke(); g.restore();
      }
      g.restore();
    }

    statusBar(g, color, ctx) {
      const W = this.W, t = this.timeStr();
      g.save(); g.fillStyle = color; g.strokeStyle = color;
      const battery = (x, y, w, h) => {
        g.lineWidth = 1; g.globalAlpha = 0.45; rr(g, x, y, w, h, h * 0.3); g.stroke(); g.globalAlpha = 1;
        rr(g, x + 1.6, y + 1.6, (w - 3.2) * 0.8, h - 3.2, h * 0.2); g.fill();
        g.globalAlpha = 0.45; rr(g, x + w + 1, y + h * 0.33, 1.6, h * 0.34, 0.8); g.fill(); g.globalAlpha = 1;
      };
      const wifi = (x, y, s) => {
        g.lineWidth = s * 0.16; g.lineCap = 'round';
        for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, y, s * i / 3, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
        g.beginPath(); g.arc(x, y, s * 0.08, 0, 7); g.fill();
      };
      if (this.skeuo || this.hasHome) {
        if (this.skeuo) { g.fillStyle = ctx === 'lock' ? 'rgba(0,0,0,0.45)' : (ctx === 'app' ? '#0b0b0c' : '#000'); g.fillRect(0, 0, W, 20); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; }
        // 信号
        if (this.skeuo) for (let i = 0; i < 5; i++) g.fillRect(5 + i * 3.5, 14 - i * 1.8, 2.3, 2 + i * 1.8);
        else for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(8 + i * 6.5, 10, 2.6, 0, 7); g.fill(); }
        g.font = F(this.skeuo ? 600 : 400, 12); g.textBaseline = 'middle'; g.textAlign = 'left';
        const carrier = this.osv <= 2 ? 'AT&T' : (this.osv <= 6 ? '中国联通' : '中国移动');
        const cx = this.skeuo ? 25 : 42; g.fillText(carrier, cx, 10);
        wifi(cx + g.measureText(carrier).width + 12, 15, 9);
        g.textAlign = 'center'; g.font = F(600, 12);
        if (!(this.skeuo && ctx === 'lock')) g.fillText(t, W / 2, 10);
        else this.padlock(g, W / 2, 10, 5, false);
        if (!this.skeuo) { g.textAlign = 'right'; g.font = F(400, 12); g.fillText('80%', W - 34, 10); }
        battery(W - 30, 5, 24, 11);
      } else {
        const y = this.island ? this.island[2] + this.island[1] / 2 : 17;
        const leftC = this.island ? (W - this.island[0]) / 4 : (this.notch ? (W - this.notch[0]) / 4 + 4 : 44);
        g.font = F(600, 16); g.textAlign = 'center'; g.textBaseline = 'middle';
        if (!(ctx === 'lock' && this.notch)) g.fillText(t, leftC, y + 1);
        const rx = W - Math.max(leftC, 52);
        for (let i = 0; i < 4; i++) { g.globalAlpha = i < 3 ? 1 : 0.4; rr(g, rx - 30 + i * 4.6, y + 4 - (i + 1) * 2.6, 3, (i + 1) * 2.6, 0.8); g.fill(); }
        g.globalAlpha = 1;
        wifi(rx + 0.5, y + 5, 10);
        battery(rx + 12, y - 6, 24, 12);
      }
      g.restore();
    }

    padlock(g, x, y, s, open) {
      g.save(); g.lineWidth = s * 0.35;
      rr(g, x - s, y - s * 0.2, s * 2, s * 1.6, s * 0.3); g.fill();
      g.beginPath(); g.arc(x + (open ? s * 1.6 : 0), y - s * 0.2, s * 0.65, Math.PI, 0); g.lineTo(x + (open ? s * 1.6 : 0) + s * 0.65, y - s * 0.2); g.stroke();
      g.restore();
    }

    drawWall(g, home) {
      g.drawImage(home ? this.wallHome : this.wallLock, 0, 0, this.W, this.H);
    }

    drawAssistant(g) {
      const W = this.W, H = this.H, appleAI = this.assistantKind === 'apple-ai';
      const bg = g.createLinearGradient(0, 0, W, H);
      if (appleAI) { bg.addColorStop(0, '#111426'); bg.addColorStop(0.55, '#171326'); bg.addColorStop(1, '#071c25'); }
      else { bg.addColorStop(0, '#090d18'); bg.addColorStop(0.5, '#17102b'); bg.addColorStop(1, '#071a24'); }
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.53, pulse = 0.5 + 0.5 * Math.sin(this.t * 2.4);
      const glow = g.createRadialGradient(cx, cy, 4, cx, cy, W * 0.43);
      glow.addColorStop(0, appleAI ? 'rgba(95,150,255,.34)' : 'rgba(115,105,255,.3)');
      glow.addColorStop(1, 'rgba(20,20,40,0)');
      g.fillStyle = glow; g.fillRect(0, 0, W, H);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#fff'; g.font = F(600, appleAI ? 23 : 30);
      g.fillText(appleAI ? 'Apple Intelligence' : 'Siri', cx, H * 0.2);
      g.fillStyle = 'rgba(255,255,255,.82)'; g.font = F(400, appleAI ? 15 : 17);
      g.fillText(appleAI ? '我能帮你完成什么？' : '有什么可以帮你？', cx, H * 0.29);
      const colors = appleAI ? ['#5ed6ff','#8c8bff','#ff80c8','#ffc36b'] : ['#52d9ff','#8c7bff','#d77bff'];
      for (let i = 0; i < 4; i++) {
        const x = cx + Math.cos(this.t * 1.2 + i * Math.PI / 2) * (W * 0.12 + pulse * 5);
        const y = cy + Math.sin(this.t * 1.2 + i * Math.PI / 2) * (H * 0.055 + pulse * 3);
        const r = (appleAI ? 17 : 13) + pulse * 5;
        const grad = g.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);
        grad.addColorStop(0, '#ffffff'); grad.addColorStop(.28, colors[i % colors.length]); grad.addColorStop(1, 'rgba(60,70,150,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
      }
      g.strokeStyle = appleAI ? 'rgba(155,180,255,.8)' : 'rgba(125,190,255,.75)';
      g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const y = H * .78 + Math.sin(x * .055 + this.t * 5) * (4 + pulse * 13) * Math.sin(Math.PI * x / W);
        if (!x) g.moveTo(x,y); else g.lineTo(x,y);
      }
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.58)'; g.font = F(400, 12);
      g.fillText('语音助手模拟界面 · 点按屏幕返回', cx, H * .91);
      if (appleAI) {
        g.strokeStyle = 'rgba(120,155,255,.45)'; g.lineWidth = 5;
        rr(g, 5, 5, W - 10, H - 10, 30); g.stroke();
      }
    }

    drawLock(g, dim) {
      const W = this.W, H = this.H, t = this.t, e = t - this.t0;
      if (dim) {
        // 全天候显示（AOD）
        this.drawWall(g, false); g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, W, H);
      } else this.drawWall(g, false);
      const fade = dim ? 1 : clamp(e / 0.35, 0, 1);
      g.save(); g.globalAlpha = fade;
      const time = this.timeStr(), date = this.dateStr();
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
      if (this.lockStyle === 'slider') {
        // 拟物化锁屏
        const tg = g.createLinearGradient(0, 20, 0, 116); tg.addColorStop(0, 'rgba(60,60,60,0.75)'); tg.addColorStop(0.5, 'rgba(20,20,20,0.72)'); tg.addColorStop(1, 'rgba(0,0,0,0.7)');
        g.fillStyle = tg; g.fillRect(0, 20, W, 96); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, 20, W, 1);
        g.fillStyle = '#fff'; g.font = F(200, 64); g.fillText(time, W / 2, 86);
        g.font = F(400, 16); g.fillText(date, W / 2, 106);
        const bg = g.createLinearGradient(0, H - 96, 0, H); bg.addColorStop(0, 'rgba(50,50,50,0.75)'); bg.addColorStop(1, 'rgba(0,0,0,0.8)');
        g.fillStyle = bg; g.fillRect(0, H - 96, W, 96); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, H - 96, W, 1);
        const tr = { x: 20, y: H - 70, w: W - 40, h: 48 };
        const tgr = g.createLinearGradient(0, tr.y, 0, tr.y + tr.h); tgr.addColorStop(0, '#0a0a0a'); tgr.addColorStop(1, '#2a2a2a');
        g.fillStyle = tgr; rr(g, tr.x, tr.y, tr.w, tr.h, 10); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.stroke();
        const k = this.knobRect();
        // 闪光文字
        g.save(); rr(g, tr.x, tr.y, tr.w, tr.h, 10); g.clip();
        g.font = F(400, 21); g.textBaseline = 'middle';
        const sx = ((t * 160) % (W + 200)) - 100;
        const sg = g.createLinearGradient(sx - 60, 0, sx + 60, 0); sg.addColorStop(0, 'rgba(255,255,255,0.35)'); sg.addColorStop(0.5, 'rgba(255,255,255,1)'); sg.addColorStop(1, 'rgba(255,255,255,0.35)');
        g.fillStyle = sg; g.globalAlpha = fade * (1 - this.knob * 1.5);
        g.fillText('滑动来解锁', W / 2 + 34, tr.y + tr.h / 2 + 1); g.restore();
        const kg = g.createLinearGradient(0, k.y, 0, k.y + k.h); kg.addColorStop(0, '#fdfdfd'); kg.addColorStop(0.5, '#d6d6d6'); kg.addColorStop(0.51, '#c4c4c4'); kg.addColorStop(1, '#e8e8e8');
        g.fillStyle = kg; rr(g, k.x, k.y, k.w, k.h, 8); g.fill();
        g.fillStyle = '#7a7a7a'; g.beginPath(); const ax = k.x + k.w / 2, ay = k.y + k.h / 2;
        g.moveTo(ax - 14, ay - 4); g.lineTo(ax + 2, ay - 4); g.lineTo(ax + 2, ay - 11); g.lineTo(ax + 16, ay); g.lineTo(ax + 2, ay + 11); g.lineTo(ax + 2, ay + 4); g.lineTo(ax - 14, ay + 4); g.closePath(); g.fill();
      } else if (this.lockStyle === 'swipe' || this.lockStyle === 'press') {
        g.translate(this.lockDX, 0);
        g.font = F(100, this.osv >= 10 ? 82 : 78); g.fillText(time, W / 2, H * 0.2 + 28);
        g.font = F(400, 18); g.fillText(date, W / 2, H * 0.2 + 56);
        g.font = F(400, this.osv >= 10 ? 15 : 21); g.textBaseline = 'middle';
        const sx = ((t * 180) % (W + 240)) - 120;
        const sg = g.createLinearGradient(sx - 70, 0, sx + 70, 0); sg.addColorStop(0, 'rgba(255,255,255,0.45)'); sg.addColorStop(0.5, 'rgba(255,255,255,1)'); sg.addColorStop(1, 'rgba(255,255,255,0.45)');
        g.fillStyle = sg;
        const hint = this.hint && t - this.hint < 1.2 ? Math.sin((t - this.hint) * 18) * 8 * (1 - (t - this.hint) / 1.2) : 0;
        g.fillText(this.lockStyle === 'swipe' ? '›  滑动来解锁' : (this.touchID ? '按下主屏幕按钮以解锁' : '按下主屏幕按钮以解锁'), W / 2 + hint, H - (this.lockStyle === 'swipe' ? 64 : 38));
        g.fillStyle = 'rgba(255,255,255,0.8)'; rr(g, W / 2 - 18, H - 14, 36, 4, 2);
        if (this.lockStyle === 'swipe') { g.fill(); }
      } else {
        // Face ID 锁屏
        g.translate(0, this.lockDY);
        const big = this.osv >= 16;
        const lockY = this.island ? this.island[2] + this.island[1] + 22 : (this.notch ? 62 : 48);
        if (!this.isl) this.padlock(g, W / 2, lockY, 7, this.lockDY < -30);
        if (big) {
          g.font = F(600, 19); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText(date, W / 2, lockY + 32);
          g.font = F(this.glass ? 700 : 600, this.glass ? 108 : 92); g.fillStyle = this.glass ? 'rgba(255,255,255,0.92)' : '#fff';
          if (this.glass) { g.save(); g.shadowColor = 'rgba(255,255,255,0.6)'; g.shadowBlur = 12; g.fillText(time, W / 2, lockY + 132); g.restore(); g.save(); g.globalCompositeOperation = 'overlay'; g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillText(time, W / 2, lockY + 128); g.restore(); }
          else g.fillText(time, W / 2, lockY + 122);
          if (!dim) {
            // 小组件
            const wy = lockY + 152;
            for (let i = 0; i < 3; i++) {
              const x = W / 2 - 96 + i * 66;
              g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x + 30, wy + 28, 26, 0, 7); g.fill();
              g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(x + 30, wy + 28, 20, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * [0.8, 0.55, 0.3][i])); g.stroke();
              g.fillStyle = '#fff'; g.font = F(600, 13); g.textBaseline = 'middle'; g.fillText(['80', '22°', '6k'][i], x + 30, wy + 29); g.textBaseline = 'alphabetic';
            }
          }
        } else {
          g.font = F(200, 84); g.fillText(time, W / 2, lockY + 100);
          g.font = F(400, 19); g.fillText(date, W / 2, lockY + 128);
        }
        if (!dim) {
          const b = this.lockButtons();
          [[b.fx, 'flash'], [b.cx, 'camera']].forEach(([x, k]) => {
            const on = k === 'flash' && this.flashlight;
            g.fillStyle = on ? 'rgba(255,255,255,0.95)' : (this.glass ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.35)');
            g.beginPath(); g.arc(x, b.y, 25, 0, 7); g.fill();
            if (this.glass) { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; g.stroke(); }
            g.fillStyle = on ? '#000' : '#fff'; g.strokeStyle = g.fillStyle;
            if (k === 'flash') { rr(g, x - 4.5, b.y - 2, 9, 13, 2); g.fill(); g.beginPath(); g.moveTo(x - 7, b.y - 12); g.lineTo(x + 7, b.y - 12); g.lineTo(x + 4.5, b.y - 3); g.lineTo(x - 4.5, b.y - 3); g.closePath(); g.fill(); }
            else { rr(g, x - 11, b.y - 7, 22, 16, 3); g.fill(); g.fillRect(x - 4, b.y - 10, 8, 3); g.fillStyle = on ? '#fff' : 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(x, b.y + 1, 4.5, 0, 7); g.fill(); }
          });
          const hint = this.hint && t - this.hint < 1.4;
          g.fillStyle = '#fff'; g.font = F(400, 14); g.textBaseline = 'middle';
          g.globalAlpha = fade * (hint ? 1 : 0.0 + 0.5 + 0.5 * Math.sin(t * 2.4));
          g.fillText('上滑以打开', W / 2, H - 34 + (hint ? Math.sin((t - this.hint) * 12) * 3 : 0));
          g.globalAlpha = fade;
        }
        g.fillStyle = '#fff'; rr(g, W / 2 - 67, H - 13, 134, 5, 2.5); g.fill();
      }
      g.restore();
      this.statusBar(g, '#fff', 'lock');
    }

    macVersionInfo() {
      const raw=String(this.firmwareFamily==='macOS'?this.firmwareVersion:this.d.os||'System 1.0');
      const m=raw.match(/(?:Mac OS X|macOS|OS X)\s*(\d+)(?:\.(\d+))?/i)||raw.match(/(?:System|Mac OS)\s*(\d+)(?:\.(\d+))?/i);
      const major=m?Number(m[1]):Math.floor(Number(this.osv)||1),minor=m?Number(m[2]||0):Math.round(((Number(this.osv)||1)-Math.floor(Number(this.osv)||1))*10);
      const classic=major<7&&/^System/i.test(raw),platinum=(major>=7&&major<=9)||/^Mac OS 8|^Mac OS 9/i.test(raw);
      const aqua=major===10&&minor<=4,leopard=major===10&&minor>=5&&minor<=6,linen=major===10&&minor>=7&&minor<=8,mavericks=major===10&&minor>=9&&minor<=10,flat=major===10&&minor>=11,modern=major>=11;
      return {raw,major,minor,classic,platinum,aqua,leopard,linen,mavericks,flat,modern,liquid:major>=26};
    }
    drawMacWallpaper(g,v,W,H) {
      const key=v.major===10?'10.'+v.minor:String(v.major),palettes={
        '10.0':['#082c68','#1d79b6','#8ac9e5'],'10.1':['#0b326b','#3d86c2','#c4e0ed'],'10.2':['#111c3b','#28558a','#9bc2d8'],
        '10.3':['#171b25','#3c4350','#8a9aaa'],'10.4':['#071c38','#1c6b9a','#80c4d4'],'10.5':['#070d23','#1d3567','#766b9a'],
        '10.6':['#b7c1ca','#e9edf0','#7e8a98'],'10.7':['#343b48','#687482','#c2c7cd'],'10.8':['#273440','#596d7b','#aab5bd'],
        '10.9':['#0d3653','#2783a4','#d3ad78'],'10.10':['#1c354e','#597d9b','#d5b7a0'],'10.11':['#1a344c','#5b7994','#c4b6a5'],
        '10.12':['#183b57','#4c819a','#d5b7a2'],'10.13':['#0c2943','#42718e','#a9c2ca'],'10.14':['#5c2b19','#b56b3e','#f1c17c'],
        '10.15':['#092b50','#277ca3','#a5d1d5'],'11':['#132c50','#557ca4','#d8a0a4'],'12':['#24395c','#826b9b','#d3a7b6'],
        '13':['#18334c','#527d9a','#b4a3a8'],'14':['#243a57','#7c789a','#d5a4aa'],'15':['#142e40','#376c68','#b4b68d'],
        '26':['#102a4d','#3d79a8','#a8c8d8'],'27':['#1b3152','#537e9d','#d8b6a4']
      };
      const colors=palettes[key]||palettes[String(v.major)]||['#203a63','#8d6e9b','#dca783'];
      const grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,colors[0]);grad.addColorStop(.52,colors[1]);grad.addColorStop(1,colors[2]);g.fillStyle=grad;g.fillRect(0,0,W,H);
      if(v.aqua&&key!=='10.4'){
        g.fillStyle='rgba(255,255,255,.09)';for(let y=0;y<H;y+=3)g.fillRect(0,y,W,1);
        const glow=g.createRadialGradient(W*.55,H*.4,8,W*.55,H*.4,W*.65);glow.addColorStop(0,'rgba(255,255,255,.28)');glow.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=glow;g.fillRect(0,0,W,H);
      }else if(v.leopard||key==='10.4'){
        for(let i=0;i<100;i++){const x=(i*73%W),y=(i*137%H),r=(i%3)+.6;g.fillStyle='rgba(255,255,255,'+(i%5===0?.75:.28)+')';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
        if(key==='10.4'){g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=H*.035;for(let i=-3;i<8;i++){g.beginPath();g.moveTo(i*W/5,H);g.bezierCurveTo(W*.2,H*.5,W*.7,H*.7,(i+2)*W/5,0);g.stroke();}}
      }else if(key==='10.14'){
        g.fillStyle='rgba(255,196,119,.18)';g.beginPath();g.ellipse(W*.72,H*.68,W*.42,H*.17,-.15,0,Math.PI*2);g.fill();
        g.fillStyle='rgba(44,25,27,.45)';g.beginPath();g.moveTo(0,H*.76);g.quadraticCurveTo(W*.25,H*.52,W*.5,H*.74);g.quadraticCurveTo(W*.75,H*.9,W,H*.58);g.lineTo(W,H);g.lineTo(0,H);g.fill();
      }else if(key==='10.15'){
        g.fillStyle='rgba(8,24,45,.42)';g.beginPath();g.moveTo(0,H*.65);g.quadraticCurveTo(W*.2,H*.42,W*.42,H*.67);g.quadraticCurveTo(W*.65,H*.85,W,H*.53);g.lineTo(W,H);g.lineTo(0,H);g.fill();
        g.fillStyle='rgba(90,190,190,.35)';g.beginPath();g.ellipse(W*.58,H*.78,W*.45,H*.13,-.1,0,Math.PI*2);g.fill();
      }else if(v.modern){
        for(let i=0;i<7;i++){g.save();g.translate(W*(.12+i*.14),H*(.25+(i%3)*.16));g.rotate((i-3)*.18);g.fillStyle='rgba(255,255,255,'+(v.liquid?.10:.075)+')';rr(g,-W*.12,-H*.22,W*.3,H*.62,Math.min(W,H)*.12);g.fill();g.restore();}
      }else if(v.classic||v.platinum){
        g.fillStyle='rgba(255,255,255,.12)';for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8)if(((x/8+y/8)|0)%2===0)g.fillRect(x,y,4,4);
      }else{
        g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.ellipse(W*.7,H*.34,W*.38,H*.17,-.4,0,Math.PI*2);g.fill();
      }
    }
    macAppCatalog() {
      const v=this.macVersionInfo();
      if(v.classic)return ['Finder','MacWrite','MacPaint','计算器','控制面板','剪贴簿','拼图'];
      if(v.platinum)return ['Finder','SimpleText','AppleWorks','QuickTime Player','Internet Explorer','Outlook Express','控制面板'];
      if(v.major===10&&v.minor<=2)return ['Finder','Internet Explorer','邮件','QuickTime Player','预览','系统设置','iTunes'];
      if(v.major===10&&v.minor<=4)return ['Finder','Safari','邮件','iChat','iPhoto','iTunes','Dashboard','系统设置'];
      if(v.major===10&&v.minor<=6)return ['Finder','Safari','邮件','iCal','iPhoto','iTunes','Time Machine','终端'];
      if(v.major===10&&v.minor<=10)return ['Finder','Safari','邮件','日历','信息','iPhoto','iTunes','Mission Control','Launchpad','终端'];
      if(v.major===10)return ['Finder','Safari','邮件','日历','照片','音乐','信息','地图','FaceTime','终端','系统设置'];
      return ['Finder','Safari','邮件','日历','照片','音乐','信息','地图','FaceTime','预览','终端','提醒事项','备忘录','Siri','快捷指令','App Store','系统设置'];
    }
    macOpenApp(name) {
      const map={'Finder':'finder','Safari':'safari','邮件':'mail','日历':'calendar','照片':'photos','音乐':'music','系统设置':'settings','终端':'terminal','信息':'messages','地图':'maps','FaceTime':'facetime','预览':'preview','提醒事项':'reminders','备忘录':'notes','Siri':'siri','App Store':'appstore','MacWrite':'textedit','MacPaint':'preview','计算器':'calc','控制面板':'settings','剪贴簿':'notes','拼图':'gamecenter','SimpleText':'textedit','AppleWorks':'textedit','QuickTime Player':'tv','Internet Explorer':'safari','Outlook Express':'mail','iChat':'messages','iPhoto':'photos','iTunes':'music','Dashboard':'widgets','Time Machine':'timemachine','Mission Control':'missioncontrol','Launchpad':'launchpad','iCal':'calendar'};
      this.macActiveApp=name;this.macWindowMinimized=false;this.macWindowMaximized=false;this.macSpotlight=false;this.macMenu=null;
      this.openApp(map[name]||'finder',null,'home');this.macWindowOpen=true;
    }
    macDrawCursor(g) {
      if(!this.macCursor||this.state==='off'||this.state==='sleep'||this.state==='boot')return;
      const {x,y}=this.macCursor;g.save();g.translate(x,y);g.beginPath();g.moveTo(0,0);g.lineTo(0,21);g.lineTo(5,16);g.lineTo(9,25);g.lineTo(13,23);g.lineTo(9,14);g.lineTo(16,14);g.closePath();g.fillStyle='#fff';g.strokeStyle='#111';g.lineWidth=2;g.fill();g.stroke();g.restore();
    }
    macPointer(type,x,y) {
      this.macCursor={x,y};
      if(type==='down'){this.ptr={x0:x,y0:y,t0:this.t};this.macPointerDown={x,y,state:this.state};return;}
      if(type==='move'){if(this.ptr&&this.macPointerDown){const dx=x-this.macPointerDown.x,dy=y-this.macPointerDown.y;if(this.state==='app'&&this.macPointerDown.y<Math.max(42,this.H*.06)&&Math.hypot(dx,dy)>5)this.macWindowOffset={x:dx,y:dy};}this.dirtyOff=true;this.lastDraw=-1;return;}
      if(type!=='up'||!this.ptr)return;
      const p=this.ptr,dx=x-p.x0,dy=y-p.y0,tap=Math.hypot(dx,dy)<10;this.ptr=null;this.macPointerDown=null;
      if(this.state==='lock'){if(tap)this.unlock();return;}
      if(!tap)return;
      if(this.state==='app'&&(y<=30||this.macMenu||this.macSpotlight))this.macDesktopTap(x,y);
      else if(this.state==='app')this.macAppTap(x,y);
      else if(this.state==='home')this.macDesktopTap(x,y);
      this.dirtyOff=true;this.lastDraw=-1;
    }
    macAppTap(x,y) {
      const W=this.W,H=this.H,wx=this.macWindowMaximized?0:W*.1,wy=this.macWindowMaximized?26:H*.09,ww=this.macWindowMaximized?W:W*.8,wh=this.macWindowMaximized?H-26:H*.82;
      if(y>=wy&&y<=wy+38&&x>=wx&&x<=wx+75){
        if(x<wx+25){this.closeAppNow();this.macWindowOpen=false;return;}
        if(x<wx+50){this.macWindowMinimized=true;this.go('home');return;}
        this.macWindowMaximized=!this.macWindowMaximized;return;
      }
      if(this.macActiveApp==='Safari'&&y>=wy+42&&y<wy+100){this.macSafariFocus=true;this.macSafariText='';return;}
      if(this.macActiveApp==='终端'&&y>wy+48){this.macTerminalFocus=true;return;}
      if(['MacWrite','SimpleText','AppleWorks'].includes(this.macActiveApp)&&y>wy+48){this.macTextFocus=true;return;}
      if(this.macActiveApp==='MacPaint'&&x>wx+ww*.22&&x<wx+ww*.94&&y>wy+55){this.macPaintPoints=this.macPaintPoints||[];this.macPaintPoints.push({x:(x-(wx+14+68))/(ww-28-84),y:(y-(wy+48+12))/(wh-62-24)});return;}
      if(this.macActiveApp==='计算器'&&y>wy+52){const cx=Math.floor((x-wx-ww*.12)/(ww*.19)),cy=Math.floor((y-wy-60)/(wh*.2)),keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];const key=keys[Math.max(0,Math.min(15,cy*4+cx))];this.macCalcExpression=(this.macCalcExpression||'')+key;return;}
      if(this.macActiveApp==='系统设置'){
        const rows=['外观','网络','声音','显示器','键盘','触控板','隐私与安全性','桌面与程序坞','电池','通用'];
        const row=Math.floor((y-wy-62)/42);if(rows[row])this.macSettingsPane=rows[row];
      }
      if(this.macActiveApp==='Finder'&&x<wx+ww*.28&&y>wy+45){const rows=['最近使用','应用程序','桌面','文稿','下载','图片','音乐','影片'];const row=Math.floor((y-wy-55)/34);if(rows[row])this.macFinderPath=rows[row];}
    }
    macDesktopTap(x,y) {
      const W=this.W,H=this.H,v=this.macVersionInfo(),menuH=v.classic||v.platinum?24:26;
      if(this.macSpotlight){const sy=H*.2;if(y>=sy+52&&y<=sy+52+5*34)this.macOpenApp(this.macSpotlightChoice||'Finder');else this.macSpotlight=false;return;}
      if(this.macMenu){
        const idx=Math.floor((y-menuH-4)/30);
        const action=this.macMenuItems?.[idx];
        this.macMenu=null;
        if(action==='关于本机')this.macOpenApp('关于本机');
        else if(action==='系统设置')this.macOpenApp('系统设置');
        else if(this.macAppCatalog().includes(action))this.macOpenApp(action);
        else if(action==='睡眠')this.go('sleep');
        else if(action==='重新启动')this.go('shutdown');
        else if(action==='关机')this.go('shutdown');
        return;
      }
      if(this.d.macDynamicIsland&&y<=menuH&&x>W*.43&&x<W*.57){this.macDynamicIslandOpen=!this.macDynamicIslandOpen;return;}
      if(y<=menuH){
        if(x<Math.max(44,W*.1)){this.macMenu='apple';this.macMenuItems=['关于本机',...this.macAppCatalog().slice(1,5),'系统设置','睡眠','重新启动','关机'];}
        else {this.macMenu='app';this.macMenuItems=['新建 Finder 窗口','打开','显示简介','设置'];}
        return;
      }
      if(!v.classic&&y>=H-82&&y<=H-10){
        const names=this.macAppCatalog().slice(0,v.platinum?4:6);
        const dockW=Math.min(W*(v.platinum?.48:.68),680),dockX=(W-dockW)/2,slot=dockW/names.length;
        if(x>=dockX&&x<=dockX+dockW){this.macOpenApp(names[Math.max(0,Math.min(names.length-1,Math.floor((x-dockX)/slot)))]);return;}
      }
      if(x>W*.78&&y>menuH+12&&y<H*.68){
        const names=v.classic?['Macintosh HD','系统文件夹','废纸篓']:['Macintosh HD','文稿','下载','应用程序','废纸篓'];
        const i=Math.max(0,Math.min(names.length-1,Math.floor((y-menuH-12)/(v.classic?68:76))));
        this.macFinderPath=names[i];this.macOpenApp('Finder');return;
      }
      if(x>W*.12&&x<W*.78&&y>H*.13&&y<H*.78){
        const w=W*.64,h=H*.62,top=H*.14,title= v.classic?22:v.platinum?25:34;
        if(y<top+title+20){this.macOpenApp('Finder');return;}
        const col=Math.floor((x-W*.13-24)/(w/4)),row=Math.floor((y-top-title-20)/90),idx=row*4+col;
        const entries=v.classic?['磁盘','系统文件夹','应用程序','废纸篓']:['最近使用','应用程序','桌面','文稿','下载','图片','音乐','影片'];
        if(entries[idx]){this.macFinderPath=entries[idx];this.macOpenApp('Finder');return;}
      }
      this.macMenu=null;
    }
    macKey(key,meta=false,shift=false) {
      const k=String(key||'');
      if(meta&&k.toLowerCase()==='q'){if(this.state==='app')this.closeAppNow();return true;}
      if(meta&&k.toLowerCase()==='w'){if(this.state==='app')this.closeAppNow();return true;}
      if(meta&&k===' '){this.macSpotlight=true;this.macSpotlightQuery='';this.macSpotlightChoice='Finder';this.macMenu=null;this.dirtyOff=true;this.lastDraw=-1;return true;}
      if(k==='Escape'){this.macSpotlight=false;this.macMenu=null;this.macSafariFocus=false;this.macTerminalFocus=false;this.dirtyOff=true;this.lastDraw=-1;return true;}
      if(this.macSpotlight){if(k==='Backspace')this.macSpotlightQuery=(this.macSpotlightQuery||'').slice(0,-1);else if(k==='Enter'){const q=(this.macSpotlightQuery||'').toLowerCase();this.macOpenApp(this.macAppCatalog().find(a=>a.toLowerCase().includes(q))||'Finder');}else if(k.length===1)this.macSpotlightQuery=(this.macSpotlightQuery||'')+k;this.dirtyOff=true;this.lastDraw=-1;return true;}
      if(this.state!=='app')return false;
      if(this.macActiveApp==='Safari'&&this.macSafariFocus){if(k==='Enter'){this.macSafariFocus=false;this.macSafariResult=this.macSafariText||'Apple';}else if(k==='Backspace')this.macSafariText=(this.macSafariText||'').slice(0,-1);else if(k.length===1)this.macSafariText=(this.macSafariText||'')+k;this.dirtyOff=true;this.lastDraw=-1;return true;}
      if(this.macActiveApp==='终端'&&this.macTerminalFocus){if(k==='Enter'){const cmd=this.macTerminalLine||'';this.macTerminalHistory=this.macTerminalHistory||[];this.macTerminalHistory.push('$ '+cmd,cmd==='help'?'可用命令：help、clear、date、sw_vers、ls、whoami':cmd==='clear'?'':cmd==='date'?new Date().toString():cmd==='sw_vers'?'ProductName: macOS\\nProductVersion: '+this.macVersionInfo().raw:'zsh: command not found: '+cmd);this.macTerminalLine='';}else if(k==='Backspace')this.macTerminalLine=(this.macTerminalLine||'').slice(0,-1);else if(k.length===1)this.macTerminalLine=(this.macTerminalLine||'')+k;this.dirtyOff=true;this.lastDraw=-1;return true;}
      if(['MacWrite','SimpleText','AppleWorks'].includes(this.macActiveApp)&&this.macTextFocus){if(k==='Enter')this.macTextBuffer=(this.macTextBuffer||'')+'\\n';else if(k==='Backspace')this.macTextBuffer=(this.macTextBuffer||'').slice(0,-1);else if(k.length===1)this.macTextBuffer=(this.macTextBuffer||'')+k;this.dirtyOff=true;this.lastDraw=-1;return true;}
      return false;
    }
    drawMacDesktop(g) {
      const W=this.W,H=this.H,v=this.macVersionInfo(),{classic,platinum,aqua,leopard,linen,mavericks,flat,modern,liquid}=v;
      const menuH=classic||platinum?24:26;
      this.drawMacWallpaper(g,v,W,H);
      if(classic){g.fillStyle='rgba(255,255,255,.16)';for(let y=0;y<H;y+=8)for(let x=0;x<W;x+=8)if(((x/8+y/8)|0)%2===0)g.fillRect(x,y,4,4);}
      if(platinum){g.fillStyle='rgba(255,255,255,.08)';for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1);}
      if(modern||liquid){for(let i=0;i<5;i++){g.fillStyle='rgba(255,255,255,'+(liquid?'.055':'.035')+')';g.beginPath();g.ellipse(W*(.18+i*.17),H*(.3+(i%2)*.24),W*.18,H*.12,i*.55,0,Math.PI*2);g.fill();}}
      g.fillStyle=classic?'#f5f5f5':platinum?'#e2e4e7':aqua?'rgba(236,244,252,.96)':leopard?'rgba(12,18,29,.92)':linen?'rgba(40,43,49,.9)':mavericks?'rgba(15,35,48,.82)':flat?'rgba(20,25,34,.72)':liquid?'rgba(238,242,250,.66)':'rgba(20,24,32,.58)';
      g.fillRect(0,0,W,menuH);
      if(modern||liquid){g.fillStyle='rgba(255,255,255,.14)';g.fillRect(0,menuH-1,W,1);}
      g.fillStyle=classic||platinum?'#171717':'#fff';g.font=F(600,classic?12:13);g.textAlign='left';g.textBaseline='middle';
      const menus=classic?'Apple   文件   编辑   查找   特殊':platinum?'Apple   文件   编辑   查看   标签   特殊':'Apple   '+(this.state==='app'?this.macActiveApp||'Finder':'Finder')+'   文件   编辑   显示   前往   窗口   帮助';
      g.fillText(menus,10,menuH/2);
      g.textAlign='right';g.font=F(400,11);g.fillText((modern?'控制中心   ':'')+'Wi-Fi   ◉   '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),W-12,menuH/2);
      if(this.d.macDynamicIsland){
        g.fillStyle='#050608';rr(g,W*.445,3,W*.11,menuH-6,menuH/2);g.fill();
        if(this.macDynamicIslandOpen){g.fillStyle='rgba(0,0,0,.32)';rr(g,W*.34,menuH+8,W*.32,116,18);g.fill();g.fillStyle='#f4f5f7';g.font=F(600,12);g.textAlign='center';g.fillText('实时活动',W*.5,menuH+34);g.font=F(400,11);g.fillText('音乐正在播放 · macOS 27',W*.5,menuH+61);g.fillText('轻点屏幕返回桌面',W*.5,menuH+87);}
      }
      const names=classic?['Macintosh HD','系统文件夹','废纸篓']:['Macintosh HD','文稿','下载','应用程序','废纸篓'];
      names.forEach((n,i)=>{const x=W-88,y=menuH+22+i*(classic?68:76);
        if(classic){g.fillStyle='#fff';g.fillRect(x+8,y+2,30,25);g.strokeStyle='#111';g.lineWidth=1;g.strokeRect(x+8,y+2,30,25);g.fillStyle='#111';g.fillRect(x+13,y+7,20,3);}
        else{g.fillStyle=platinum?'#e9e9e9':'rgba(255,255,255,.92)';rr(g,x,y,42,34,5);g.fill();g.fillStyle=platinum?'#8b9db2':'#5b8fbd';g.fillRect(x+4,y+6,34,23);g.fillStyle='#fff';g.fillRect(x+4,y+6,34,4);}
        g.fillStyle=classic||platinum?'#171717':'#fff';g.font=F(400,10);g.textAlign='center';g.fillText(n,x+21,y+48);
      });
      const x=W*.13,y=H*.14,w=W*.64,h=H*.62,titleH=classic?22:platinum?25:34;
      if(!this.macWindowMinimized){
        g.fillStyle='rgba(0,0,0,.28)';if(!classic){rr(g,x+4,y+6,w,h,platinum?2:9);g.fill();}
        g.fillStyle=classic?'#fff':platinum?'#e4e4e4':aqua?'#f4f8fc':'#f6f7fa';if(classic||platinum){g.fillRect(x,y,w,h);g.strokeStyle='#222';g.lineWidth=classic?2:1;g.strokeRect(x,y,w,h);}else{rr(g,x,y,w,h,9);g.fill();}
        g.fillStyle=classic?'#fff':platinum?'#d2d2d2':aqua?'#dce7f2':'#e7e9ed';if(classic||platinum){g.fillRect(x,y,w,titleH);g.strokeStyle='#222';g.beginPath();g.moveTo(x,y+titleH);g.lineTo(x+w,y+titleH);g.stroke();if(classic){for(let yy=y+4;yy<y+titleH-2;yy+=3){g.strokeStyle='#777';g.beginPath();g.moveTo(x+4,yy);g.lineTo(x+w-4,yy);g.stroke();}}}else{rr(g,x,y,w,titleH,8);g.fill();g.fillRect(x,y+titleH-8,w,8);}
        if(!classic&&!platinum){['#ff6259','#ffbd2e','#28c840'].forEach((v,i)=>{g.fillStyle=v;g.beginPath();g.arc(x+16+i*18,y+titleH/2,5,0,Math.PI*2);g.fill();});}
        g.fillStyle='#30343a';g.font=F(600,13);g.textAlign='center';g.fillText(this.macFinderPath||'Finder',x+w/2,y+titleH/2+1);
        const entries=classic?['磁盘','系统文件夹','应用程序','废纸篓']:['最近使用','应用程序','桌面','文稿','下载','图片','音乐','影片'];
        entries.forEach((n,i)=>{const cols=4,cx=x+34+(i%cols)*((w-50)/cols),cy=y+titleH+48+Math.floor(i/cols)*90;
          if(classic){g.fillStyle='#fff';g.fillRect(cx-12,cy-13,24,23);g.strokeStyle='#111';g.strokeRect(cx-12,cy-13,24,23);g.fillStyle='#111';g.fillRect(cx-8,cy-8,16,3);}
          else{g.fillStyle=platinum?'#8da2b8':['#6d9ed5','#8d79bf','#73a78a','#d3a35b'][i%4];rr(g,cx-16,cy-16,32,32,platinum?3:7);g.fill();}
          g.fillStyle='#30343a';g.font=F(400,10);g.fillText(n,cx,cy+28);
        });
      }
      if(!classic){
        const dock=platinum?['Finder','Internet','邮件','系统设置']:['Finder','Safari','邮件','照片','音乐','系统设置'];
        const dockW=Math.min(W*(platinum?.48:.68),680),dockX=(W-dockW)/2,dockY=H-72,dockH=58;
        g.fillStyle=platinum?'rgba(225,225,225,.96)':aqua?'rgba(225,237,249,.72)':leopard?'rgba(22,27,38,.78)':liquid?'rgba(235,241,250,.45)':'rgba(242,245,250,.58)';
        rr(g,dockX,dockY,dockW,dockH,platinum?3:13);g.fill();
        dock.forEach((n,i)=>{const s=platinum?29:34,xx=dockX+10+i*(dockW-20)/dock.length,yy=dockY+8;
          const colors=platinum?['#6e83a0','#638db4','#8b9cb1','#8d969d']:['#7c9dc7','#58a8d9','#69a5d8','#b47fa8','#d5a34f','#8c969e'];
          g.fillStyle=colors[i%colors.length];rr(g,xx,yy,s,s,platinum?3:9);g.fill();g.fillStyle='#fff';g.font=F(700,17);g.textAlign='center';g.fillText(['⌂','◉','✉','▧','♫','⚙'][i%6],xx+s/2,yy+22);
          if(this.state==='app'&&this.macActiveApp===n){g.fillStyle='#fff';g.beginPath();g.arc(xx+s/2,dockY+dockH-3,2,0,Math.PI*2);g.fill();}
        });
      }
      if(this.macMenu){
        const items=this.macMenuItems||[],mw=190,mh=items.length*30+8,mx=4,my=menuH+3;
        g.fillStyle='rgba(0,0,0,.24)';rr(g,mx+3,my+4,mw,mh,8);g.fill();
        g.fillStyle=classic?'#f5f5f5':'rgba(248,249,251,.98)';rr(g,mx,my,mw,mh,7);g.fill();
        items.forEach((n,i)=>{g.fillStyle='#262a31';g.font=F(400,12);g.textAlign='left';g.fillText(n,mx+13,my+22+i*30);});
      }
      if(this.macSpotlight){
        g.fillStyle='rgba(0,0,0,.34)';g.fillRect(0,0,W,H);const sw=Math.min(W*.56,520),sx=(W-sw)/2,sy=H*.2;
        g.fillStyle='rgba(248,249,252,.96)';rr(g,sx,sy,sw,48,13);g.fill();g.fillStyle='#30343a';g.font=F(400,15);g.textAlign='left';g.fillText('⌕  '+(this.macSpotlightQuery||'搜索应用、文件…'),sx+18,sy+29);
        const results=this.macAppCatalog().filter(a=>!this.macSpotlightQuery||a.toLowerCase().includes(this.macSpotlightQuery.toLowerCase())).slice(0,5);
        results.forEach((n,i)=>{g.fillStyle='#f5f6f8';g.fillRect(sx,sy+52+i*34,sw,34);g.fillStyle='#343943';g.font=F(400,12);g.fillText(n,sx+18,sy+73+i*34);});
        this.macSpotlightChoice=results[0]||'Finder';
      }
      if(this.macCursor)this.macDrawCursor(g);
    }
    drawMacApp(g) {
      const W=this.W,H=this.H,v=this.macVersionInfo(),x=this.macWindowMaximized?0:W*.1,y=this.macWindowMaximized?26:H*.09,w=this.macWindowMaximized?W:W*.8,h=this.macWindowMaximized?H-26:H*.82;
      g.fillStyle='rgba(0,0,0,.38)';rr(g,x+6,y+8,w,h,10);g.fill();
      g.fillStyle='#f4f5f7';rr(g,x,y,w,h,10);g.fill();
      g.fillStyle=v.classic?'#f0f0f0':v.platinum?'#d6d9dd':v.aqua?'#dce7f2':'#e6e8eb';rr(g,x,y,w,38,v.classic?0:10);g.fill();g.fillRect(x,y+24,w,14);
      ['#ff6259','#ffbd2e','#28c840'].forEach((color,i)=>{g.fillStyle=color;g.beginPath();g.arc(x+17+i*19,y+19,6,0,Math.PI*2);g.fill();});
      const app=this.macActiveApp||'Finder';g.fillStyle='#272a30';g.font=F(600,14);g.textAlign='center';g.fillText(app,x+w/2,y+20);
      const left=x+14,top=y+48,innerW=w-28,innerH=h-62;
      if(app==='Safari'){
        g.fillStyle='#fff';g.fillRect(left,top,innerW,innerH);g.fillStyle='#e9edf2';rr(g,left+12,top+8,innerW-24,32,8);g.fill();
        g.fillStyle='#343b45';g.font=F(400,12);g.textAlign='left';g.fillText(this.macSafariFocus?'⌕ '+(this.macSafariText||'')+'▏':(this.macSafariResult||'搜索或输入网站名称'),left+24,top+29);
        g.fillStyle='#4c91c9';g.font=F(600,30);g.textAlign='center';g.fillText('Safari',W/2,top+105);
        g.fillStyle='#525c69';g.font=F(400,12);g.fillText(this.macSafariResult?'已打开搜索：'+this.macSafariResult:'浏览网页、搜索信息与收藏网站',W/2,top+135);
      }else if(app==='计算器'){
        g.fillStyle='#f3f4f6';g.fillRect(left,top,innerW,innerH);g.fillStyle='#252a31';g.font=F(500,20);g.textAlign='right';g.fillText(this.macCalcExpression||'0',left+innerW-18,top+35);
        const keys=['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','=','+'];keys.forEach((n,i)=>{const cx=left+20+(i%4)*(innerW-40)/4,cy=top+65+Math.floor(i/4)*Math.min(56,(innerH-80)/4);g.fillStyle=i%4===3?'#e49b45':'#d6d9de';rr(g,cx,cy,(innerW-48)/4-5,Math.min(46,(innerH-80)/4-5),8);g.fill();g.fillStyle='#262a31';g.font=F(500,14);g.textAlign='center';g.fillText(n,cx+(innerW-48)/8,cy+27);});
      }else if(app==='MacPaint'){
        g.fillStyle='#e7e9ed';g.fillRect(left,top,innerW,innerH);g.fillStyle='#d2d5da';g.fillRect(left,top,55,innerH);['✎','▧','◯','▱','✂','▣'].forEach((n,i)=>{g.fillStyle='#30343a';g.font=F(500,18);g.textAlign='center';g.fillText(n,left+27,top+28+i*38);});
        g.fillStyle='#fff';g.fillRect(left+68,top+12,innerW-84,innerH-24);g.strokeStyle='#a9afb7';g.strokeRect(left+68,top+12,innerW-84,innerH-24);
        (this.macPaintPoints||[]).forEach(p=>{g.fillStyle='#20252d';g.beginPath();g.arc(left+68+p.x*(innerW-84),top+12+p.y*(innerH-24),3,0,Math.PI*2);g.fill();});
      }else if(['MacWrite','SimpleText','AppleWorks'].includes(app)){
        g.fillStyle='#dce0e5';g.fillRect(left,top,innerW,innerH);g.fillStyle='#fff';g.fillRect(left+innerW*.14,top+12,innerW*.72,innerH-24);g.fillStyle='#30343a';g.font=F(400,12);g.textAlign='left';
        const lines=String(this.macTextBuffer||'欢迎使用 '+app+'。点击页面后即可输入文字。').split('\\n');lines.forEach((line,i)=>g.fillText(line.slice(0,80),left+innerW*.19,top+42+i*22));
      }else if(app==='邮件'){
        g.fillStyle='#e9edf2';g.fillRect(left,top,145,innerH);['收件箱','VIP','已发送','草稿','垃圾邮件'].forEach((s,i)=>{g.fillStyle='#343b45';g.font=F(400,12);g.textAlign='left';g.fillText(s,left+15,top+28+i*31);});
        g.fillStyle='#30343a';g.textAlign='center';g.fillText('欢迎使用邮件',left+145+(innerW-145)/2,top+innerH*.48);
      }else if(app==='照片'){
        for(let i=0;i<20;i++){const cols=5,cell=(innerW-40)/cols,xx=left+12+(i%cols)*cell,yy=top+12+Math.floor(i/cols)*Math.min(95,innerH/4);g.fillStyle=['#7193b5','#d19a86','#879c83','#8e83ac','#d4b47c'][i%5];rr(g,xx,yy,cell-8,cell-8,7);g.fill();}
      }else if(app==='音乐'){
        g.fillStyle='#d85b68';g.font=F(700,58);g.textAlign='center';g.fillText('♫',W/2,top+innerH*.4);g.fillStyle='#34343a';g.font=F(600,16);g.fillText('音乐资料库',W/2,top+innerH*.55);g.font=F(400,12);g.fillText('专辑 · 艺人 · 歌曲 · 播放列表',W/2,top+innerH*.62);
      }else if(app==='系统设置'){
        const rows=['外观','网络','声音','显示器','键盘','触控板','隐私与安全性','桌面与程序坞','电池','通用'];
        rows.forEach((s,i)=>{const yy=top+8+i*42;g.fillStyle=this.macSettingsPane===s?'#dbe8fa':'#e8ebef';rr(g,left+16,yy,innerW-32,34,7);g.fill();g.fillStyle='#30343a';g.font=F(400,12);g.textAlign='left';g.fillText(s,left+30,yy+22);});
        g.fillStyle='#59616c';g.font=F(400,11);g.textAlign='right';g.fillText(this.macSettingsPane||'选择一个设置项目',left+innerW-24,top+innerH-12);
      }else if(app==='终端'){
        g.fillStyle='#15191f';rr(g,left,top,innerW,innerH,5);g.fill();g.fillStyle='#b6e4bc';g.font=F(400,12);g.textAlign='left';
        const lines=this.macTerminalHistory||[];lines.slice(-Math.max(2,Math.floor(innerH/22)-1)).forEach((line,i)=>g.fillText(String(line).slice(0,90),left+14,top+24+i*22));
        g.fillText('$ '+(this.macTerminalLine||'')+'▏',left+14,top+innerH-16);
      }else if(app==='日历'){
        g.fillStyle='#fff';g.fillRect(left,top,innerW,innerH);g.fillStyle='#d84c4c';g.font=F(700,25);g.textAlign='center';g.fillText('日历',W/2,top+35);for(let i=0;i<35;i++){const cx=left+20+(i%7)*(innerW-40)/7,cy=top+70+Math.floor(i/7)*Math.min(42,(innerH-80)/5);g.fillStyle='#343943';g.font=F(400,11);g.fillText(String(i+1),cx,cy);}
      }else if(app==='地图'){
        g.fillStyle='#dce8df';g.fillRect(left,top,innerW,innerH);g.strokeStyle='#fff';g.lineWidth=12;for(let i=0;i<5;i++){g.beginPath();g.moveTo(left+i*innerW/4,top);g.lineTo(left+((i+2)%5)*innerW/4,top+innerH);g.stroke();}g.fillStyle='#e45d57';g.beginPath();g.arc(W/2,H/2,8,0,Math.PI*2);g.fill();
      }else if(app==='预览'){
        g.fillStyle='#dce0e5';g.fillRect(left,top,innerW,innerH);g.fillStyle='#fff';g.fillRect(W*.32,top+12,W*.36,innerH-24);g.fillStyle='#6c7480';g.font=F(400,12);g.textAlign='center';g.fillText('PDF / 图片预览',W/2,H*.52);
      }else if(app==='信息'){
        g.fillStyle='#edf0f4';g.fillRect(left,top,innerW,innerH);g.fillStyle='#2ab85a';rr(g,W*.52,top+35,W*.36,44,18);g.fill();g.fillStyle='#fff';g.font=F(400,12);g.textAlign='center';g.fillText('你好！',W*.7,top+62);
      }else if(app==='FaceTime'){
        g.fillStyle='#20262c';g.fillRect(left,top,innerW,innerH);g.fillStyle='#f4f5f7';g.font=F(600,18);g.textAlign='center';g.fillText('FaceTime',W/2,H*.5);
      }else if(app==='Siri'){
        g.fillStyle='#141925';g.fillRect(left,top,innerW,innerH);const gr=g.createRadialGradient(W/2,H/2,8,W/2,H/2,Math.min(W,H)*.3);gr.addColorStop(0,'#9f8aff');gr.addColorStop(1,'#101827');g.fillStyle=gr;g.fillRect(left,top,innerW,innerH);g.fillStyle='#fff';g.font=F(500,15);g.fillText('你想做什么？',W/2,H*.72);
      }else if(app==='Finder'){
        g.fillStyle='#fff';g.fillRect(left,top,innerW,innerH);g.fillStyle='#e8edf3';g.fillRect(left,top,150,innerH);['最近使用','应用程序','桌面','文稿','下载','图片','音乐','影片'].forEach((s,i)=>{g.fillStyle='#3b4149';g.font=F(400,12);g.textAlign='left';g.fillText(s,left+14,top+27+i*30);});
        const files=['AirDrop','应用程序','桌面','文稿','下载','图片','音乐','影片'];files.forEach((s,i)=>{const cx=left+190+(i%4)*Math.max(70,(innerW-210)/4),cy=top+45+Math.floor(i/4)*105;g.fillStyle=['#78a9d9','#8d79bf','#73a78a','#d3a35b'][i%4];rr(g,cx-16,cy-16,32,32,7);g.fill();g.fillStyle='#343943';g.font=F(400,10);g.textAlign='center';g.fillText(s,cx,cy+27);});
      }else{
        g.fillStyle='#34343a';g.font=F(400,13);g.textAlign='center';g.fillText('文件   编辑   显示   前往',W/2,top+25);g.fillText(app+' · '+this.d.name,W/2,H*.5);g.fillStyle='#6d7784';g.font=F(400,11);g.fillText('此应用在博物馆虚拟 macOS 环境中运行',W/2,H*.57);
      }
      if(this.macMenu){
        const items=this.macMenuItems||[],mw=190,mh=items.length*30+8,mx=4,my=30;
        g.fillStyle='rgba(0,0,0,.3)';rr(g,mx+3,my+4,mw,mh,8);g.fill();
        g.fillStyle='rgba(248,249,251,.98)';rr(g,mx,my,mw,mh,7);g.fill();
        items.forEach((n,i)=>{g.fillStyle='#262a31';g.font=F(400,12);g.textAlign='left';g.fillText(n,mx+13,my+22+i*30);});
      }
      if(this.macSpotlight){
        g.fillStyle='rgba(0,0,0,.36)';g.fillRect(0,0,W,H);const sw=Math.min(W*.56,520),sx=(W-sw)/2,sy=H*.2;
        g.fillStyle='rgba(248,249,252,.97)';rr(g,sx,sy,sw,48,13);g.fill();g.fillStyle='#30343a';g.font=F(400,15);g.textAlign='left';g.fillText('⌕  '+(this.macSpotlightQuery||'搜索应用、文件…'),sx+18,sy+29);
        const results=this.macAppCatalog().filter(a=>!this.macSpotlightQuery||a.toLowerCase().includes(this.macSpotlightQuery.toLowerCase())).slice(0,5);
        results.forEach((n,i)=>{g.fillStyle='#f5f6f8';g.fillRect(sx,sy+52+i*34,sw,34);g.fillStyle='#343943';g.font=F(400,12);g.fillText(n,sx+18,sy+73+i*34);});
        this.macSpotlightChoice=results[0]||'Finder';
      }
      if(this.macCursor)this.macDrawCursor(g);
    }
    drawMacBoot(g) {
      const W=this.W,H=this.H,v=this.macVersionInfo(),os=v.raw,classic=v.classic||v.platinum;
      g.fillStyle=classic?'#bdbdbd':'#11151d';g.fillRect(0,0,W,H);
      g.textAlign='center';g.textBaseline='middle';
      if(classic){
        g.fillStyle='#171717';g.font=F(700,Math.max(30,W*.06));g.fillText('☺',W/2,H*.35);
        g.font=F(600,Math.max(13,W*.022));g.fillText('Welcome to Macintosh',W/2,H*.47);
      }else{
        g.fillStyle='#f5f5f7';drawAppleMark(g,W/2,H*.36,Math.max(48,W*.08),'#f5f5f7');
        g.font=F(500,Math.max(13,W*.018));g.fillText(os,W/2,H*.48);
      }
      const bw=Math.min(W*.42,340),bh=classic?7:5,bx=(W-bw)/2,by=H*.59;
      g.fillStyle=classic?'#777':'rgba(255,255,255,.25)';rr(g,bx,by,bw,bh,3);g.fill();
      g.fillStyle=classic?'#222':'#e8edf5';rr(g,bx,by,bw*.72,bh,3);g.fill();
      g.font=F(400,Math.max(10,W*.012));g.fillStyle=classic?'#333':'#cbd2dc';
      g.fillText(classic?'正在启动 Macintosh…':'正在启动 macOS…',W/2,by+28);
    }
    drawMacShutdown(g) {
      const W=this.W,H=this.H;g.fillStyle='#080a0e';g.fillRect(0,0,W,H);
      g.fillStyle='#e8eaf0';g.textAlign='center';g.textBaseline='middle';g.font=F(500,Math.max(13,W*.018));
      g.fillText('正在关闭 Mac…',W/2,H*.52);
    }
    drawMacLock(g) {
      const W=this.W,H=this.H,v=this.macVersionInfo(),grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,v.classic?'#777':'#203653');grad.addColorStop(1,v.classic?'#bbb':'#a47a91');g.fillStyle=grad;g.fillRect(0,0,W,H);g.fillStyle='rgba(15,18,26,.68)';rr(g,W*.31,H*.2,W*.38,H*.58,18);g.fill();g.fillStyle='#fff';g.font=F(300,42);g.textAlign='center';drawAppleMark(g,W/2,H*.35,58,'#fff');g.font=F(500,18);g.fillText(this.d.name,W/2,H*.47);g.font=F(400,12);g.fillText('点击登录以进入 '+v.raw,W/2,H*.56);g.fillStyle='#dce4ee';rr(g,W*.43,H*.63,W*.14,30,7);g.fill();g.fillStyle='#27313d';g.font=F(500,12);g.fillText('登录',W/2,H*.65+10);g.font=F(400,10);g.fillStyle='#fff';g.fillText(v.raw,W/2,H*.72);
    }
    drawHome(g) {
      const W = this.W, H = this.H, L = this.L, t = this.t;
      if(this.d.family==='mac'){this.drawMacDesktop(g);return;}
      this.drawWall(g, true);
      const ie = this.homeIntro !== undefined ? ease((t - this.homeIntro) / 0.5) : 1;
      // 程序坞
      g.save();
      if (this.skeuo && this.osv < 4) {
        const dg = g.createLinearGradient(0, L.dockTop, 0, H); dg.addColorStop(0, 'rgba(255,255,255,0.32)'); dg.addColorStop(0.5, 'rgba(255,255,255,0.12)'); dg.addColorStop(0.51, 'rgba(255,255,255,0.05)'); dg.addColorStop(1, 'rgba(255,255,255,0.12)');
        g.fillStyle = dg; g.fillRect(0, L.dockTop, W, L.dockH); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, L.dockTop, W, 1);
      } else if (this.skeuo) {
        const y = L.dockTop + 22;
        const dg = g.createLinearGradient(0, y, 0, H); dg.addColorStop(0, 'rgba(230,240,255,0.55)'); dg.addColorStop(0.4, 'rgba(150,170,190,0.45)'); dg.addColorStop(1, 'rgba(40,50,60,0.55)');
        g.fillStyle = dg; g.beginPath(); g.moveTo(14, y); g.lineTo(W - 14, y); g.lineTo(W, H - 20); g.lineTo(0, H - 20); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(14, y, W - 28, 1);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, H - 20, W, 20);
      } else if (this.hasHome && this.iosEra === 'flat') {
        const dg = g.createLinearGradient(0, L.dockTop, 0, H);
        dg.addColorStop(0, 'rgba(255,255,255,0.18)'); dg.addColorStop(1, 'rgba(255,255,255,0.34)');
        g.fillStyle = dg; g.fillRect(0, L.dockTop, W, L.dockH + 2);
        g.fillStyle = 'rgba(255,255,255,0.24)'; g.fillRect(0, L.dockTop, W, 1);
      } else if (this.hasHome && this.iosEra === 'modern') {
        g.fillStyle = 'rgba(245,245,250,0.38)'; rr(g, 8, L.dockTop + 2, W - 16, L.dockH - 4, 18); g.fill();
      } else if (this.hasHome) {
        g.fillStyle = this.glass ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.28)';
        rr(g, 8, L.dockTop + 2, W - 16, L.dockH - 4, this.glass ? 28 : 20); g.fill();
      } else {
        const x = L.dockX, y = L.dockTop, w = L.dockW, h = L.dockH;
        g.fillStyle = this.glass ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.26)'; rr(g, x, y, w, h, this.glass ? 36 : 30); g.fill();
        if (this.glass) { const hg = g.createLinearGradient(0, y, 0, y + h); hg.addColorStop(0, 'rgba(255,255,255,0.7)'); hg.addColorStop(0.5, 'rgba(255,255,255,0.1)'); hg.addColorStop(1, 'rgba(255,255,255,0.4)'); g.strokeStyle = hg; g.lineWidth = 1.2; g.stroke(); }
      }
      g.restore();
      // 页面指示 / 搜索
      if (!this.skeuo) {
        const y = L.dockTop - 18;
        if (this.iosEra === 'glass') {
          g.fillStyle = 'rgba(255,255,255,0.32)'; rr(g, W / 2 - 42, y - 12, 84, 26, 13); g.fill();
          g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.stroke();
          g.fillStyle = '#fff'; g.font = F(600, 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⌕ 搜索', W / 2, y + 1);
        } else if (this.iosEra === 'widget') {
          g.fillStyle = 'rgba(255,255,255,0.24)'; rr(g, W / 2 - 30, y - 10, 60, 21, 10); g.fill();
          g.fillStyle = '#fff'; g.font = F(500, 11); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('搜索', W / 2, y + 1);
        } else for (let i = 0; i < (this.iosEra === 'flat' ? 4 : 3); i++) {
          g.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,0.4)'; g.beginPath();
          g.arc(W / 2 - (this.iosEra === 'flat' ? 13.5 : 9) + i * 9, y, this.iosEra === 'flat' ? 2.5 : 3, 0, 7); g.fill();
        }
      } else {
        g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2 - 4, L.dockTop - 8, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(W / 2 + 6, L.dockTop - 8, 3, 0, 7); g.fill();
      }
      // 图标
      for (const ic of L.icons) {
        const sc = 1 + (1 - ie) * (ic.dock ? 0.15 : 0.6);
        const cx = ic.x + ic.s / 2, cy = ic.y + ic.s / 2;
        const ox = (cx - W / 2) * (sc - 1), oy = (cy - H / 2) * (sc - 1);
        g.save(); g.globalAlpha = ie; g.translate(cx + ox, cy + oy); g.scale(sc, sc); g.translate(-ic.s / 2, -ic.s / 2);
        if (this.skeuo && this.osv >= 4 && ic.dock) { g.save(); g.globalAlpha = 0.25 * ie; g.translate(0, ic.s * 2 + 4); g.scale(1, -1); this.icon(g, ic.k, ic.s); g.restore(); }
        this.icon(g, ic.k, ic.s);
        if (ic.label) {
          g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'top';
          g.font = F(this.skeuo ? 600 : 400, this.skeuo ? 11 : 12);
          g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = this.skeuo ? 2 : 3; g.shadowOffsetY = this.skeuo ? 1 : 0;
          g.fillText(NAMES[ic.k] || ic.k, ic.s / 2, ic.s + (this.skeuo ? 3 : 5));
        }
        g.restore();
      }
      this.statusBar(g, '#fff', 'home');
    }

    homeTap(x, y) {
      for (const ic of this.L.icons) {
        if (x >= ic.x && x <= ic.x + ic.s && y >= ic.y && y <= ic.y + ic.s + 14) {
          return this.openApp(ic.k, { x: ic.x, y: ic.y, w: ic.s, h: ic.s }, 'home');
        }
      }
    }

    // ---------- 图标 ----------
    icon(g, k, s) {
      const r = s * (this.skeuo ? 0.17 : 0.225);
      g.save();
      if (this.skeuo) { g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1.5; }
      rr(g, 0, 0, s, s, r); g.fillStyle = '#000'; g.fill();
      g.shadowColor = 'transparent';
      g.clip();
      const bg = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, s); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, s, s); };
      const W = '#fff', c = s / 2;
      g.lineCap = 'round'; g.lineJoin = 'round';
      switch (k) {
        case 'messages': bg('#6ce86f', '#22c13a'); g.fillStyle = W; g.beginPath(); g.ellipse(c, c - s * 0.02, s * 0.34, s * 0.28, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(c - s * 0.2, c + s * 0.18); g.quadraticCurveTo(c - s * 0.24, c + s * 0.32, c - s * 0.32, c + s * 0.33); g.quadraticCurveTo(c - s * 0.12, c + s * 0.32, c - s * 0.02, c + s * 0.22); g.fill(); break;
        case 'facetime': bg('#6ce86f', '#22c13a'); g.fillStyle = W; rr(g, s * 0.18, s * 0.33, s * 0.42, s * 0.34, s * 0.07); g.fill(); g.beginPath(); g.moveTo(s * 0.62, s * 0.45); g.lineTo(s * 0.82, s * 0.33); g.lineTo(s * 0.82, s * 0.67); g.lineTo(s * 0.62, s * 0.55); g.fill(); break;
        case 'phone': bg('#6ce86f', '#22c13a'); g.strokeStyle = W; g.lineWidth = s * 0.13; g.beginPath(); g.arc(c + s * 0.08, c - s * 0.08, s * 0.24, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); g.fillStyle = W; g.save(); g.translate(c + s * 0.08, c - s * 0.08); [0.62, 1.38].forEach(a => { g.save(); g.rotate(Math.PI * a); g.fillRect(s * 0.17, -s * 0.09, s * 0.14, s * 0.18); g.restore(); }); g.restore(); break;
        case 'mail': bg('#4fb8ff', '#1a6ef0'); g.fillStyle = W; rr(g, s * 0.16, s * 0.28, s * 0.68, s * 0.46, s * 0.05); g.fill(); g.strokeStyle = '#2a86f5'; g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(s * 0.18, s * 0.31); g.lineTo(c, s * 0.53); g.lineTo(s * 0.82, s * 0.31); g.stroke(); break;
        case 'safari': bg('#ffffff', '#dfe6ee'); { const cg = g.createLinearGradient(0, s * 0.12, 0, s * 0.88); cg.addColorStop(0, '#1ad1ff'); cg.addColorStop(1, '#1366e8'); g.fillStyle = cg; g.beginPath(); g.arc(c, c, s * 0.38, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * s * 0.3, c + Math.sin(a) * s * 0.3); g.lineTo(c + Math.cos(a) * s * 0.35, c + Math.sin(a) * s * 0.35); g.stroke(); } g.save(); g.translate(c, c); g.rotate(Math.PI / 4); g.fillStyle = '#ff3b30'; g.beginPath(); g.moveTo(0, -s * 0.3); g.lineTo(s * 0.06, 0); g.lineTo(-s * 0.06, 0); g.fill(); g.fillStyle = W; g.beginPath(); g.moveTo(0, s * 0.3); g.lineTo(s * 0.06, 0); g.lineTo(-s * 0.06, 0); g.fill(); g.restore(); } break;
        case 'music': case 'ipod': case 'itunes': {
          if (k === 'ipod') bg('#ff9a3c', '#e2580c'); else if (k === 'itunes') bg('#e568f2', '#9a35d6'); else bg(this.osv >= 7 ? '#ff6178' : '#ff9a3c', this.osv >= 7 ? '#f8233f' : '#e2580c');
          g.fillStyle = W; g.strokeStyle = W; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(s * 0.4, s * 0.68); g.lineTo(s * 0.4, s * 0.27); g.lineTo(s * 0.7, s * 0.21); g.lineTo(s * 0.7, s * 0.6); g.stroke();
          g.beginPath(); g.ellipse(s * 0.34, s * 0.69, s * 0.09, s * 0.07, -0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 0.64, s * 0.61, s * 0.09, s * 0.07, -0.3, 0, 7); g.fill();
          if (k === 'itunes') { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(c, c, s * 0.4, 0, 7); g.stroke(); }
          break;
        }
        case 'calendar': { bg('#ffffff', '#f2f2f2'); const d = new Date(); g.fillStyle = '#ff3b30'; g.textAlign = 'center'; g.textBaseline = 'middle';
          if (this.skeuo) { g.fillStyle = '#d33'; g.fillRect(0, 0, s, s * 0.28); g.fillStyle = W; g.font = F(600, s * 0.16); g.fillText(WEEK[d.getDay()], c, s * 0.15); }
          else { g.font = F(500, s * 0.15); g.fillText(WEEK[d.getDay()], c, s * 0.22); }
          g.fillStyle = '#111'; g.font = F(this.skeuo ? 700 : 300, s * 0.5); g.fillText(d.getDate(), c, s * 0.62); break; }
        case 'photos': { if (this.skeuo) { bg('#7ab9e8', '#2e75b8'); g.fillStyle = '#fbd84a'; g.beginPath(); g.arc(c, c, s * 0.15, 0, 7); g.fill(); for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i / 12 * Math.PI * 2); g.fillStyle = '#ffe36a'; g.beginPath(); g.ellipse(0, -s * 0.25, s * 0.07, s * 0.12, 0, 0, 7); g.fill(); g.restore(); } break; }
          bg('#ffffff', '#f4f4f4'); const cols = ['#fbbc2c', '#f57c20', '#e8384f', '#b745c9', '#6157d6', '#2f8bf0', '#3fbf6d', '#a9d13b'];
          g.globalCompositeOperation = 'multiply'; cols.forEach((col, i) => { g.save(); g.translate(c, c); g.rotate(i / 8 * Math.PI * 2); g.globalAlpha = 0.85; g.fillStyle = col; rr(g, -s * 0.09, -s * 0.38, s * 0.18, s * 0.3, s * 0.09); g.fill(); g.restore(); }); g.globalCompositeOperation = 'source-over'; break; }
        case 'camera': bg('#e6e6ea', '#9b9ba3'); g.fillStyle = '#2b2b2e'; rr(g, s * 0.15, s * 0.3, s * 0.7, s * 0.46, s * 0.08); g.fill(); g.fillRect(s * 0.38, s * 0.24, s * 0.24, s * 0.08); g.fillStyle = '#5a5a60'; g.beginPath(); g.arc(c, s * 0.53, s * 0.16, 0, 7); g.fill(); g.fillStyle = '#121214'; g.beginPath(); g.arc(c, s * 0.53, s * 0.1, 0, 7); g.fill(); break;
        case 'weather': bg('#4fb6ff', '#1867de'); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(s * 0.38, s * 0.38, s * 0.17, 0, 7); g.fill(); g.fillStyle = W; g.beginPath(); g.arc(s * 0.45, s * 0.64, s * 0.12, 0, 7); g.arc(s * 0.6, s * 0.56, s * 0.15, 0, 7); g.arc(s * 0.74, s * 0.66, s * 0.1, 0, 7); g.fill(); g.fillRect(s * 0.45, s * 0.64, s * 0.3, s * 0.12); break;
        case 'clock': { bg(this.skeuo ? '#ffffff' : '#111111', this.skeuo ? '#cfcfcf' : '#000'); const d = new Date(); g.fillStyle = W; g.beginPath(); g.arc(c, c, s * 0.4, 0, 7); g.fill();
          g.fillStyle = '#111'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(c + Math.sin(a) * s * 0.33, c - Math.cos(a) * s * 0.33, s * 0.012, 0, 7); g.fill(); }
          const hand = (a, l, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.sin(a) * l, c - Math.cos(a) * l); g.stroke(); };
          hand((d.getHours() % 12 + d.getMinutes() / 60) / 12 * Math.PI * 2, s * 0.2, s * 0.05, '#111'); hand(d.getMinutes() / 60 * Math.PI * 2, s * 0.3, s * 0.035, '#111'); hand((d.getSeconds() + d.getMilliseconds() / 1000) / 60 * Math.PI * 2, s * 0.33, s * 0.015, '#ff9500'); break; }
        case 'maps': bg('#d8f3c4', '#f5efdc'); g.strokeStyle = '#fbc93d'; g.lineWidth = s * 0.09; g.beginPath(); g.moveTo(-5, s * 0.75); g.lineTo(s * 0.5, s * 0.4); g.lineTo(s + 5, s * 0.45); g.stroke(); g.strokeStyle = '#7fb3ea'; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(s * 0.3, -5); g.lineTo(s * 0.62, s + 5); g.stroke(); g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(s * 0.68, s * 0.28, s * 0.09, 0, 7); g.fill(); break;
        case 'notes': bg(this.skeuo ? '#fff6a8' : '#ffffff', this.skeuo ? '#f5e46c' : '#f6f6f6'); if (!this.skeuo) { g.fillStyle = '#fcd34d'; g.fillRect(0, 0, s, s * 0.26); } g.strokeStyle = this.skeuo ? 'rgba(160,120,60,0.45)' : '#ddd'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(s * 0.12, s * (0.4 + i * 0.12)); g.lineTo(s * 0.88, s * (0.4 + i * 0.12)); g.stroke(); } break;
        case 'calc': bg(this.skeuo ? '#555' : '#333', this.skeuo ? '#222' : '#1a1a1a'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = j === 3 ? '#ff9500' : (i === 0 ? '#a5a5a5' : '#5b5b5d'); g.beginPath(); g.arc(s * (0.2 + j * 0.2), s * (0.2 + i * 0.2), s * 0.075, 0, 7); g.fill(); } break;
        case 'settings': { bg('#b3b3b8', '#6e6e74'); g.save(); g.translate(c, c); g.fillStyle = '#d6d6da'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.fillRect(-s * 0.04, -s * 0.36, s * 0.08, s * 0.12); } g.beginPath(); g.arc(0, 0, s * 0.27, 0, 7); g.fill(); g.fillStyle = '#7a7a80'; g.beginPath(); g.arc(0, 0, s * 0.18, 0, 7); g.fill(); g.fillStyle = '#d6d6da'; g.beginPath(); g.arc(0, 0, s * 0.08, 0, 7); g.fill(); g.restore(); break; }
        case 'appstore': bg('#3fc5ff', '#1270f2'); g.strokeStyle = W; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(s * 0.32, s * 0.72); g.lineTo(s * 0.52, s * 0.28); g.moveTo(s * 0.68, s * 0.72); g.lineTo(s * 0.48, s * 0.28); g.moveTo(s * 0.26, s * 0.58); g.lineTo(s * 0.74, s * 0.58); g.stroke(); break;
        case 'stocks': bg('#1c1c1e', '#000'); g.strokeStyle = '#34c759'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(s * 0.12, s * 0.7); g.lineTo(s * 0.32, s * 0.5); g.lineTo(s * 0.48, s * 0.6); g.lineTo(s * 0.68, s * 0.32); g.lineTo(s * 0.88, s * 0.38); g.stroke(); break;
        case 'youtube': bg('#f2f2f2', '#c9c9c9'); g.fillStyle = '#e62117'; rr(g, s * 0.16, s * 0.3, s * 0.68, s * 0.4, s * 0.1); g.fill(); g.fillStyle = W; g.beginPath(); g.moveTo(s * 0.44, s * 0.4); g.lineTo(s * 0.6, s * 0.5); g.lineTo(s * 0.44, s * 0.6); g.fill(); break;
        case 'reminders': bg('#ffffff', '#f2f2f2'); ['#ff9500', '#007aff', '#ff3b30'].forEach((col, i) => { g.strokeStyle = col; g.lineWidth = s * 0.04; g.beginPath(); g.arc(s * 0.25, s * (0.3 + i * 0.2), s * 0.06, 0, 7); g.stroke(); g.fillStyle = '#ccc'; g.fillRect(s * 0.38, s * (0.29 + i * 0.2), s * 0.42, s * 0.025); }); break;
        case 'health': bg('#ffffff', '#f4f4f4'); g.fillStyle = '#ff2d55'; g.beginPath(); g.moveTo(c, s * 0.76); g.bezierCurveTo(s * 0.1, s * 0.45, s * 0.3, s * 0.15, c, s * 0.35); g.bezierCurveTo(s * 0.7, s * 0.15, s * 0.9, s * 0.45, c, s * 0.76); g.fill(); break;
        case 'wallet': bg('#1c1c1e', '#000'); ['#34c759', '#ffcc00', '#ff9500', '#ff3b30'].forEach((col, i) => { g.fillStyle = col; rr(g, s * 0.16, s * (0.22 + i * 0.08), s * 0.68, s * 0.2, s * 0.04); g.fill(); }); g.fillStyle = '#e5e5ea'; rr(g, s * 0.16, s * 0.5, s * 0.68, s * 0.28, s * 0.05); g.fill(); break;
        case 'contacts': bg('#d9d9de', '#a7a7ae'); g.fillStyle = '#8e8e93'; g.beginPath(); g.arc(c, s * 0.4, s * 0.14, 0, 7); g.fill(); g.beginPath(); g.ellipse(c, s * 0.78, s * 0.28, s * 0.2, 0, Math.PI, 0); g.fill(); break;
        case 'files': bg('#ffffff', '#f2f2f2'); g.fillStyle = '#1a8cff'; rr(g, s * 0.16, s * 0.28, s * 0.68, s * 0.48, s * 0.06); g.fill(); g.fillStyle = '#56adff'; rr(g, s * 0.16, s * 0.24, s * 0.3, s * 0.12, s * 0.04); g.fill(); break;
        case 'tv': bg('#1c1c1e', '#000'); g.fillStyle = W; g.font = F(700, s * 0.26); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('tv', c + s * 0.08, c + s * 0.02); window.drawApple(g, c - s * 0.16, c - s * 0.02, s * 0.24, W); break;
        case 'gamecenter': bg('#f2f2f2', '#d9d9d9'); [['#ff2d55', 0.38, 0.38, 0.2], ['#5856d6', 0.62, 0.36, 0.17], ['#34c759', 0.45, 0.64, 0.16], ['#ffcc00', 0.68, 0.62, 0.13]].forEach(([col, x, y, r]) => { g.fillStyle = col; g.globalAlpha = 0.85; g.beginPath(); g.arc(s * x, s * y, s * r, 0, 7); g.fill(); }); g.globalAlpha = 1; break;
        case 'compass': bg('#1c1c1e', '#000'); g.strokeStyle = W; g.lineWidth = 1.2; g.beginPath(); g.arc(c, c, s * 0.34, 0, 7); g.stroke(); g.fillStyle = '#ff3b30'; g.beginPath(); g.moveTo(c, s * 0.2); g.lineTo(c + s * 0.07, c); g.lineTo(c - s * 0.07, c); g.fill(); g.fillStyle = W; g.beginPath(); g.moveTo(c, s * 0.8); g.lineTo(c + s * 0.07, c); g.lineTo(c - s * 0.07, c); g.fill(); break;
        default: bg('#888', '#555'); g.fillStyle = W; g.font = F(600, s * 0.4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((NAMES[k] || k)[0], c, c);
      }
      if (this.skeuo) {
        // 高光
        const hg = g.createLinearGradient(0, 0, 0, s * 0.5); hg.addColorStop(0, 'rgba(255,255,255,0.6)'); hg.addColorStop(1, 'rgba(255,255,255,0.08)');
        g.fillStyle = hg; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0); g.lineTo(s, s * 0.42); g.quadraticCurveTo(c, s * 0.56, 0, s * 0.42); g.closePath(); g.fill();
      }
      if (this.glass) {
        const hg = g.createLinearGradient(0, 0, s, s); hg.addColorStop(0, 'rgba(255,255,255,0.45)'); hg.addColorStop(0.45, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(255,255,255,0.18)');
        g.fillStyle = hg; g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5; rr(g, 0.75, 0.75, s - 1.5, s - 1.5, r); g.stroke();
      }
      g.restore();
    }

    // ---------- App ----------
    drawAppLayer(g) {
      const W = this.W, H = this.H, t = this.t, a = this.appAnim;
      let p = 1;
      if (a) { p = ease((t - a.t0) / 0.32); if (a.dir < 0) p = 1 - p; else if (p >= 1) this.appAnim = null; }
      const pull = this.appPull || 0, pk = clamp(1 + pull / H, 0.6, 1);
      const R = this.appRect, rx = R.x + (0 - R.x) * p, ry = R.y + (0 - R.y) * p, rw = R.w + (W - R.w) * p, rh = R.h + (H - R.h) * p;
      g.save();
      g.translate(W / 2, H / 2 + pull * 0.4); g.scale(pk, pk); g.translate(-W / 2, -H / 2);
      const rad = (this.modern ? 44 : 0) * p + R.w * 0.22 * (1 - p) + (pk < 1 ? 30 : 0);
      rr(g, rx, ry, rw, rh, rad); g.clip();
      if (p < 0.999) { g.save(); g.translate(rx, ry); g.scale(rw / W, rh / H); this.drawApp(g, this.app); g.restore(); g.globalAlpha = 1 - clamp(p * 2.5, 0, 1); g.save(); g.translate(rx, ry); g.scale(rw / R.w, rh / R.h); this.icon(g, this.app, R.w); g.restore(); g.globalAlpha = 1; }
      else this.drawApp(g, this.app);
      g.restore();
      if (!this.hasHome) { g.fillStyle = this.appDark() ? '#fff' : '#000'; rr(g, W / 2 - 67, H - 13, 134, 5, 2.5); g.fill(); }
    }
    appDark() { return ['clock', 'calc', 'camera', 'stocks', 'music', 'compass', 'wallet', 'tv'].includes(this.app); }

    navBar(g, title, dark) {
      const W = this.W, top = this.L.statusH;
      if (this.skeuo) {
        const gr = g.createLinearGradient(0, top, 0, top + 44); gr.addColorStop(0, '#b0bccd'); gr.addColorStop(0.5, '#8a9bb3'); gr.addColorStop(0.51, '#7c8ea8'); gr.addColorStop(1, '#6d7f9c');
        g.fillStyle = gr; g.fillRect(0, top, W, 44); g.fillStyle = '#2e3d52'; g.fillRect(0, top + 43, W, 1);
        g.fillStyle = '#fff'; g.font = F(700, 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowOffsetY = -1; g.fillText(title, W / 2, top + 22); g.shadowColor = 'transparent';
        return top + 44;
      }
      if (this.osv >= 11) {
        g.fillStyle = dark ? '#fff' : '#000'; g.font = F(700, 34); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(title, 16, top + 52);
        return top + 66;
      }
      g.fillStyle = dark ? '#111' : '#f7f7f7'; g.fillRect(0, top - 20, W, 64); g.fillStyle = dark ? '#333' : '#d0d0d0'; g.fillRect(0, top + 43, W, 0.5);
      g.fillStyle = dark ? '#fff' : '#000'; g.font = F(600, 17); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, W / 2, top + 22);
      return top + 44;
    }

    wrap(g, text, x, y, maxW, lh, maxLines) {
      let line = '', n = 0;
      for (const ch of text) {
        const test = line + ch;
        if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y + n * lh); line = ch; n++; if (maxLines && n >= maxLines) return n; }
        else line = test;
      }
      if (line) { g.fillText(line, x, y + n * lh); n++; }
      return n;
    }

    drawApp(g, k) {
      const W = this.W, H = this.H, t = this.t, d = this.d;
      const dark = this.appDark();
      g.fillStyle = dark ? '#000' : (this.skeuo ? '#ffffff' : '#f2f2f7'); g.fillRect(0, 0, W, H);
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      if (k === 'clock') {
        const now = new Date(), cx = W / 2, cy = H * 0.38, R = Math.min(W * 0.36, H * 0.25);
        g.fillStyle = '#1c1c1e'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = F(400, R * 0.15);
        for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(i, cx + Math.sin(a) * R * 0.8, cy - Math.cos(a) * R * 0.8); }
        g.lineCap = 'round';
        const hand = (a, l, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); g.stroke(); };
        hand((now.getHours() % 12 + now.getMinutes() / 60) / 12 * Math.PI * 2, R * 0.5, 6, '#fff');
        hand((now.getMinutes() + now.getSeconds() / 60) / 60 * Math.PI * 2, R * 0.72, 4, '#fff');
        hand((now.getSeconds() + now.getMilliseconds() / 1000) / 60 * Math.PI * 2, R * 0.8, 1.5, '#ff9f0a');
        g.fillStyle = '#ff9f0a'; g.beginPath(); g.arc(cx, cy, 4, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = F(200, 52); g.fillText(now.toTimeString().slice(0, 8), cx, H * 0.7);
        g.font = F(400, 16); g.fillStyle = '#8e8e93'; g.fillText('北京 · 今天', cx, H * 0.7 + 40);
        this.tabBar(g, ['世界时钟', '闹钟', '秒表', '计时器'], 0, true);
      } else if (k === 'calc') this.drawCalc(g);
      else if (k === 'camera') this.drawCamera(g);
      else if (k === 'photos') {
        const y0 = this.navBar(g, '照片', false), n = W > 600 ? 8 : 4, s = (W - (n + 1) * 2) / n;
        const shots = this.photos.concat(Array.from({ length: 24 }, (_, i) => ({ h: (i * 47) % 360, l: 40 + (i * 13) % 30 })));
        shots.slice(0, 24).forEach((p, i) => {
          const x = 2 + (i % n) * (s + 2), y = y0 + 4 + Math.floor(i / n) * (s + 2);
          const gr = g.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, `hsl(${p.h},70%,${p.l + 15}%)`); gr.addColorStop(1, `hsl(${(p.h + 40) % 360},60%,${p.l - 10}%)`);
          g.fillStyle = gr; g.fillRect(x, y, s, s);
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + s * 0.7, y + s * 0.3, s * 0.12, 0, 7); g.fill();
          g.fillStyle = `hsla(${(p.h + 180) % 360},40%,25%,0.6)`; g.beginPath(); g.moveTo(x, y + s); g.lineTo(x + s * 0.4, y + s * 0.55); g.lineTo(x + s * 0.7, y + s * 0.8); g.lineTo(x + s, y + s * 0.6); g.lineTo(x + s, y + s); g.fill();
        });
      } else if (k === 'settings') {
        let y = this.navBar(g, this.skeuo ? '关于本机' : '关于本机', false) + 18;
        const installedVersion = this.firmwareVersion || d.os;
        const installedFamily = this.firmwareFamily || (d.family === 'apple-watch' ? 'watchOS' : (d.family === 'ipad' ? 'iPadOS' : 'iOS'));
        const rows = [['名称', installedFamily === 'watchOS' ? 'Apple Watch' : (installedFamily === 'iPod' ? 'iPod' : installedFamily === 'iPadOS' ? 'iPad' : 'iPhone')], ['型号名称', d.name], ['软件版本', installedVersion], ['系统类型', installedFamily], ['容量', d.storage.split('/')[0].trim().replace(' 起', '')], ['芯片', d.chip.split('（')[0]], ['上市日期', d.date], ['屏幕', d.display.inch + ' 英寸'], ['序列号', 'F' + d.id.length + 'K' + d.year + 'MUSEUM']];
        g.fillStyle = '#fff'; rr(g, this.skeuo ? 10 : (this.osv >= 11 ? 16 : 0), y, W - (this.skeuo ? 20 : this.osv >= 11 ? 32 : 0), rows.length * 44, this.skeuo ? 10 : (this.osv >= 11 ? 10 : 0)); g.fill();
        if (this.skeuo) { g.strokeStyle = '#bbb'; g.lineWidth = 1; g.stroke(); }
        rows.forEach(([a, b], i) => {
          const ry = y + i * 44 + 27;
          g.fillStyle = '#000'; g.font = F(this.skeuo ? 700 : 400, 16); g.textAlign = 'left'; g.fillText(a, 30, ry);
          g.fillStyle = this.skeuo ? '#385487' : '#8e8e93'; g.font = F(400, 15); g.textAlign = 'right'; g.fillText(b, W - 30, ry);
          if (i < rows.length - 1) { g.fillStyle = '#e0e0e0'; g.fillRect(30, y + (i + 1) * 44, W - 46, 0.6); }
        });
      } else if (k === 'notes') {
        if (this.skeuo) { g.fillStyle = '#fdf6b4'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(160,120,60,0.35)'; for (let y = 100; y < H; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.strokeStyle = 'rgba(200,80,80,0.4)'; g.beginPath(); g.moveTo(26, 64); g.lineTo(26, H); g.stroke(); }
        const y0 = this.navBar(g, '备忘录', false);
        g.fillStyle = this.skeuo ? '#3b2a12' : '#111'; g.font = F(700, 20); g.textAlign = 'left'; g.fillText(d.name + ' 展品笔记', 32, y0 + 32);
        g.font = F(400, 15); g.fillStyle = this.skeuo ? '#4a3618' : '#333';
        let y = y0 + 64; d.intro.forEach(p => { y += this.wrap(g, p, 32, y, W - 56, 26, 9) * 26 + 10; });
      } else if (k === 'weather') {
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2f7fe0'); gr.addColorStop(1, '#79c2ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = F(400, 30); g.fillText('库比蒂诺', W / 2, H * 0.17);
        g.font = F(100, 96); g.fillText('22°', W / 2 + 12, H * 0.17 + 100); g.font = F(500, 18); g.fillText('晴  最高 26° 最低 14°', W / 2, H * 0.17 + 134);
        g.fillStyle = 'rgba(255,255,255,0.2)'; rr(g, 16, H * 0.45, W - 32, 120, 14); g.fill();
        for (let i = 0; i < 6; i++) { const x = 16 + (W - 32) / 6 * (i + 0.5); g.fillStyle = '#fff'; g.font = F(500, 14); g.fillText(i === 0 ? '现在' : ((new Date().getHours() + i) % 24) + '时', x, H * 0.45 + 30); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(x, H * 0.45 + 60, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText(22 + (i < 3 ? i : 5 - i) + '°', x, H * 0.45 + 98); }
      } else if (k === 'messages') {
        const y0 = this.navBar(g, '信息', false);
        const blue = this.osv >= 5 ? '#0a84ff' : '#6ed05a';
        const msgs = [[0, '这就是传说中的 ' + d.name + ' 吗？'], [1, '没错！' + d.year + ' 年发布。'], [0, d.tagline.replace(/[“”]/g, '')], [1, '亮点：' + d.highlights.slice(0, 2).join('、')], [0, '太酷了 😎']];
        let y = y0 + 20; g.font = F(400, 15);
        msgs.forEach(([me, s]) => {
          const maxW = W * 0.62; let lines = [], line = '';
          for (const ch of s) { if (g.measureText(line + ch).width > maxW) { lines.push(line); line = ch; } else line += ch; }
          lines.push(line);
          const w = Math.max(...lines.map(l => g.measureText(l).width)) + 24, h = lines.length * 20 + 14;
          const x = me ? W - w - 12 : 12;
          g.fillStyle = me ? blue : (this.skeuo ? '#e5e5ea' : '#e9e9eb'); rr(g, x, y, w, h, 17); g.fill();
          g.fillStyle = me ? '#fff' : '#000'; g.textAlign = 'left'; lines.forEach((l, i) => g.fillText(l, x + 12, y + 22 + i * 20));
          y += h + 10;
        });
      } else if (k === 'phone') {
        const y0 = this.L.statusH + 40;
        g.fillStyle = '#000'; g.textAlign = 'center'; g.font = F(300, 34); g.fillText(this.dial || ' ', W / 2, y0 + 50);
        const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'], sub = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '', '+', ''];
        const r = Math.min(38, W * 0.1, (H - 230) / 12), gx = W / 2, top = y0 + 110;
        keys.forEach((kk, i) => {
          const x = gx + ((i % 3) - 1) * r * 2.6, y = top + Math.floor(i / 3) * r * 2.4;
          g.fillStyle = this.skeuo ? '#d5d8de' : '#e5e5ea'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
          g.fillStyle = '#000'; g.font = F(400, r * 0.9); g.textBaseline = 'middle'; g.fillText(kk, x, y - (sub[i] ? 5 : 0)); g.font = F(600, 9); g.fillText(sub[i], x, y + r * 0.45); g.textBaseline = 'alphabetic';
        });
        const cy = top + 4 * r * 2.4; g.fillStyle = '#34c759'; g.beginPath(); g.arc(gx, cy, r, 0, 7); g.fill();
        g.save(); g.translate(gx - 30, cy - 30); this.iconGlyphPhone(g); g.restore();
        this.phoneKeys = { keys, r, gx, top, cy };
      } else if (k === 'music' || k === 'ipod') {
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(1, '#0a0a0f'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const s = Math.min(W - 80, H * 0.42), x = (W - s) / 2, y = this.L.statusH + 50;
        const ag = g.createLinearGradient(x, y, x + s, y + s); ag.addColorStop(0, '#ff5f6d'); ag.addColorStop(1, '#5b3df5'); g.fillStyle = ag; rr(g, x, y, s, s, 12); g.fill();
        window.drawApple(g, W / 2, y + s / 2, s * 0.4, 'rgba(255,255,255,0.85)');
        g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = F(700, 20); g.fillText('Think Different', x, y + s + 44);
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = F(400, 16); g.fillText('iPhone 博物馆 · ' + d.year, x, y + s + 68);
        if (this.playing) this.musicT += 0.03;
        const pr = (this.musicT % 200) / 200;
        g.fillStyle = 'rgba(255,255,255,0.25)'; rr(g, x, y + s + 92, s, 5, 2.5); g.fill(); g.fillStyle = '#fff'; rr(g, x, y + s + 92, s * pr, 5, 2.5); g.fill();
        const by = y + s + 150; g.fillStyle = '#fff';
        if (this.playing) { g.fillRect(W / 2 - 12, by - 16, 8, 32); g.fillRect(W / 2 + 4, by - 16, 8, 32); }
        else { g.beginPath(); g.moveTo(W / 2 - 10, by - 18); g.lineTo(W / 2 + 16, by); g.lineTo(W / 2 - 10, by + 18); g.fill(); }
        [-1, 1].forEach(sd => { g.save(); g.translate(W / 2 + sd * 90, by); g.scale(sd, 1); g.beginPath(); g.moveTo(-12, -12); g.lineTo(2, 0); g.lineTo(-12, 12); g.moveTo(2, -12); g.lineTo(16, 0); g.lineTo(2, 12); g.fill(); g.restore(); });
        this.musicBtn = { x: W / 2, y: by };
      } else if (k === 'safari') {
        const top = this.L.statusH;
        g.fillStyle = this.skeuo ? '#8b9db4' : '#f7f7f7'; g.fillRect(0, 0, W, top + 46);
        g.fillStyle = '#fff'; rr(g, 10, top + 8, W - 20, 30, this.skeuo ? 6 : 10); g.fill();
        g.fillStyle = '#555'; g.font = F(400, 14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🔒 apple.com.cn', W / 2, top + 23);
        g.fillStyle = '#fff'; g.fillRect(0, top + 46, W, H); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
        g.font = F(700, 32); g.fillText(d.name, W / 2, top + 130); g.font = F(400, 16); g.fillStyle = '#6e6e73'; this.wrap(g, d.tagline, W / 2, top + 160, W - 40, 22); g.textAlign = 'center';
        g.fillStyle = '#0071e3'; g.font = F(400, 15); g.fillText('进一步了解 ›     购买 ›', W / 2, top + 210);
        const ac = new THREE.Color(this.accent).getStyle();
        const pw = Math.min(W * 0.4, H * 0.3);
        g.fillStyle = ac; rr(g, W / 2 - pw / 2, top + 240, pw, pw * 2, 24); g.fill(); g.fillStyle = '#111'; rr(g, W / 2 - pw / 2 + 6, top + 246, pw - 12, pw * 2 - 12, 18); g.fill();
      } else if (k === 'maps') {
        g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, H);
        g.strokeStyle = '#fff'; g.lineWidth = 8; for (let i = -2; i < 12; i++) { g.beginPath(); g.moveTo(i * 60, 0); g.lineTo(i * 60 + 200, H); g.stroke(); g.beginPath(); g.moveTo(0, i * 80); g.lineTo(W, i * 80 - 120); g.stroke(); }
        g.fillStyle = '#c6e8b6'; g.beginPath(); g.ellipse(W * 0.7, H * 0.3, 70, 50, 0.3, 0, 7); g.fill();
        g.fillStyle = '#a9d4f5'; g.beginPath(); g.ellipse(W * 0.2, H * 0.7, 90, 40, -0.4, 0, 7); g.fill();
        g.strokeStyle = '#f9c74f'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, H * 0.55); g.bezierCurveTo(W * 0.3, H * 0.45, W * 0.6, H * 0.65, W, H * 0.5); g.stroke();
        const pulse = (t * 1.2) % 1; g.fillStyle = `rgba(0,122,255,${0.35 * (1 - pulse)})`; g.beginPath(); g.arc(W / 2, H / 2, 10 + pulse * 30, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 10, 0, 7); g.fill(); g.fillStyle = '#007aff'; g.beginPath(); g.arc(W / 2, H / 2, 7, 0, 7); g.fill();
        g.fillStyle = '#333'; g.font = F(600, 13); g.textAlign = 'center'; g.fillText('Apple Park', W * 0.7, H * 0.3 + 4);
      } else {
        const y0 = this.navBar(g, NAMES[k] || k, dark);
        g.save(); g.translate(W / 2 - 40, H * 0.36); this.icon(g, k, 80); g.restore();
        g.fillStyle = dark ? '#fff' : '#000'; g.textAlign = 'center'; g.font = F(600, 20); g.fillText(NAMES[k] || k, W / 2, H * 0.36 + 116);
        g.fillStyle = '#8e8e93'; g.font = F(400, 14); g.fillText('博物馆展品 · 此 App 仅展示界面', W / 2, H * 0.36 + 142);
      }
      // 状态栏（App 内）
      if (k !== 'camera') this.statusBar(g, dark || k === 'weather' || k === 'music' || k === 'ipod' ? '#fff' : '#000', 'app');
    }
    iconGlyphPhone(g) { g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(32, 28, 13, Math.PI * 0.62, Math.PI * 1.38); g.stroke(); }
    tabBar(g, items, sel, dark) {
      const W = this.W, H = this.H, y = H - (this.hasHome ? 50 : 84);
      g.fillStyle = dark ? '#121212' : '#f7f7f7'; g.fillRect(0, y, W, H - y);
      items.forEach((s, i) => { g.fillStyle = i === sel ? '#ff9f0a' : '#8e8e93'; g.font = F(500, 11); g.textAlign = 'center'; g.fillText(s, W / items.length * (i + 0.5), y + 34); g.beginPath(); g.arc(W / items.length * (i + 0.5), y + 16, 7, 0, 7); g.fill(); });
    }

    calcKeys() {
      const W = this.W, H = this.H, gap = Math.min(W * 0.04, 14), s = Math.min((W - gap * 5) / 4, H * 0.62 / 5 - gap), x0 = (W - 4 * s - 3 * gap) / 2;
      const rows = [['C', '±', '%', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['0', '.', '=']];
      const bottom = H - (this.hasHome ? 18 : 40), keys = [];
      rows.forEach((row, ri) => {
        const y = bottom - (rows.length - ri) * (s + gap) + gap;
        let x = x0;
        row.forEach(k => { const w = k === '0' ? s * 2 + gap : s; keys.push({ k, x, y, w, h: s }); x += w + gap; });
      });
      return keys;
    }
    drawCalc(g) {
      const W = this.W, keys = this.calcKeys();
      const top = keys[0].y;
      g.fillStyle = '#fff'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
      let disp = this.calc.disp; let fs = 86; g.font = F(200, fs); while (g.measureText(disp).width > W - 40 && fs > 30) { fs -= 4; g.font = F(200, fs); }
      g.fillText(disp, W - 22, top - 16);
      for (const b of keys) {
        const op = '÷×−+='.includes(b.k), fn = 'C±%'.includes(b.k);
        const active = op && this.calc.op === b.k && this.calc.fresh;
        g.fillStyle = active ? '#fff' : op ? '#ff9f0a' : fn ? '#a5a5a5' : '#333';
        if (this.skeuo) { const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, op ? '#ffb340' : fn ? '#c8c8c8' : '#5a5a5a'); gr.addColorStop(1, op ? '#e07b00' : fn ? '#8a8a8a' : '#2a2a2a'); g.fillStyle = gr; rr(g, b.x, b.y, b.w, b.h, 8); }
        else rr(g, b.x, b.y, b.w, b.h, b.h / 2);
        g.fill();
        g.fillStyle = active ? '#ff9f0a' : fn ? '#000' : '#fff'; g.font = F(400, b.h * 0.42); g.textAlign = b.k === '0' ? 'left' : 'center'; g.textBaseline = 'middle';
        g.fillText(b.k === 'C' && this.calc.disp === '0' ? 'AC' : b.k, b.k === '0' ? b.x + b.h * 0.38 : b.x + b.w / 2, b.y + b.h / 2 + 1);
      }
    }
    calcPress(k) {
      const c = this.calc, num = parseFloat(c.disp);
      const apply = (a, b, op) => op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? (b === 0 ? NaN : a / b) : b;
      const fmt = v => { if (!isFinite(v)) return '错误'; const s = parseFloat(v.toPrecision(10)).toString(); return s.length > 11 ? v.toExponential(4) : s; };
      if (/[0-9]/.test(k)) { c.disp = c.fresh || c.disp === '0' ? k : (c.disp.length < 10 ? c.disp + k : c.disp); c.fresh = false; }
      else if (k === '.') { if (c.fresh) { c.disp = '0.'; c.fresh = false; } else if (!c.disp.includes('.')) c.disp += '.'; }
      else if (k === 'C') { if (c.disp === '0') { c.acc = null; c.op = null; } c.disp = '0'; c.fresh = true; }
      else if (k === '±') c.disp = fmt(-num);
      else if (k === '%') c.disp = fmt(num / 100);
      else if (k === '=') { if (c.op !== null && c.acc !== null) { c.disp = fmt(apply(c.acc, num, c.op)); c.acc = null; c.op = null; c.fresh = true; } }
      else { if (c.op && !c.fresh && c.acc !== null) c.disp = fmt(apply(c.acc, num, c.op)); c.acc = parseFloat(c.disp); c.op = k; c.fresh = true; }
    }

    drawCamera(g) {
      if (this.cameraLensRemoved) { g.fillStyle='#000'; g.fillRect(0,0,this.W,this.H); g.fillStyle='#fff'; g.font='16px sans-serif'; g.textAlign='center'; g.fillText('无摄像头',this.W/2,this.H/2); return; }
      const W = this.W, H = this.H, t = this.t;
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const top = this.modern ? Math.min(100, H * 0.12) : 44, vh = this.modern ? Math.min(W * 4 / 3, H - top - 150) : H - top - 96;
      // 取景画面：一个缓慢移动的风景
      g.save(); g.beginPath(); g.rect(0, top, W, vh); g.clip();
      const sky = g.createLinearGradient(0, top, 0, top + vh); sky.addColorStop(0, '#5aa9ff'); sky.addColorStop(0.6, '#cfe8ff'); sky.addColorStop(1, '#ffe7c2'); g.fillStyle = sky; g.fillRect(0, top, W, vh);
      const sway = Math.sin(t * 0.6) * 12;
      g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(W * 0.72 + sway * 0.3, top + vh * 0.25, 26, 0, 7); g.fill();
      g.fillStyle = '#6f8fb8'; g.beginPath(); g.moveTo(-20, top + vh * 0.7); g.lineTo(W * 0.3 + sway, top + vh * 0.42); g.lineTo(W * 0.6 + sway, top + vh * 0.62); g.lineTo(W * 0.85 + sway, top + vh * 0.48); g.lineTo(W + 20, top + vh * 0.7); g.lineTo(W + 20, top + vh); g.lineTo(-20, top + vh); g.fill();
      g.fillStyle = '#3f7d4a'; g.beginPath(); g.moveTo(-20, top + vh * 0.8); g.quadraticCurveTo(W * 0.5 + sway * 2, top + vh * 0.62, W + 20, top + vh * 0.82); g.lineTo(W + 20, top + vh); g.lineTo(-20, top + vh); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.8;
      for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(W * i / 3, top); g.lineTo(W * i / 3, top + vh); g.stroke(); g.beginPath(); g.moveTo(0, top + vh * i / 3); g.lineTo(W, top + vh * i / 3); g.stroke(); }
      if (this.shot && t - this.shot < 0.25) { g.fillStyle = `rgba(255,255,255,${1 - (t - this.shot) / 0.25})`; g.fillRect(0, top, W, vh); }
      g.restore();
      // 控件
      g.fillStyle = '#ffd60a'; g.font = F(600, 13); g.textAlign = 'center'; g.textBaseline = 'middle';
      const modes = ['延时摄影', '视频', '照片', '人像', '全景'];
      const my = top + vh + 22; modes.forEach((m, i) => { g.fillStyle = i === 2 ? '#ffd60a' : '#fff'; g.fillText(m, W / 2 + (i - 2) * 64, my); });
      if (this.modern) { g.fillStyle = 'rgba(255,255,255,0.15)'; rr(g, W / 2 - 66, top + vh - 46, 132, 32, 16); g.fill(); g.fillStyle = '#fff'; g.font = F(600, 12); ['.5', '1×', '2', '4'].forEach((z, i) => { g.fillStyle = i === 1 ? '#ffd60a' : '#fff'; g.fillText(z, W / 2 - 48 + i * 32, top + vh - 30); }); }
      const sy = H - (this.modern ? 100 : 52);
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, sy, 33, 0, 7); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, sy, 27, 0, 7); g.fill();
      const last = this.photos[0];
      if (last) { g.fillStyle = `hsl(${last.h},60%,55%)`; rr(g, 34, sy - 22, 44, 44, 8); g.fill(); } else { g.strokeStyle = '#555'; g.lineWidth = 1; rr(g, 34, sy - 22, 44, 44, 8); g.stroke(); }
      this.shutterPos = { x: W / 2, y: sy };
      if (this.modern) this.statusBar(g, '#fff', 'app');
      else { g.fillStyle = '#fff'; g.font = F(600, 14); g.fillText('⚡ 自动', 44, 32); }
    }
    shutter() { this.shot = this.t; this.photos.unshift({ h: Math.floor(Math.random() * 360), l: 50 }); }

    appTap(x, y) {
      const k = this.app;
      if (k === 'calc') { for (const b of this.calcKeys()) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) this.calcPress(b.k); }
      else if (k === 'camera' && this.shutterPos && Math.hypot(x - this.shutterPos.x, y - this.shutterPos.y) < 38) this.shutter();
      else if (k === 'phone' && this.phoneKeys) {
        const p = this.phoneKeys;
        p.keys.forEach((kk, i) => { const bx = p.gx + ((i % 3) - 1) * p.r * 2.6, by = p.top + Math.floor(i / 3) * p.r * 2.4; if (Math.hypot(x - bx, y - by) < p.r) this.dial = (this.dial + kk).slice(-13); });
        if (Math.hypot(x - p.gx, y - p.cy) < p.r) this.dial = this.dial ? '' : '10086';
      } else if ((k === 'music' || k === 'ipod') && this.musicBtn && Math.hypot(x - this.musicBtn.x, y - this.musicBtn.y) < 30) this.playing = !this.playing;
    }

    // ---------- HUD ----------
    drawHUD(g) {
      const W = this.W, H = this.H, h = this.hud, e = this.t - h.t0;
      if (e > 1.6) { this.hud = null; return; }
      const a = clamp(e / 0.12, 0, 1) * clamp((1.6 - e) / 0.3, 0, 1);
      g.save(); g.globalAlpha = a;
      if (this.isl && h.type === 'mute') { g.restore(); return; }
      if (this.osv >= 13) {
        if (h.type === 'vol') {
          const x = 10, y = H * 0.18, w = 44 * 0 + 12, hh = 150;
          g.fillStyle = 'rgba(40,40,40,0.55)'; rr(g, x, y, w, hh, 6); g.fill();
          g.fillStyle = '#fff'; rr(g, x, y + hh * (1 - this.vol), w, hh * this.vol, 6); g.fill();
        } else {
          const w = 170, x = W / 2 - w / 2, y = this.notch ? 44 : 30;
          g.fillStyle = 'rgba(30,30,30,0.85)'; rr(g, x, y, w, 40, 20); g.fill();
          g.fillStyle = this.muted ? '#ff453a' : '#fff'; g.font = F(600, 14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(this.muted ? '🔕 静音模式 开' : '🔔 响铃', W / 2, y + 20);
        }
      } else {
        const s = 154, x = W / 2 - s / 2, y = H / 2 - s / 2 - 20;
        g.fillStyle = this.skeuo ? 'rgba(0,0,0,0.55)' : 'rgba(235,235,235,0.92)'; rr(g, x, y, s, s, 14); g.fill();
        const fg = this.skeuo ? '#fff' : '#333';
        g.fillStyle = fg; g.strokeStyle = fg;
        if (h.type === 'vol' || (h.type === 'mute' && !this.muted)) {
          // 喇叭/铃铛
          g.beginPath(); g.moveTo(W / 2 - 22, y + 50); g.lineTo(W / 2 - 12, y + 50); g.lineTo(W / 2 + 4, y + 36); g.lineTo(W / 2 + 4, y + 84); g.lineTo(W / 2 - 12, y + 70); g.lineTo(W / 2 - 22, y + 70); g.fill();
          g.lineWidth = 3; g.beginPath(); g.arc(W / 2 + 6, y + 60, 12, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(W / 2 + 6, y + 60, 20, -0.8, 0.8); g.stroke();
        } else {
          g.beginPath(); g.moveTo(W / 2 - 20, y + 74); g.quadraticCurveTo(W / 2 - 18, y + 36, W / 2, y + 36); g.quadraticCurveTo(W / 2 + 18, y + 36, W / 2 + 20, y + 74); g.closePath(); g.fill();
          g.strokeStyle = '#ff3b30'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2 - 28, y + 30); g.lineTo(W / 2 + 28, y + 86); g.stroke();
        }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = F(600, 14); g.fillStyle = fg;
        if (h.type === 'vol') {
          g.fillText('铃声', W / 2, y + 112);
          const n = 16, bw = (s - 32) / n;
          for (let i = 0; i < n; i++) { g.globalAlpha = a * (i < Math.round(this.vol * n) ? 1 : 0.25); g.fillRect(x + 16 + i * bw, y + 128, bw - 1.5, 6); }
        } else g.fillText(this.muted ? '静音' : '响铃', W / 2, y + 118);
      }
      g.restore();
    }

    drawPowerMenu(g) {
      const W = this.W, H = this.H;
      g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(0, 0, W, H);
      const k = this.pmKnobRect(), ty = k.y - 4, tw = W - 40;
      g.fillStyle = this.skeuo ? 'rgba(30,30,30,0.85)' : 'rgba(255,255,255,0.22)'; rr(g, 20, ty, tw, 64, this.skeuo ? 10 : 32); g.fill();
      g.fillStyle = '#fff'; g.font = F(400, 18); g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 1 - this.pmKnob;
      g.fillText('滑动来关机', W / 2 + 26, ty + 32); g.globalAlpha = 1;
      if (this.skeuo) { const gr = g.createLinearGradient(0, k.y, 0, k.y + k.h); gr.addColorStop(0, '#ff6a5c'); gr.addColorStop(1, '#c4180c'); g.fillStyle = gr; rr(g, k.x, k.y, k.w, k.h, 8); g.fill(); }
      else { g.fillStyle = '#fff'; g.beginPath(); g.arc(k.x + k.w / 2, k.y + k.h / 2, k.w / 2, 0, 7); g.fill(); }
      g.strokeStyle = this.skeuo ? '#fff' : '#ff3b30'; g.lineWidth = 3; g.lineCap = 'round';
      const cx = k.x + k.w / 2, cy = k.y + k.h / 2; g.beginPath(); g.arc(cx, cy + 1, 11, -Math.PI * 0.32, Math.PI * 1.32); g.stroke(); g.beginPath(); g.moveTo(cx, cy - 13); g.lineTo(cx, cy - 2); g.stroke();
      const c = this.pmCancelRect();
      if (this.skeuo) { const gr = g.createLinearGradient(0, c.y, 0, c.y + c.h); gr.addColorStop(0, '#6a6a6a'); gr.addColorStop(1, '#2a2a2a'); g.fillStyle = gr; rr(g, c.x, c.y, c.w, c.h, 10); g.fill(); g.fillStyle = '#fff'; g.font = F(700, 18); g.fillText('取消', W / 2, c.y + c.h / 2); }
      else { g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(W / 2, c.y + c.h / 2, c.w / 2, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W / 2 - 9, c.y + c.h / 2 - 9); g.lineTo(W / 2 + 9, c.y + c.h / 2 + 9); g.moveTo(W / 2 + 9, c.y + c.h / 2 - 9); g.lineTo(W / 2 - 9, c.y + c.h / 2 + 9); g.stroke(); g.fillStyle = '#fff'; g.font = F(400, 14); g.fillText('取消', W / 2, c.y + c.h + 16); }
    }

    // ---------- 刘海 / 灵动岛 ----------
    drawCutout(g) {
      const W = this.W;
      if (this.notch) {
        const [nw, nh] = this.notch, x0 = (W - nw) / 2, x1 = (W + nw) / 2;
        g.fillStyle = '#000'; g.beginPath();
        g.moveTo(x0 - 6, 0); g.quadraticCurveTo(x0, 0, x0, 6); g.lineTo(x0, nh - 20); g.quadraticCurveTo(x0, nh, x0 + 20, nh);
        g.lineTo(x1 - 20, nh); g.quadraticCurveTo(x1, nh, x1, nh - 20); g.lineTo(x1, 6); g.quadraticCurveTo(x1, 0, x1 + 6, 0); g.closePath(); g.fill();
      }
      if (this.isl) {
        const I = this.isl, top = this.island[2], x = W / 2 - I.w / 2;
        g.fillStyle = '#000'; rr(g, x, top, I.w, I.h, I.h / 2); g.fill();
        // 摄像头镜片反光
        g.fillStyle = '#0d1020'; g.beginPath(); g.arc(W / 2 + this.island[0] / 2 - this.island[1] / 2, top + this.island[1] / 2, this.island[1] * 0.2, 0, 7); g.fill();
        const e = this.t - (I.modeT || 0);
        if (I.mode && I.w > this.island[0] + 20) {
          g.save(); g.globalAlpha = clamp(e / 0.25, 0, 1); g.textBaseline = 'middle';
          const cy = top + I.h / 2;
          if (I.mode === 'unlock') { g.fillStyle = '#fff'; this.padlock(g, x + 22, cy, 5.5, e > 0.3); }
          if (I.mode === 'mute') {
            g.fillStyle = this.muted ? '#ff453a' : '#fff'; g.beginPath(); g.arc(x + 24, cy, 12, 0, 7); g.globalAlpha *= 0.25; g.fill(); g.globalAlpha = clamp(e / 0.25, 0, 1);
            g.font = F(600, 13); g.textAlign = 'center'; g.fillText(this.muted ? '🔕' : '🔔', x + 24, cy + 1);
            g.textAlign = 'right'; g.fillStyle = this.muted ? '#ff453a' : '#fff'; g.fillText(this.muted ? '静音模式' : '响铃', x + I.w - 18, cy + 1);
          }
          if (I.mode === 'flash') { g.fillStyle = '#ffd60a'; g.font = F(600, 13); g.textAlign = 'left'; g.fillText('🔦 手电筒' + (this.flashlight ? '已打开' : ''), x + 16, cy + 1); }
          g.restore();
        }
      }
    }
  }


  // ---------- 时代软件与游戏扩展接口 ----------
  PhoneOS.prototype.installMuseumApp = function (app) {
    this.museumInstalled = this.museumInstalled || [];
    if (!this.museumInstalled.includes(app.id)) this.museumInstalled.push(app.id);
    if (!this.apps.grid.includes(app.id) && !this.apps.dock.includes(app.id)) this.apps.grid.push(app.id);
    if (app.name) NAMES[app.id] = app.name;
    this.layout(); this.lastDraw = -1; this.dirtyOff = true;
    return true;
  };
  PhoneOS.prototype.drawMuseumGame = function (g, k) {
    const app = window.MUSEUM_SOFTWARE_BY_ID && window.MUSEUM_SOFTWARE_BY_ID[k];
    if (k === 'virtualmachine') { this.drawVirtualMachine(g); return true; }
    if (!app || app.type !== 'game') return false;
    const W=this.W,H=this.H,score=this.museumScores?.[k]||0,dark=this.osv<7;
    const bg=dark?'#17243a':'#101b32',accent=app.color||'#ffcc66';
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
    g.font=F(700,Math.min(25,W*.075));g.fillText(app.name,W/2,this.L.statusH+44);
    g.font=F(500,14);g.fillStyle='#b9c8df';g.fillText(app.year+' 年 · 时代游戏体验',W/2,this.L.statusH+70);
    const top=this.L.statusH+105, bottom=H-72, mid=(top+bottom)/2;
    g.fillStyle='#1d3152';rr(g,14,top,W-28,bottom-top,18);g.fill();
    g.fillStyle=accent;
    if(k.includes('flappy')||k.includes('doodle')) {
      for(let n=0;n<4;n++){const x= W*.2+n*W*.19;rr(g,x,top+35+(n%2)*65,14,85,6);g.fill();}
      g.beginPath();g.arc(W*.5,mid,18,0,Math.PI*2);g.fill();
    } else if(k.includes('angry')||k.includes('cutrope')) {
      g.beginPath();g.arc(W*.35,mid,22,0,Math.PI*2);g.fill();rr(g,W*.58,mid-34,42,68,5);g.fill();
    } else if(k.includes('fruit')||k.includes('ninja')) {
      for(let n=0;n<5;n++){g.beginPath();g.arc(W*(.2+n*.15),mid+Math.sin(n+score)*36,13+n%2*5,0,7);g.fill();}
    } else {
      for(let n=0;n<9;n++){const x=W*.25+(n%3)*W*.25,y=mid-55+Math.floor(n/3)*55;rr(g,x-17,y-17,34,34,8);g.fill();}
    }
    g.fillStyle='#fff';g.font=F(700,20);g.fillText('得分  '+score,W/2,bottom+27);
    g.font=F(400,13);g.fillStyle='#d5deeb';g.fillText('点击游戏区域开始 / 继续游戏',W/2,bottom+51);
    this.statusBar(g,'#fff','app');
    return true;
  };
  NAMES.virtualmachine='虚拟机';
  PhoneOS.prototype.drawVirtualMachine=function(g){
    const W=this.W,H=this.H,vm=this.virtualMachine||(this.virtualMachine={page:'list',scroll:0,selected:null,progress:0,sourceFile:'kernel/main.c',source:{'kernel/main.c':'// Isolated virtual device kernel\\nvoid boot_device(void) {\\n  mount_system_volume();\\n  start_system_services();\\n  launch_home_screen();\\n}\\n','system/boot.cfg':'device.boot_animation = true;\\nsystem.read_only = false;\\n','ui/launcher.js':'function launchApp(name) {\\n  openVirtualApp(name);\\n}\\n'},editCount:0});
    g.save();g.fillStyle='#10141d';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='left';g.font=F(700,22);g.fillText('虚拟机',18,38);g.font=F(400,11);g.fillStyle='#aeb8c7';g.fillText('独立设备模拟环境 · 与博物馆主设备隔离',18,58);
    if(vm.page==='detected'){
      const d=vm.target||this.d;vm.target=d;
      g.fillStyle='#202938';rr(g,14,88,W-28,190,16);g.fill();
      g.fillStyle='#8fc7ff';g.font=F(600,11);g.fillText('已检测到当前选中的设备',28,116);
      g.fillStyle='#fff';g.font=F(700,19);g.fillText(d.name||'当前设备',28,151);
      g.fillStyle='#b7c3d2';g.font=F(400,11);g.fillText((d.model||d.id||'')+' · '+(d.os||d.family||'Apple 设备'),28,174);
      g.fillText('将以独立虚拟设备启动，不会替换当前设备。',28,199);
      g.fillStyle='#2469a8';rr(g,22,222,W-44,42,10);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(700,13);g.fillText('启动这台设备的虚拟机',W/2,248);
      g.fillStyle='#303b4b';rr(g,22,278,W-44,36,9);g.fill();g.fillStyle='#dce5ef';g.font=F(500,11);g.fillText('从博物馆选择另一台设备',W/2,301);g.textAlign='left';
      g.fillStyle='#9ca8b8';g.font=F(400,10);g.fillText('检测来源：当前展厅选中的设备',20,H-48);
    }else if(vm.page==='list'||vm.page==='downloading'){
      g.fillStyle='#202938';rr(g,12,76,W-24,44,10);g.fill();g.fillStyle='#fff';g.font=F(500,12);g.fillText('选择要虚拟运行的博物馆设备',24,103);
      const items=window.PHONES||[],start=vm.scroll||0,rows=Math.max(1,Math.floor((H-185)/43));
      for(let n=0;n<rows;n++){const d=items[start+n];if(!d)break;const y=132+n*43;g.fillStyle=vm.selected===start+n?'#334966':'#202630';rr(g,12,y,W-24,37,8);g.fill();g.fillStyle='#fff';g.font=F(500,12);g.fillText(d.name,23,y+23);g.fillStyle='#9ca8b8';g.textAlign='right';g.font=F(400,10);g.fillText(d.os||d.family,W-24,y+23);g.textAlign='left';}
      g.fillStyle='#c3cad5';g.font=F(400,10);g.fillText('上下滑动浏览 · 点击设备下载固件',18,H-48);
      if(vm.page==='downloading'){g.fillStyle='rgba(0,0,0,.78)';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.font=F(700,19);g.fillText('正在下载设备固件',W/2,H*.43);g.font=F(400,13);g.fillText(vm.target?.name||'',W/2,H*.43+28);rr(g,W*.15,H*.53,W*.7,9,5);g.fillStyle='#3ddc84';rr(g,W*.15,H*.53,W*.7*vm.progress/100,9,5);g.fill();g.fillStyle='#d5dce5';g.font=F(500,12);g.fillText(Math.floor(vm.progress)+'% · 预计 15 秒',W/2,H*.53+32);}
    }else if(vm.page==='running'&&vm.os){
      const top=70,bottom=H-124,w=W-28,h=bottom-top,x=14;
      vm.os.tick(Date.now());g.fillStyle='#000';g.fillRect(x,top,w,h);
      const cv=vm.os.cv;if(cv&&cv.width>2&&cv.height>2){const scale=Math.min(w/cv.width,h/cv.height),dw=cv.width*scale,dh=cv.height*scale;g.drawImage(cv,x+(w-dw)/2,top+(h-dh)/2,dw,dh);}
      if(vm.bootInfo&&vm.os.state==='boot'){
        g.save();g.fillStyle='#9ce8b1';g.textAlign='left';g.font=F(500,Math.max(8,W*.018));const lines=['Configuring jailbreak.','The system is being downgraded.','detection equipment: '+(vm.bootInfo.deviceName||vm.target?.name||'Unknown device')];if(vm.bootInfo.showDegrading)lines.push('Degrading in progress');lines.forEach((line,i)=>g.fillText(line,x+8,top+16+i*13));g.restore();
      }
      if(vm.notice){
        const nx=x+8,ny=top+Math.max(12,h*.13),nw=w-16,nh=Math.min(h*.76,260);
        g.fillStyle='rgba(7,10,16,.94)';rr(g,nx,ny,nw,nh,12);g.fill();g.strokeStyle='rgba(255,255,255,.22)';rr(g,nx+.5,ny+.5,nw-1,nh-1,12);g.stroke();
        g.fillStyle='#aebbd0';g.textAlign='left';g.font=F(600,10);g.fillText('发布提示者  Apple',nx+12,ny+20);
        g.fillStyle='#fff';g.font=F(700,Math.min(16,W*.045));g.fillText('系统更新完成',nx+12,ny+44);
        const notes=vm.notice.notes||[];g.fillStyle='#dce5f1';g.font=F(400,10);notes.slice(0,vm.notice.expanded?8:3).forEach((line,i)=>g.fillText('• '+line.slice(0,Math.floor((nw-30)/6)),nx+12,ny+66+i*15));
        const moreY=ny+nh-48,okY=ny+nh-25;
        g.fillStyle='#8fc7ff';g.font=F(500,10);g.fillText(vm.notice.expanded?'已显示完整更新内容':'查看完整的更新内容',nx+12,moreY+2);
        g.fillStyle='#2469a8';rr(g,nx+nw-74,okY-12,62,22,7);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(600,10);g.fillText('确定',nx+nw-43,okY+3);
      }
      const actionY=H-120,actionGap=7,actionW=(W-38)/2;
      [['更新系统','update'],['降级系统','downgrade']].forEach((item,i)=>{const bx=14+i*(actionW+actionGap);g.fillStyle=item[1]==='downgrade'?'#59404a':'#284c70';rr(g,bx,actionY,actionW,25,7);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(600,10);g.fillText(item[0],bx+actionW/2,actionY+16);});
      const keyY=H-88,keyW=vm.os.hasHome?Math.min(66,(W-54)/4):Math.min(78,(W-42)/3),keys=vm.os.hasHome?['音量−','音量+','电源','Home']:['音量−','音量+','电源'],gap=6,total=keys.length*keyW+(keys.length-1)*gap,start=(W-total)/2;
      g.fillStyle='rgba(15,18,24,.96)';rr(g,8,keyY-5,W-16,42,10);g.fill();
      keys.forEach((label,i)=>{const bx=start+i*(keyW+gap);g.fillStyle=label==='电源'?'#75443f':'#34465d';rr(g,bx,keyY,keyW,32,8);g.fill();g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=1;rr(g,bx+.5,keyY+.5,keyW-1,31,8);g.stroke();g.fillStyle='#fff';g.textAlign='center';g.font=F(600,11);g.fillText(label,bx+keyW/2,keyY+20);});
      g.fillStyle='rgba(15,18,24,.96)';rr(g,12,H-38,W-24,29,8);g.fill();g.fillStyle='#fff';g.textAlign='left';g.font=F(500,10);g.fillText('返回列表',24,H-19);g.textAlign='right';g.fillText('编辑虚拟源码',W-24,H-19);g.textAlign='left';
    }else if((vm.page==='update'||vm.page==='downgrade')&&vm.os){
      const isUpdate=vm.page==='update',title=isUpdate?'更新系统':'降级系统',items=vm.releaseOptions||[],selected=vm.releaseIndex||0;
      g.fillStyle='#182333';rr(g,12,78,W-24,H-145,12);g.fill();
      g.fillStyle='#fff';g.font=F(700,18);g.fillText(title,24,108);
      g.fillStyle='#aebbd0';g.font=F(400,10);g.fillText('设备：'+(vm.target?.name||'')+' · 当前：'+vm.currentVersion,24,128);
      g.fillText(isUpdate?'选择此设备支持的更高版本':'只能选择此设备曾支持的较低版本',24,145);
      const rows=Math.max(1,Math.floor((H-270)/34)),start=Math.max(0,Math.min(items.length-rows,(vm.releaseScroll||0)));
      for(let i=0;i<rows;i++){const idx=start+i,item=items[idx];if(!item)break;const yy=164+i*34;g.fillStyle=idx===selected?'#365b80':'#273344';rr(g,20,yy,W-40,29,7);g.fill();g.fillStyle='#fff';g.font=F(500,11);g.fillText(item,31,yy+19);}
      if(!items.length){g.fillStyle='#e7b5a7';g.font=F(500,12);g.fillText(isUpdate?'当前版本已是此设备可用的最高版本':'当前版本没有可用的更低版本',24,190);}
      else{g.fillStyle=isUpdate?'#2469a8':'#70404a';rr(g,14,H-82,W-28,29,8);g.fill();g.fillStyle='#fff';g.font=F(700,11);g.textAlign='center';g.fillText(isUpdate?'安装所选更新':'确认降级并重启',W/2,H-63);g.textAlign='left';}
      g.fillStyle='#9ca8b8';g.font=F(400,10);g.fillText('点击版本选择 · 上下滑动浏览',24,H-49);
      g.fillStyle='#303b4b';rr(g,14,H-42,W-28,29,8);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText('返回虚拟设备',W/2,H-23);g.textAlign='left';
    }else if(vm.page==='source'){
    }else if(vm.page==='source'){
      g.fillStyle='#1b2431';rr(g,12,78,W-24,H-145,10);g.fill();g.fillStyle='#dbe5f0';g.font=F(600,13);g.fillText(vm.sourceFile,24,102);g.font=F(400,10);g.fillStyle='#9eacbd';g.fillText('仅虚拟设备副本 · 不会修改博物馆文件',24,122);
      const lines=String(vm.source[vm.sourceFile]||'').split('\\n');g.fillStyle='#d7e1ec';g.font=F(400,11);lines.slice(0,Math.floor((H-190)/17)).forEach((line,i)=>g.fillText((i+1)+'  '+line.slice(0,Math.floor((W-65)/6)),24,151+i*17));
      g.fillStyle='#3b4e68';rr(g,14,H-55,W-28,38,9);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(600,12);g.fillText('选择文件 / 编辑源码',W/2,H-31);
    }
    g.restore();
  };
  const VM_SYSTEM_RELEASES={
    iOS:['iOS 1.0','iOS 2.0','iOS 3.1.3','iOS 4.2.1','iOS 5.1.1','iOS 6.1.6','iOS 7.1.2','iOS 8.4.1','iOS 9.3.6','iOS 10.3.4','iOS 11.4.1','iOS 12.5.7','iOS 13.7','iOS 14.8.1','iOS 15.8.5','iOS 16.7.15','iOS 17.7.8','iOS 18.7.3','iOS 26.3','iOS 27.3.1'],
    iPadOS:['iOS 3.2','iOS 4.3.5','iOS 5.1.1','iOS 6.1.6','iOS 7.1.2','iOS 8.4.1','iOS 9.3.6','iOS 10.3.4','iOS 11.4.1','iOS 12.5.7','iPadOS 13.7','iPadOS 14.8.1','iPadOS 15.8.5','iPadOS 16.7.15','iPadOS 17.7.8','iPadOS 18.7.3','iPadOS 26.3','iPadOS 27.3.1'],
    watchOS:['watchOS 1.0','watchOS 2.2.2','watchOS 3.2.3','watchOS 4.3.2','watchOS 5.3.9','watchOS 6.3.1','watchOS 7.6.2','watchOS 8.8.1','watchOS 9.6.3','watchOS 10.6.1','watchOS 11.6.1','watchOS 26.3','watchOS 27.3.1'],
    macOS:['System 1.0','System 6.0.8','System 7.5.5','Mac OS 9.2.2','Mac OS X 10.4 Tiger','Mac OS X 10.6 Snow Leopard','OS X 10.9 Mavericks','OS X 10.11 El Capitan','macOS 10.15 Catalina','macOS 11 Big Sur','macOS 12 Monterey','macOS 13 Ventura','macOS 14 Sonoma','macOS 15 Sequoia','macOS 26 Tahoe','macOS 27.3.1'],
    tvOS:['tvOS 9.0','tvOS 10.2.2','tvOS 11.4.1','tvOS 12.4.1','tvOS 13.4.8','tvOS 14.7','tvOS 15.6','tvOS 16.6','tvOS 17.6','tvOS 18.6','tvOS 26.3','tvOS 27.3.1'],
    Android:['Android 1.0','Android 1.5','Android 2.2','Android 2.3.7','Android 4.0.4','Android 4.4.4','Android 5.1.1','Android 6.0.1','Android 7.1.2','Android 8.1','Android 9','Android 10','Android 11','Android 12','Android 13','Android 14','Android 15','Android 16','Android 17','Android 18'],
    Windows:['Windows 1.0','Windows 3.1','Windows NT 4.0','Windows 98','Windows 2000','Windows XP','Windows Vista','Windows 7','Windows 8.1','Windows 10','Windows 11 26H2','Windows 12'],
    WindowsPhone:['Windows Phone 7','Windows Phone 7.5','Windows Phone 7.8','Windows Phone 8','Windows Phone 8.1','Windows 10 Mobile'],
    iPod:['iPod firmware 1.0','iPod firmware 1.1','iPod firmware 2.0','iPod firmware 2.1','iPod firmware 3.1','iPod firmware 4.2.1','iPod firmware 5.1.1','iPod firmware 6.1.6','iPod firmware 7.0']
  };
  function vmSystemKind(d){const f=String(d?.family||'');if(f==='mac')return 'macOS';if(f==='apple-watch')return 'watchOS';if(f==='apple-tv')return 'tvOS';if(f==='ipad'||f==='ipad-mini'||f==='ipad-air'||f==='ipad-pro')return 'iPadOS';if(f==='google'||f==='google-tablet'||d?.nativeAndroid)return 'Android';if(f==='windows-phone'||d?.windowsPhone)return 'WindowsPhone';if(f==='windows-pc'||d?.windowsPC)return 'Windows';if(f.startsWith('ipod-')&&f!=='ipod-touch')return 'iPod';return 'iOS';}
  function vmVersionNumber(v){const text=String(v||'');if(/^iPod firmware/i.test(text)||/^Windows Phone/i.test(text))return Number((text.match(/(\d+(?:\.\d+)?)/)||['0'])[0]);if(/^Windows 10 Mobile/i.test(text))return 10;if(/^Windows 11 26H2/i.test(text))return 11.26;if(/^Windows 11/i.test(text))return 11;if(/^Windows 12/i.test(text))return 12;if(/^Windows Vista/i.test(text))return 6;if(/^Windows XP/i.test(text))return 5.1;if(/^Windows 2000/i.test(text))return 5;if(/^Windows 98/i.test(text))return 4.1;if(/^Windows 95/i.test(text)||/^Windows NT 4/i.test(text))return 4;if(/^Windows 3/i.test(text))return 3.1;const m=text.match(/(\d+)(?:\.(\d+))?/);if(!m)return 0;const major=Number(m[1]),minor=Number(m[2]||0);return major===10&&minor>=10?major+minor/100:major+minor/10;}
  function vmMaxMajor(d,kind){const year=Number(d?.year)||2027;if(kind==='iOS'){if(year>=2020)return 27;if(year>=2019)return 26;if(year>=2018)return 18;if(year>=2017)return 16;if(year>=2015)return 15;if(year>=2013)return 12;if(year>=2012)return 10;if(year>=2011)return 9;if(year>=2010)return 7;if(year>=2009)return 6;if(year>=2008)return 4;return 3;}if(kind==='iPadOS'){if(year>=2020)return 27;if(year>=2019)return 18;if(year>=2018)return 18;if(year>=2017)return 17;if(year>=2015)return 16;if(year>=2013)return 12;if(year>=2012)return 10;return 9;}if(kind==='watchOS'){if(year>=2020)return 27;if(year>=2019)return 11;if(year>=2018)return 10;if(year>=2017)return 8;if(year>=2016)return 6;if(year>=2015)return 4;return 3;}if(kind==='Android')return year>=2024?18:year>=2022?16:year>=2020?14:year>=2018?12:year>=2016?10:year>=2014?7:year>=2012?5:year>=2010?4:2;if(kind==='WindowsPhone')return year>=2015?10:year>=2012?8:7;if(kind==='iPod')return year>=2012?7:year>=2010?6:year>=2008?4:3;if(kind==='Windows')return year>=2024?12:11.26;if(kind==='tvOS')return year>=2020?27:year>=2017?18:year>=2015?15:12;return year>=2020?27:year>=2018?26:year>=2016?15:year>=2014?12:10;}
  function vmCompatibleReleases(d,updating,currentOverride){const kind=vmSystemKind(d),all=VM_SYSTEM_RELEASES[kind]||VM_SYSTEM_RELEASES.iOS,max=vmMaxMajor(d,kind),current=String(currentOverride||d?.os||all[0]),currentN=vmVersionNumber(current);const list=all.filter(v=>{const n=vmVersionNumber(v);return Math.floor(n)<=Math.floor(max)&&(updating?n>currentN:n<currentN);});return list;}
  PhoneOS.prototype.applyVirtualSystemChange=function(updating){
    const vm=this.virtualMachine;if(this.app!=='virtualmachine'||vm?.page!==(updating?'update':'downgrade')||!vm.target||!vm.os)return false;
    const version=vm.releaseOptions?.[vm.releaseIndex];if(!version)return false;
    const d=vm.target,kind=vmSystemKind(d),current=vm.currentVersion||d.os||'未知';
    if(updating&&vmVersionNumber(version)<=vmVersionNumber(current))return false;
    if(!updating&&vmVersionNumber(version)>=vmVersionNumber(current))return false;
    if(updating&&Math.floor(vmVersionNumber(version))>Math.floor(vmMaxMajor(d,kind)))return false;
    if(kind==='Android'&&vm.os.setAndroidMode){vm.os.setAndroidMode(version.replace(/^Android\s*/,''));vm.os.androidOriginal=null;}
    else vm.os.installFirmware(kind==='WindowsPhone'?'Windows':(kind==='iPadOS'&&/^iOS\s/i.test(version)?'iOS':kind),version);
    vm.currentVersion=version;
    if(updating){
      const major=vmVersionNumber(version),notes=['系统核心与安全组件更新至 '+version+'。','优化系统响应、后台任务调度与内存管理。','改进电源管理、稳定性和应用兼容性。'];
      if(major>=16)notes.push('增强隐私权限控制、系统安全防护与设备间协作。');
      if(major>=26)notes.push('更新界面材质、动画过渡与新一代系统服务。');
      vm.notice={version,notes,expanded:false};
      vm.os.go('home');vm.page='running';
    }else{
      vm.bootInfo={deviceName:d.name,showDegrading:true};
      vm.os.go('off');vm.os.powerShort();vm.page='running';
    }
    this.lastDraw=-1;this.dirtyOff=true;return true;
  };
  // Physical-key events for the isolated guest OS; never forwarded to the host exhibit.
  PhoneOS.prototype.sendVirtualHardwareKey=function(key){
    const vm=this.virtualMachine;
    if(this.app!=='virtualmachine'||vm?.page!=='running'||!vm.os)return false;
    const guest=vm.os;
    vm.lastHardwareKey={key,at:Date.now()};
    if(key==='volumeUp')guest.volume(1);
    else if(key==='volumeDown')guest.volume(-1);
    else if(key==='power')guest.powerShort();
    else if(key==='home'&&guest.hasHome)guest.home();
    else return false;
    guest.lastDraw=-1;guest.dirtyOff=true;this.lastDraw=-1;this.dirtyOff=true;
    return true;
  };
  const vmBaseAppTap=PhoneOS.prototype.appTap;
  PhoneOS.prototype.appTap=function(x,y){
    if(this.app==='virtualmachine'){
      const vm=this.virtualMachine||(this.virtualMachine={page:'list',scroll:0,sourceFile:'kernel/main.c',source:{'kernel/main.c':'// Isolated virtual device kernel\\nvoid boot_device(void) {\\n  mount_system_volume();\\n  start_system_services();\\n  launch_home_screen();\\n}\\n','system/boot.cfg':'device.boot_animation = true;\\nsystem.read_only = false;\\n','ui/launcher.js':'function launchApp(name) {\\n  openVirtualApp(name);\\n}\\n'},editCount:0});
      if(vm.page==='detected'&&y>=215&&y<=270){vm.target=this.d;vm.selected=(window.PHONES||[]).findIndex(d=>d.id===this.d.id);vm.page='downloading';vm.started=Date.now();vm.progress=0;}
      else if(vm.page==='detected'&&y>270&&y<=325){vm.page='list';vm.scroll=0;}
      else if(vm.page==='running'&&vm.os&&vm.notice){
        const top=70,bottom=this.H-124,w=this.W-28,h=bottom-top,nx=22,ny=top+Math.max(12,h*.13),nw=w-16,nh=Math.min(h*.76,260),moreY=ny+nh-48,okY=ny+nh-25;
        if(x>=nx+nw-82&&x<=nx+nw-12&&y>=okY-22&&y<=okY+8){vm.notice=null;}
        else if(x>=nx+8&&x<=nx+nw-8&&y>=moreY-12&&y<=moreY+10){vm.notice.expanded=true;}
      }
      else if(vm.page==='running'&&vm.os&&y>=this.H-120&&y<=this.H-95){
        const actionW=(this.W-38)/2;if(x<14+actionW){vm.page='update';vm.releaseOptions=vmCompatibleReleases(vm.target,true,vm.currentVersion);vm.releaseIndex=Math.max(0,vm.releaseOptions.length-1);vm.releaseScroll=Math.max(0,vm.releaseOptions.length-5);}
        else if(x>=21+actionW){vm.page='downgrade';vm.releaseOptions=vmCompatibleReleases(vm.target,false,vm.currentVersion);vm.releaseIndex=0;vm.releaseScroll=0;}
      }
      else if(vm.page==='running'&&vm.os&&y>=this.H-88&&y<=this.H-45){
        const keys=vm.os.hasHome?['volumeDown','volumeUp','power','home']:['volumeDown','volumeUp','power'],keyW=vm.os.hasHome?Math.min(66,(this.W-54)/4):Math.min(78,(this.W-42)/3),gap=6,total=keys.length*keyW+(keys.length-1)*gap,start=(this.W-total)/2,index=Math.floor((x-start)/(keyW+gap));
        if(index>=0&&index<keys.length&&x>=start+index*(keyW+gap)&&x<=start+index*(keyW+gap)+keyW)this.sendVirtualHardwareKey(keys[index]);
      }
      else if(vm.page==='running'&&y>this.H-43){if(x<this.W*.5){vm.page='detected';vm.os=null;}else{vm.page='source';vm.sourceFile='kernel/main.c';}}
      else if((vm.page==='update'||vm.page==='downgrade')&&vm.os){
        const rows=Math.max(1,Math.floor((this.H-270)/34)),start=Math.max(0,Math.min(vm.releaseOptions.length-rows,(vm.releaseScroll||0)));
        if(y>=164&&y<164+rows*34){const idx=start+Math.floor((y-164)/34);if(vm.releaseOptions[idx]){vm.releaseIndex=idx;}}
        else if(y>=this.H-42){vm.page='running';}
        else if(y>=this.H-82&&y<this.H-42){this.applyVirtualSystemChange(vm.page==='update');}
      }
      else if(vm.page==='source'&&y>this.H-70){const files=Object.keys(vm.source);const choice=window.prompt('选择源码文件：'+files.join(' / '),vm.sourceFile);if(choice&&Object.prototype.hasOwnProperty.call(vm.source,choice)){vm.sourceFile=choice;const edited=window.prompt('编辑 '+choice+'（仅修改虚拟副本）',vm.source[choice]);if(edited!==null){vm.source[choice]=edited;vm.editCount++;}}else if(choice){const edited=window.prompt('创建虚拟源码文件 '+choice,'// New virtual source file\\n');if(edited!==null){vm.source[choice]=edited;vm.sourceFile=choice;vm.editCount++;}}vm.page='running';}
      else if(vm.page==='source'&&y<70){vm.page='running';}
      else if(vm.page==='list'&&y>=132&&y<this.H-55){const idx=(vm.scroll||0)+Math.floor((y-132)/43),d=(window.PHONES||[])[idx];if(d){vm.selected=idx;vm.target=d;vm.page='downloading';vm.started=Date.now();vm.progress=0;}}
      this.lastDraw=-1;this.dirtyOff=true;return;
    }
    return vmBaseAppTap.call(this,x,y);
  };
  const vmBasePointer=PhoneOS.prototype.pointer;
  PhoneOS.prototype.pointer=function(type,x,y){
    if(this.app==='virtualmachine'&&this.virtualMachine){
      const vm=this.virtualMachine;
      if(vm.page==='running'&&vm.os&&vm.notice){if(type==='down'){this.vmPtr={x,y};return;}if(type==='up'&&this.vmPtr){const p=this.vmPtr;this.vmPtr=null;if(Math.hypot(x-p.x,y-p.y)<12)this.appTap(x,y);return;}return;}
      if(vm.page==='running'&&vm.os&&y<this.H-124&&y>65){const top=70,bottom=this.H-124,w=this.W-28,h=bottom-top,scale=Math.min(w/vm.os.W,h/vm.os.H),dw=vm.os.W*scale,dh=vm.os.H*scale,ox=14+(w-dw)/2,oy=top+(h-dh)/2;const px=(x-ox)/scale,py=(y-oy)/scale;if(type==='down'||type==='move'||type==='up'){vm.os.pointer(type,px,py);this.lastDraw=-1;this.dirtyOff=true;return;}}
      if(type==='down'){this.vmPtr={x,y};return;}
      if(type==='move'&&this.vmPtr){this.vmPtr.lastY=y;return;}
      if(type==='up'&&this.vmPtr){const p=this.vmPtr;this.vmPtr=null;if(vm.page==='list'&&Math.abs(y-p.y)>18){const max=Math.max(0,(window.PHONES||[]).length-Math.max(1,Math.floor((this.H-185)/43)));vm.scroll=Math.max(0,Math.min(max,(vm.scroll||0)+Math.round((p.y-y)/43)));this.lastDraw=-1;this.dirtyOff=true;return;}if((vm.page==='update'||vm.page==='downgrade')&&Math.abs(y-p.y)>18){const rows=Math.max(1,Math.floor((this.H-270)/34)),max=Math.max(0,vm.releaseOptions.length-rows);vm.releaseScroll=Math.max(0,Math.min(max,(vm.releaseScroll||0)+Math.round((p.y-y)/34)));this.lastDraw=-1;this.dirtyOff=true;return;}if(Math.hypot(x-p.x,y-p.y)<12)this.appTap(x,y);return;}
      return;
    }
    return vmBasePointer.call(this,type,x,y);
  };
  const vmBaseTick=PhoneOS.prototype.tick;
  PhoneOS.prototype.tick=function(nowMs){
    const changed=vmBaseTick.call(this,nowMs),vm=this.virtualMachine;
    if(this.app==='virtualmachine'&&vm?.page==='downloading'){
      vm.progress=Math.min(100,(Date.now()-vm.started)/150);
      if(Date.now()-vm.started>=15000){vm.progress=100;vm.os=new PhoneOS(vm.target);vm.currentVersion=vm.target.os||'未知';vm.os.state='boot';vm.os.t0=Date.now()/1000;vm.os.t=vm.os.t0;vm.page='running';}
      this.lastDraw=-1;this.dirtyOff=true;return true;
    }
    if(this.app==='virtualmachine'&&vm?.page==='running'&&vm.os){const wasBooting=vm.os.state==='boot';vm.os.tick(nowMs);if(wasBooting&&vm.os.state!=='boot'&&vm.bootInfo)vm.bootInfo.showDegrading=false;this.lastDraw=-1;}
    return changed;
  };
  const museumOriginalDrawApp=PhoneOS.prototype.drawApp;
  PhoneOS.prototype.drawApp=function(g,k){if(this.drawMuseumGame(g,k))return;return museumOriginalDrawApp.call(this,g,k);};
  const museumOriginalAppTap=PhoneOS.prototype.appTap;
  PhoneOS.prototype.appTap=function(x,y){
    const app=window.MUSEUM_SOFTWARE_BY_ID&&window.MUSEUM_SOFTWARE_BY_ID[this.app];
    if(app&&app.type==='game'){
      this.museumScores=this.museumScores||{};
      this.museumScores[this.app]=(this.museumScores[this.app]||0)+1;
      this.lastDraw=-1;this.dirtyOff=true;return;
    }
    return museumOriginalAppTap.call(this,x,y);
  };


  // Isolated Android launcher used by the museum jailbreak packages.
  const museumNativeDraw = PhoneOS.prototype.draw;
  PhoneOS.prototype.setAndroidMode = function(version) {
    if (version && !this.androidMode) this.androidOriginal = {
      family: this.firmwareFamily || (this.d.nativeAndroid ? 'Android' : (this.d.windowsPC ? 'Windows' : (this.d.family === 'mac' ? 'macOS' : this.d.family === 'apple-tv' ? 'tvOS' : this.d.family === 'ipad' ? 'iPadOS' : this.d.family === 'apple-watch' ? 'watchOS' : 'iOS'))),
      version: this.firmwareFamily ? (this.firmwareVersion || this.d.os || '未知') : (this.d.nativeAndroid ? (this.d.androidVersion || version) : (this.d.windowsPC ? (this.d.windowsRelease || this.d.os) : (this.firmwareVersion || this.d.os || '未知')))
    };
    this.androidMode = version || null;
    this.isWindows=false;this.isMac=false;this.isAppleTV=false;this.windowsStart=false;this.windowsAppTitle='';
    this.androidPage='home';this.androidScreen=null;this.androidShade=false;this.androidSettingSelected=0;this.androidPtr=null;
    this.androidBootAt = this.t;
    this.androidKernel = version && window.AndroidKernel ? new window.AndroidKernel(version, this.d.id) : null;
    if (this.androidKernel) { this.androidKernel.boot(); this.state = 'boot'; }
    else this.state = 'home';
    this.app = null;
    this.lastDraw = -1; this.dirtyOff = true;
    this.emit();
  };
  const museumNativeGo = PhoneOS.prototype.go;
  PhoneOS.prototype.go = function(state) {
    // A real virtual power-cycle returns to the original museum firmware.
    if (state === 'boot' && this.androidMode && this.androidOriginal) {
      const original = this.androidOriginal;
      if (this.androidKernel) this.androidKernel.shutdown();
      this.androidKernel = null;
      this.androidMode = null;
      this.androidOriginal = null;
      if (this.d.nativeAndroid && original.family === 'Android') { this.setAndroidMode(original.version); return; }
      this.installFirmware(original.family, original.version);
    }
    return museumNativeGo.call(this, state);
  };
  PhoneOS.prototype.draw = function() {
    if (!this.androidMode) return museumNativeDraw.call(this);
    const g=this.g,W=this.W,H=this.H,v=String(this.androidMode),n=Number.parseFloat(v)||2;
    const release=v==='18 Beta 1'?'18':v;
    const era=n<1.5?'early':n<2.3?'legacy':n<3?'ginger':n<4?'honeycomb':n<4.1?'ics':n<4.4?'jellybean':n<5?'kitkat':n<6?'lollipop':n<7?'marshmallow':n<8?'nougat':n<9?'oreo':n<10?'pie':n<11?'ten':n<12?'eleven':n<13?'twelve':n<14?'thirteen':n<15?'fourteen':n<16?'fifteen':n<17?'sixteen':n<18?'seventeen':'eighteen';
    const tablet=this.d.family==='ipad'||this.d.family==='google-tablet'||n>=3&&n<4;
    const early=n<1.5;
    this.androidEra=era;this.androidTablet=tablet;
    const froyo=n>=2.2&&n<2.3,ginger=n>=2.3&&n<3,honey=n>=3&&n<4,ics=n>=4&&n<4.1,jelly=n>=4.1&&n<4.4,kitkat=n>=4.4&&n<5,lollipop=n>=5&&n<6,marsh=n>=6&&n<7,nougat=n>=7&&n<8,oreo=n>=8&&n<9,pie=n>=9&&n<10,materialYou=n>=12;
    const palette={
      early:['#526d8c','#263b56','#a7c7e8','#e5edf5'],legacy:['#405c73','#1d2c3d','#7da3b8','#dce8ef'],
      ginger:['#202328','#11151a','#a4b1b8','#f0f1f2'],honeycomb:['#071725','#0b2e49','#18a7d8','#dceefa'],
      ics:['#07141e','#142a3b','#33b5e5','#e8f6ff'],jellybean:['#111b24','#243847','#33b5e5','#f4f8fa'],
      kitkat:['#d9e0e4','#f4f5f6','#55a86b','#263238'],lollipop:['#e8e8e8','#fafafa','#009688','#212121'],
      marshmallow:['#e8e8e8','#fafafa','#00a896','#252525'],nougat:['#dce6ec','#f7f9fa','#4285f4','#202124'],
      oreo:['#d9e5ec','#f7f9fb','#4285f4','#202124'],pie:['#dce8f1','#f7f9fb','#5c6bc0','#202124'],
      ten:['#d8e3ef','#f5f7fa','#4285f4','#202124'],eleven:['#dbe5f2','#f5f7fb','#4285f4','#202124'],
      twelve:['#d4dff1','#e9edf8','#6d79bd','#20212a'],thirteen:['#d4dff1','#e9edf8','#6d79bd','#20212a'],
      fourteen:['#d2def0','#e9edf8','#6478bd','#20212a'],fifteen:['#d3dff1','#edf0fa','#6678bd','#20212a'],
      sixteen:['#d0def2','#edf1fa','#6679c2','#20212a'],seventeen:['#d0def2','#edf1fa','#6479c4','#20212a'],eighteen:['#cbdafa','#e9edff','#697bd1','#20212a']
    }[era]||['#273e54','#718a92','#65a86b','#fff'];
    const [wallTop,wallBottom,accent,ink]=palette;
    const rounded=(x,y,w,h,r,fill)=>{g.fillStyle=fill;rr(g,x,y,w,h,r);g.fill();};
    const icon=(x,y,size,label,color,symbol)=>{const radius=early||froyo||ginger?4:size*.23;rounded(x,y,size,size,radius,color);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font=F(700,size*.43);g.fillText(symbol,x+size/2,y+size*.51);g.textBaseline='alphabetic';if(label){g.fillStyle=era==='lollipop'||era==='marshmallow'||era==='nougat'||era==='oreo'||era==='pie'||materialYou?'#fff':'#f3f5f6';g.font=F(500,Math.max(8,Math.min(11,size*.2)));g.fillText(label,x+size/2,y+size+13);}};
    const cutout=()=>{if(this.state!=='boot'&&this.state!=='shutdown'&&typeof this.drawCutout==='function')this.drawCutout(g);};
    g.save();g.setTransform(S,0,0,S,0,0);
    if(this.state==='off'||this.state==='sleep'){g.fillStyle='#05070b';g.fillRect(0,0,W,H);g.restore();return;}
    if(this.state==='boot'&&this.t-this.androidBootAt<2.2){const p=Math.max(0,(this.t-this.androidBootAt)/2.2);g.fillStyle='#05070b';g.fillRect(0,0,W,H);g.save();g.globalAlpha=1-p;drawAppleMark(g,W/2,H*.48-p*H*.32,Math.max(30,W*.19)*(1-p*.45),'#fff');g.restore();g.save();g.globalAlpha=Math.max(0,(p-.22)/.78);drawAndroidMark(g,W/2,H*.53,Math.min(92,W*.28),'#3ddc84');g.restore();cutout();g.restore();return;}
    if(this.androidKernel){this.androidKernel.tick(16);if(this.androidKernel.state==='booting'){const st=this.androidKernel.stats();g.fillStyle='#101820';g.fillRect(0,0,W,H);drawAndroidMark(g,W/2,H*.38,Math.min(82,W*.25),'#3ddc84');g.fillStyle='#dce3e8';g.font=F(400,12);g.fillText('Linux '+this.androidKernel.profile.linux,W/2,H*.47);g.fillText('正在启动 '+this.androidKernel.profile.name,W/2,H*.53);rounded(W*.18,H*.59,W*.64,7,4,'rgba(255,255,255,.16)');rounded(W*.18,H*.59,W*.64*st.bootProgress/100,7,4,'#3ddc84');cutout();g.restore();return;}if(this.androidKernel.state==='running'&&this.state==='boot')this.state='home';}
    if(this.state==='lock'){const grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,wallTop);grad.addColorStop(1,wallBottom);g.fillStyle=grad;g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='center';g.font=F(300,Math.min(76,W*.2));g.fillText('9:41',W/2,H*.34);g.font=F(500,15);g.fillText('星期三 · 12月31日',W/2,H*.39);g.font=F(400,12);g.fillText('向上滑动解锁',W/2,H*.88);cutout();g.restore();return;}
    if(this.androidShade){g.fillStyle='#101820';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='left';g.font=F(500,18);g.fillText('13:26  ·  '+(this.androidKernel?.profile.name||'Android'),20,42);const tiles=era==='early'||era==='legacy'?['Wi-Fi','蓝牙','GPS','静音']:['Internet','Bluetooth','勿扰','手电筒','自动旋转','省电'];tiles.forEach((t,i)=>{const cols=tablet?3:2,c=i%cols,r=Math.floor(i/cols),x=16+c*(W-32)/cols,y=70+r*62;rounded(x,y,(W-48)/cols,48,era==='twelve'||materialYou?24:8,i===0?accent:'#344451');g.fillStyle='#fff';g.font=F(500,11);g.textAlign='center';g.fillText(t,x+(W-48)/cols/2,y+29);});rounded(18,H-70,W-36,42,22,'#344451');g.fillStyle='#fff';g.textAlign='center';g.font=F(500,12);g.fillText('点击或上滑关闭通知面板',W/2,H-44);cutout();g.restore();return;}
    if(this.androidScreen){
      g.fillStyle=era==='early'||froyo||ginger||honey||ics?'#111820':'#f4f5f7';g.fillRect(0,0,W,H);
      const dark=era==='early'||froyo||ginger||honey||ics;g.fillStyle=dark?'#202a33':'#fff';g.fillRect(0,0,W,Math.max(52,H*.105));g.fillStyle=dark?'#fff':'#202124';g.textAlign='left';g.font=F(600,18);g.fillText(this.androidScreen==='settings'?'设置':this.androidScreen==='phone'?'电话':this.androidScreen==='messages'?'信息':this.androidScreen==='camera'?'相机':this.androidScreen==='browser'?'浏览器':this.androidScreen==='photos'?'图库':this.androidScreen==='music'?'音乐':'应用',18,34);
      if(this.androidScreen==='settings'){const rows=['无线和网络','设备','显示','声音','存储','电池','应用','位置','安全','系统','关于手机'];rows.forEach((t,i)=>{const y=H*.14+i*48;if(y>H-70)return;g.fillStyle=dark?'#263541':'#fff';g.fillRect(12,y,W-24,43);g.fillStyle=dark?'#33b5e5':'#5f6368';g.font=F(500,13);g.fillText('●',25,y+25);g.fillStyle=dark?'#fff':'#202124';g.font=F(500,13);g.fillText(t,52,y+25);});}
      else{g.fillStyle=dark?'#eaf1f5':'#202124';g.textAlign='center';g.font=F(400,14);g.fillText(this.androidScreen==='phone'?'拨号盘':this.androidScreen==='messages'?'没有对话':this.androidScreen==='camera'?'相机预览':this.androidScreen==='browser'?'搜索或输入网址':this.androidScreen==='photos'?'没有照片':'正在播放',W/2,H*.45);}
      g.fillStyle=dark?'#050b10':'#e5e7eb';g.fillRect(0,H-42,W,42);g.fillStyle=dark?'#d5e0e7':'#5f6368';g.textAlign='center';g.font=F(400,17);g.fillText(honey?'◀       ●       ▣':early||froyo||ginger?'菜单       主页       返回':'◁          ○          ▢',W/2,H-15);cutout();g.restore();return;
    }
    const grad=g.createLinearGradient(0,0,W,H);
    if(era==='early'||froyo||ginger){grad.addColorStop(0,wallTop);grad.addColorStop(.52,'#7d9aa4');grad.addColorStop(1,wallBottom);}
    else if(honey||ics||jelly){grad.addColorStop(0,wallTop);grad.addColorStop(.5,wallBottom);grad.addColorStop(1,'#050b14');}
    else if(materialYou){grad.addColorStop(0,wallTop);grad.addColorStop(.55,wallBottom);grad.addColorStop(1,'#6678b9');}
    else{grad.addColorStop(0,wallTop);grad.addColorStop(1,wallBottom);}
    g.fillStyle=grad;g.fillRect(0,0,W,H);
    if(materialYou){g.globalAlpha=.18;g.fillStyle='#fff';g.beginPath();g.arc(W*.8,H*.25,W*.38,0,Math.PI*2);g.fill();g.globalAlpha=1;}
    const statusH=early?20:froyo||ginger?22:24;
    g.fillStyle=honey?'#061421':ics||jelly?'#101b25':era==='kitkat'?'rgba(0,0,0,.1)':materialYou?'rgba(36,42,66,.22)':'rgba(0,0,0,.17)';g.fillRect(0,0,W,statusH);
    g.fillStyle=era==='kitkat'||lollipop||marsh||nougat||oreo||pie||materialYou?'#fff':'#e8f2f8';g.textAlign='left';g.textBaseline='middle';g.font=F(600,early?10:11);g.fillText(early?'9:41':froyo||ginger?'12:45':'13:26',10,statusH/2);g.textAlign='right';g.font=F(500,9);g.fillText('4G  ▮▮▮  ▰',W-10,statusH/2);g.textBaseline='alphabetic';
    if(honey){g.fillStyle='#0a2638';g.fillRect(0,statusH,W,34);g.fillStyle='#d7f3ff';g.textAlign='left';g.font=F(500,13);g.fillText('Apps     Widgets',18,statusH+23);}
    else if(ics||jelly){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,statusH,W,30);g.fillStyle='#33b5e5';g.font=F(500,12);g.textAlign='left';g.fillText('Google',18,statusH+20);}
    else if(kitkat||lollipop||marsh||nougat||oreo||pie||materialYou){const sy=statusH+18;rounded(12,sy,W-24,34,era==='twelve'||materialYou?18:4,era==='kitkat'?'rgba(255,255,255,.88)':materialYou?'rgba(255,255,255,.8)':'rgba(255,255,255,.94)');g.fillStyle='#6b727a';g.textAlign='left';g.font=F(400,11);g.fillText('G   搜索',24,sy+22);}
    const labels=['电话','联系人','浏览器','相机','信息','图库','音乐','设置'];
    const symbols=['☎','●','◎','◉','✉','▣','♫','⚙'];
    const colors=era==='early'||froyo?['#6cae78','#4f86b5','#c5d6d8','#66727a','#84949d','#a64d5d','#b27c3a','#536d9a']:ginger?['#6b8b78','#697d8c','#8c969b','#4e606d','#627a89','#9b6c63','#96784c','#5e6c76']:honey||ics||jelly?['#0b90bd','#0a789e','#0c9dc4','#0d80aa','#146c91','#0c8ab5','#1687ad','#176b91']:['#35a66c','#4285df','#e9eef5','#687a91','#d85e78','#7c69c8','#e4a33b','#64748b'];
    const size=Math.min(early?42:50,(W-60)/4),gap=(W-4*size)/5,gridTop=honey?H*.31:ics||jelly?H*.3:kitkat||lollipop||marsh||nougat||oreo||pie||materialYou?H*.35:H*.34;
    const visible=this.androidPage==='drawer'?['电话','联系人','浏览器','相机','信息','图库','音乐','设置','日历','时钟','计算器','下载','地图','邮件','Play 商店','文件']:labels;
    visible.forEach((label,i)=>{const x=gap+(i%4)*(size+gap),y=gridTop+Math.floor(i/4)*(size+39);if(y>H-100)return;const ci=labels.indexOf(label),color=colors[ci<0?i%colors.length:ci];icon(x,y,size,label,color,symbols[ci<0?i%symbols.length:ci]);});
    if(!honey&&!ics&&!jelly&&!this.androidPage.includes('drawer')&&!early&&!froyo&&!ginger){const wy=statusH+62;rounded(16,wy,W-32,58,era==='twelve'||materialYou?22:8,'rgba(255,255,255,.82)');g.fillStyle='#313842';g.textAlign='left';g.font=F(500,12);g.fillText('9:41',30,wy+24);g.font=F(400,10);g.fillText('星期三  ·  天气晴朗',30,wy+43);}
    if(this.androidPage==='drawer'||honey){g.fillStyle=honey?'#071421':era==='early'||froyo||ginger?'rgba(0,0,0,.45)':'rgba(245,247,250,.88)';g.fillRect(0,H-72,W,72);g.fillStyle=honey?'#e7f8ff':era==='early'||froyo||ginger?'#fff':'#5f6368';g.textAlign='center';g.font=F(500,12);g.fillText(honey?'Apps       Widgets':'●    ●    ●    ●',W/2,H-31);}
    else{const dockY=H-76;rounded(12,dockY,W-20,60,era==='twelve'||materialYou?28:era==='early'||froyo||ginger?5:18,era==='early'||froyo||ginger?'rgba(0,0,0,.28)':honey?'#071421':materialYou?'rgba(245,247,255,.38)':'rgba(255,255,255,.22)');['电话','信息','浏览器','应用'].forEach((label,i)=>{const x=(W/4)*i+W/8-size*.36;icon(x,dockY+5,size*.72,'',colors[i],symbols[i]);});}
    if(!honey){g.fillStyle=era==='early'||froyo||ginger?'rgba(15,20,25,.8)':materialYou?'rgba(38,43,65,.42)':'rgba(25,30,38,.32)';g.fillRect(0,H-18,W,18);g.fillStyle='#fff';g.textAlign='center';g.font=F(400,12);g.fillText(early||froyo||ginger?'菜单             主页             返回':ics||jelly?'◁          ○          ▢':pie||n>=10?'◁          ━          ▢':'◁          ○          ▢',W/2,H-5);}
    if(this.androidShade){g.fillStyle='rgba(0,0,0,.88)';g.fillRect(0,0,W,H*.72);g.fillStyle='#fff';g.textAlign='left';g.font=F(500,17);g.fillText('13:26   ·   通知',20,42);}
    cutout();g.restore();
  };


  const baseDrawForMuseumApps = PhoneOS.prototype.draw;
  PhoneOS.prototype.draw = function() {
    if (this.app === 'settings' && this.museumSettingsApps?.length) {
      const g=this.g,W=this.W,H=this.H,scale=this.renderScale||S;g.save();g.setTransform(scale,0,0,scale,0,0);g.fillStyle='#f2f2f7';g.fillRect(0,0,W,H);g.fillStyle='#17171b';g.font=F(700,25);g.textAlign='left';g.fillText('设置',22,48);g.fillStyle='#888';g.font=F(600,11);g.fillText('已安装的软件',22,83);
      this.museumSettingsApps.forEach((p,i)=>{const y=105+i*62;g.fillStyle='#fff';rr(g,14,y,W-28,52,11);g.fill();g.fillStyle='#16161a';g.font=F(600,15);g.fillText(p.name,30,y+23);g.fillStyle='#888';g.font=F(400,10);g.fillText('已安装 · 点击打开',30,y+40);g.font=F(500,20);g.fillText('›',W-36,y+32);});g.restore();return;
    }
    if (this.app === 'iphoneandroid') {
      const g=this.g,W=this.W,H=this.H;g.save();g.setTransform(S,0,0,S,0,0);g.fillStyle='#f4f4f8';g.fillRect(0,0,W,H);g.fillStyle='#16161b';g.font=F(700,22);g.textAlign='left';g.fillText('iPhoneAndroid',20,42);g.fillStyle='#777';g.font=F(400,11);g.fillText('Android 虚拟系统安装器',20,65);
      g.fillStyle='#fff';rr(g,14,88,W-28,90,13);g.fill();g.fillStyle='#222';g.font=F(600,13);g.fillText('选择 Android 版本',26,112);g.font=F(500,16);g.fillText(this.iaVersion||'Android 2.2',26,145);g.fillStyle='#777';g.font=F(400,10);g.fillText('点击此区域切换版本（Android 1.0 – 18 Beta 1）',26,164);
      const label=this.iaDownloading?'正在下载 '+Math.floor(this.iaProgress||0)+'%':this.iaDownloaded?'下载完成':'install the system';g.fillStyle='#202124';rr(g,20,H*.43,W-40,48,11);g.fill();g.fillStyle='#fff';g.textAlign='center';g.font=F(700,14);g.fillText(label,W/2,H*.43+29);
      if(this.iaDownloaded){g.fillStyle='#2879df';rr(g,20,H*.43+62,W-40,50,11);g.fill();g.fillStyle='#fff';g.font=F(700,16);g.fillText('Start system',W/2,H*.43+93);}
      if(this.iaPrompt){g.fillStyle='rgba(0,0,0,.8)';rr(g,18,H*.68,W-36,62,12);g.fill();g.fillStyle='#fff';g.font=F(700,15);g.fillText('Please lock the screen.',W/2,H*.68+37);}g.restore();return;
    }
    return baseDrawForMuseumApps.call(this);
  };
  const baseAppTapForMuseumApps=PhoneOS.prototype.appTap;
  const baseHomeTapForAndroid=PhoneOS.prototype.homeTap;
  PhoneOS.prototype.homeTap=function(x,y){
    if(!this.androidMode)return baseHomeTapForAndroid.call(this,x,y);
    if(this.state==='lock'){this.state='home';this.lastDraw=-1;this.dirtyOff=true;return;}
    if(this.androidShade){this.androidShade=false;this.lastDraw=-1;this.dirtyOff=true;return;}
    if(this.androidScreen){if(y>this.H-58||x<48){this.androidScreen=null;}else if(this.androidScreen==='settings'&&y>this.H*.12){this.androidSettingSelected=Math.floor((y-this.H*.14)/48);}this.lastDraw=-1;this.dirtyOff=true;return;}
    if(y>this.H-88){if(x>this.W*.68){this.androidPage=this.androidPage==='drawer'?'home':'drawer';}else if(x<this.W*.28){this.androidScreen='phone';}else if(x<this.W*.52){this.androidScreen='messages';}else this.androidScreen='browser';}
    else if(this.androidPage==='drawer'){const col=Math.max(0,Math.min(3,Math.floor(x/(this.W/4)))),row=Math.max(0,Math.floor((y-this.H*.35)/89)),labels=['电话','联系人','浏览器','相机','信息','图库','音乐','设置','日历','时钟','计算器','下载','地图','邮件','Play 商店','文件'],name=labels[row*4+col];if(name==='设置')this.androidScreen='settings';else if(name)this.androidScreen=name==='电话'?'phone':name==='信息'?'messages':name==='相机'?'camera':name==='图库'?'photos':name==='音乐'?'music':'app';}
    else {const top=this.H*.34,row=Math.max(0,Math.floor((y-top)/89)),col=Math.max(0,Math.min(3,Math.floor(x/(this.W/4)))),labels=['电话','联系人','浏览器','相机','信息','图库','音乐','设置'],name=labels[row*4+col];if(name==='设置')this.androidScreen='settings';else if(name)this.androidScreen=name==='电话'?'phone':name==='信息'?'messages':name==='相机'?'camera':name==='图库'?'photos':name==='音乐'?'music':'app';}
    this.lastDraw=-1;this.dirtyOff=true;
  };
  const basePointerForAndroid=PhoneOS.prototype.pointer;
  PhoneOS.prototype.pointer=function(type,x,y){
    if(this.androidMode){
      if(type==='down'){this.androidPtr={x,y};return;}
      if(type==='move')return;
      if(type==='up'&&this.androidPtr){const p=this.androidPtr,dy=y-p.y;this.androidPtr=null;
        if(p.y<48&&dy>28){this.androidShade=true;}
        else if(this.androidShade&&dy< -28){this.androidShade=false;}
        else if(this.state==='lock'){this.state='home';}
        else if(this.androidScreen){if(y>this.H-58||x<48)this.androidScreen=null;}
        else if(this.androidShade){this.androidShade=false;}
        else this.homeTap(x,y);
        this.lastDraw=-1;this.dirtyOff=true;return;
      }
      return;
    }
    return basePointerForAndroid.call(this,type,x,y);
  };

  PhoneOS.prototype.appTap=function(x,y){
    if(this.app==='settings'&&this.museumSettingsApps?.length){const i=Math.floor((y-105)/62);if(i>=0&&i<this.museumSettingsApps.length){const p=this.museumSettingsApps[i];this.iaVersion=this.iaVersion||'Android 2.2';this.openApp(p.id==='iphoneandroid'?'iphoneandroid':p.id);}return;}
    if(this.app==='iphoneandroid'){
      if(y>=88&&y<=178){const versions=['Android 1.0','Android 1.1','Android 1.5','Android 1.6','Android 2.0','Android 2.1','Android 2.2','Android 2.3','Android 3.0','Android 4.0','Android 4.1','Android 4.4','Android 5.0','Android 6.0','Android 7.0','Android 8.0','Android 9','Android 10','Android 11','Android 12','Android 13','Android 14','Android 15','Android 16','Android 17','Android 18 Beta 1'];const i=versions.indexOf(this.iaVersion||'Android 2.2');this.iaVersion=versions[(i+1)%versions.length];this.iaDownloaded=false;this.iaDownloading=false;this.iaPrompt=false;}
      else if(y>=this.H*.43&&y<this.H*.43+55&&!this.iaDownloaded){this.iaDownloading=true;this.iaDownloadStart=Date.now();this.iaProgress=0;}
      else if(this.iaDownloaded&&y>=this.H*.43+62&&y<this.H*.43+118)this.iaPrompt=true;this.lastDraw=-1;this.dirtyOff=true;return;
    }
    return baseAppTapForMuseumApps.call(this,x,y);
  };
  const baseTickForMuseumApps=PhoneOS.prototype.tick;
  PhoneOS.prototype.tick=function(now){if(this.iaDownloading){this.iaProgress=Math.min(100,(Date.now()-this.iaDownloadStart)/50);if(Date.now()-this.iaDownloadStart>=5000){this.iaDownloading=false;this.iaDownloaded=true;this.iaProgress=100;}this.lastDraw=-1;}return baseTickForMuseumApps.call(this,now);};
  const basePowerShortForMuseumApps=PhoneOS.prototype.powerShort;
  PhoneOS.prototype.powerShort=function(){if(this.iaPrompt){this.iaPrompt=false;this.iaDownloaded=false;this.iaDownloading=false;this.setAndroidMode((this.iaVersion||'Android 2.2').replace(/^Android /,''));return;}return basePowerShortForMuseumApps.call(this);};
  const basePowerLongForAndroidExit=PhoneOS.prototype.powerLong;
  PhoneOS.prototype.powerLong=function(){if(this.androidMode&&this.androidOriginal){this.go('boot');return;}return basePowerLongForAndroidExit.call(this);};

  window.PhoneOS = PhoneOS;

  // Windows desktop shell: version-specific boot branding, desktop, taskbar, start menu and window interactions.
  PhoneOS.prototype.drawWindowsDesktop = function(g){
    const W=this.W,H=this.H,v=String(this.firmwareVersion||this.d.windowsRelease||this.d.os||'Windows 11'),lower=v.toLowerCase();
    if(this.isWindowsPhoneRuntime()){this.drawWindowsPhoneShell(g,v);return;}
    const era=lower.includes('nt 4.0')?'nt4':lower.includes('nt 3.')?'nt3':lower.includes('1.0')?'w1':lower.includes('2.')?'w2':lower.includes('3.')?'w3':
      lower.includes('windows 95')?'w95':lower.includes('windows 98')?'w98':lower.includes('millennium')?'wme':
      lower.includes('windows 2000')?'w2000':lower.includes('xp')?'xp':lower.includes('vista')?'vista':
      lower.includes('windows 7')?'win7':lower.includes('windows 8')?'win8':lower.includes('windows 10')?'win10':'win11';
    this.windowsEra=era;
    const palettes={
      w1:['#c0c0c0','#a7a7a7','#000080'],w2:['#c0c0c0','#d4d4d4','#000080'],w3:['#008080','#c0c0c0','#000080'],nt3:['#008080','#b8b8b8','#000080'],nt4:['#12345a','#b8b8b8','#000080'],nt4:['#008080','#c0c0c0','#000080'],
      w95:['#008080','#008080','#000080'],w98:['#087e86','#087e86','#173b8d'],wme:['#2a6f9d','#183d75','#1d4d91'],w2000:['#008080','#008080','#001b58'],
      xp:['#245b9b','#75b8e8','#164d91'],vista:['#0c3156','#5bb6db','#122d59'],win7:['#123b66','#42a8ce','#0c2b50'],
      win8:['#542b83','#1b173b','#39235e'],win10:['#0759a6','#0a2445','#1167b6'],win11:['#152d50','#0b1426','#2478c9']
    };
    const colors=palettes[era],bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,colors[0]);bg.addColorStop(1,colors[1]);g.fillStyle=bg;g.fillRect(0,0,W,H);
    if(era==='xp'){
      g.fillStyle='#72a9df';g.fillRect(0,H*.48,W,H*.52);g.fillStyle='#6b9e32';g.beginPath();g.moveTo(0,H*.78);g.bezierCurveTo(W*.2,H*.52,W*.35,H*.7,W*.52,H*.66);g.bezierCurveTo(W*.7,H*.53,W*.82,H*.7,W,H*.56);g.lineTo(W,H);g.lineTo(0,H);g.fill();
      g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(W*.78,H*.2,H*.12,0,Math.PI*2);g.fill();
    }else if(era==='vista'||era==='win7'){
      g.save();g.globalAlpha=.42;for(let i=0;i<8;i++){g.strokeStyle=i%2?'#80d5ff':'#d8f5ff';g.lineWidth=H*.025;g.beginPath();g.ellipse(W*.57,H*.55,W*(.19+i*.055),H*(.1+i*.025),-.5,0,Math.PI*2);g.stroke();}g.restore();
      g.fillStyle='rgba(210,245,255,.1)';g.fillRect(0,H*.88,W,H*.12);
    }else if(era==='win11'){
      const bloom=g.createRadialGradient(W*.56,H*.42,2,W*.56,H*.42,W*.48);bloom.addColorStop(0,'rgba(66,160,255,.7)');bloom.addColorStop(.45,'rgba(39,104,197,.22)');bloom.addColorStop(1,'rgba(5,14,32,0)');g.fillStyle=bloom;g.fillRect(0,0,W,H);
      g.save();g.translate(W*.56,H*.48);g.rotate(-.36);for(let i=0;i<4;i++){g.fillStyle=['rgba(91,182,255,.23)','rgba(33,118,220,.25)','rgba(118,196,255,.18)','rgba(27,82,173,.2)'][i];g.beginPath();g.ellipse(0,0,W*(.16+i*.035),H*(.12+i*.03),i*.18,0,Math.PI*2);g.fill();}g.restore();
    }else if(era==='win8'){
      g.fillStyle='#1c1c1c';g.fillRect(0,0,W,H);
      const tiles=[['浏览器','#1687c9'],['文件','#0873ad'],['照片','#6b9b40'],['设置','#1478a8'],['此电脑','#4d4d4d'],['商店','#6a3f9d'],['音乐','#008b79'],['终端','#a34b38']];
      tiles.forEach((t,i)=>{const col=i%3,row=Math.floor(i/3),x=W*.08+col*W*.23,y=H*.13+row*H*.18;g.fillStyle=t[1];g.fillRect(x,y,W*.2,H*.15);g.fillStyle='#fff';g.font=Math.max(10,H*.022)+'px Segoe UI';g.fillText(t[0],x+9,y+H*.09);});
      g.fillStyle='#fff';g.font=Math.max(18,H*.045)+'px Segoe UI';g.fillText('开始',W*.08,H*.09);
    }else if(era==='win10'){
      const glow=g.createRadialGradient(W*.55,H*.45,2,W*.55,H*.45,W*.5);glow.addColorStop(0,'rgba(52,154,255,.38)');glow.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=glow;g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=H*.012;g.strokeRect(W*.18,H*.25,W*.34,H*.45);
    }
    const classic=era==='w1'||era==='w2'||era==='w3'||era==='nt3';
    const legacyTaskbar=classic||era==='nt4'||era==='w95'||era==='w98'||era==='w2000';
    const classicStart=legacyTaskbar||era==='wme';
    const icons=era==='w1'?['MS-DOS Executive','Clipboard','Calendar']:classic?['Program Manager','File Manager','Control Panel','Accessories']:['此电脑','浏览器','文档','回收站'];
    if(!['win8'].includes(era))icons.forEach((name,i)=>{
      const x=18+(i%2)*Math.max(78,W*.095),y=24+Math.floor(i/2)*Math.max(82,H*.15);
      g.fillStyle=['#e7e7e7','#f2c94c','#69b8e8','#c6c6c6'][i%4];rr(g,x,y,34,31,4);g.fill();
      g.fillStyle='#1a2430';g.font='bold 17px Arial';g.fillText(['▣','🌐','▤','♻'][i%4],x+7,y+22);
      g.fillStyle='#fff';g.font=Math.max(10,H*.018)+'px Arial';g.fillText(name,x-2,y+46);
    });
    if(classic){
      g.fillStyle='#c0c0c0';g.fillRect(0,0,W,Math.max(24,H*.06));g.fillStyle='#111';g.font='bold '+Math.max(11,H*.025)+'px Arial';
      g.fillText(era==='w1'?'File   Edit   View   Special':'File   Options   Window   Help',10,Math.max(17,H*.043));
      const x=W*.1,y=H*.14,w=W*.78,h=H*.65;g.fillStyle='#c0c0c0';g.fillRect(x,y,w,h);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(x,y,w,h);
      g.fillStyle='#000080';g.fillRect(x,y,w,Math.max(24,H*.055));g.fillStyle='#fff';g.font='bold '+Math.max(12,H*.027)+'px Arial';
      g.fillText(era==='w1'?'MS-DOS Executive':era==='w2'?'Windows 2.x · Overlapping windows':'Program Manager',x+10,y+H*.038);
      const groups=era==='w1'?['A:\\','C:\\','COMMAND.COM','CONTROL.EXE','NOTEPAD.EXE']:['Main','Accessories','Games','Applications'];
      groups.forEach((s,i)=>{const gx=x+24+(i%3)*w*.29,gy=y+H*.12+Math.floor(i/3)*H*.18;g.fillStyle='#e6e6e6';g.fillRect(gx,gy,w*.23,H*.13);g.strokeStyle='#555';g.strokeRect(gx,gy,w*.23,H*.13);g.fillStyle='#111';g.font=Math.max(10,H*.022)+'px Arial';g.fillText(s,gx+8,gy+H*.07);});
      if(era==='w2'){g.fillStyle='#d7d7d7';g.fillRect(W*.48,H*.36,W*.38,H*.3);g.strokeStyle='#fff';g.strokeRect(W*.48,H*.36,W*.38,H*.3);g.fillStyle='#000080';g.fillRect(W*.48,H*.36,W*.38,H*.05);g.fillStyle='#fff';g.fillText('Calculator',W*.5,H*.4);}
    }
    if(era==='win8'&&this.state!=='app'){
      // Windows 8/8.1 retain the tile-first Start screen instead of a classic desktop taskbar.
    }else{
      const barH=Math.max(28,H*.065),barY=H-barH;
      g.fillStyle=classic||era==='nt4'||era==='w95'||era==='w98'||era==='w2000'?'#c0c0c0':era==='wme'?'#1d5e9b':era==='xp'?'#2456a6':era==='vista'||era==='win7'?'rgba(15,30,48,.76)':era==='win10'?'rgba(20,27,37,.95)':'rgba(20,25,33,.88)';
      g.fillRect(0,barY,W,barH);
      if(classic||era==='nt4'||era==='w95'||era==='w98'||era==='w2000'||era==='wme'){
        g.fillStyle='#111';g.font='bold '+Math.max(11,H*.024)+'px Arial';g.fillText('开始',12,barY+barH*.68);
        g.fillStyle='#fff';g.strokeStyle='#555';g.strokeRect(8,barY+3,W*.13,barH-6);
      }else if(era==='win11'){
        g.fillStyle='#fff';g.font='bold '+Math.max(16,H*.032)+'px Segoe UI';g.textAlign='center';g.fillText('⊞',W*.5,barY+barH*.7);g.textAlign='left';
      }else{
        g.fillStyle='#fff';g.font='bold '+Math.max(16,H*.032)+'px Segoe UI';g.fillText('⊞',18,barY+barH*.7);
      }
      g.fillStyle=era==='w1'?'#222':'#fff';g.font=Math.max(10,H*.02)+'px Arial';g.textAlign='right';g.fillText(new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}),W-14,barY+barH*.66);g.textAlign='left';
    }
    if(this.windowsStart){
      const h=Math.min(H*.62,430);
      g.fillStyle=classicStart?'#c0c0c0':'rgba(20,28,42,.97)';rr(g,era==='win11'?W*.28:0,H-h,era==='win11'?W*.44:W*.42,h,classicStart?0:8);g.fill();
      g.fillStyle=classicStart?'#111':'#fff';g.font='bold '+Math.max(13,H*.027)+'px Arial';g.fillText('开始',era==='win11'?W*.31:18,H-h+30);
      ['应用程序','文件资源管理器','设置','电源'].forEach((s,i)=>{g.font=Math.max(11,H*.022)+'px Arial';g.fillText(s,(era==='win11'?W*.31:24),H-h+76+i*42);});
    }
    if(this.state==='app'){
      const x=W*.13,y=H*.12,w=W*.72,h=H*.72;g.fillStyle='rgba(0,0,0,.42)';g.fillRect(0,0,W,H);
      g.fillStyle=classic?'#c0c0c0':'#f2f3f5';rr(g,x,y,w,h,classic?0:8);g.fill();
      g.fillStyle=classic?'#000080':'#1559a6';g.fillRect(x,y,w,Math.max(25,H*.055));g.fillStyle='#fff';
      g.font='bold '+Math.max(12,H*.026)+'px Arial';g.fillText(this.windowsAppTitle||'文件资源管理器',x+14,y+H*.038);
      g.fillStyle='#e34b4b';rr(g,x+w-36,y+5,28,Math.max(18,H*.04),3);g.fill();g.fillStyle='#fff';g.fillText('×',x+w-29,y+H*.037);
      g.fillStyle='#242832';g.font=Math.max(12,H*.026)+'px Arial';
      g.fillText(this.windowsAppTitle==='浏览器'?'欢迎使用 Microsoft Edge':this.windowsAppTitle==='设置'?'系统 · 显示 · 网络 · 更新':this.windowsAppTitle==='终端'?'C:\\\\Users\\\\Museum>_':'此电脑   文档   下载   图片',x+22,y+H*.16);
      g.strokeStyle='#c8cbd0';g.strokeRect(x+12,y+H*.1,w-24,h-H*.16);
    }
  };
  PhoneOS.prototype.isWindowsPhoneRuntime=function(){const v=String(this.firmwareVersion||this.d.windowsRelease||this.d.os||'').toLowerCase();return !!this.windowsPhoneMode||!!this.d.windowsPhone||v.includes('windows phone')||v.includes('windows 10 mobile');};
  PhoneOS.prototype.drawWindowsPhoneShell=function(g,version){
    const W=this.W,H=this.H,v=String(version||this.d.windowsRelease||'Windows Phone 8.1').toLowerCase();
    const era=v.includes('windows 10')?'w10m':v.includes('8.1')?'wp81':v.includes('7.8')?'wp78':v.includes('8')?'wp8':v.includes('7.5')?'wp75':'wp7';
    this.windowsPhoneEra=era;const accent=era==='w10m'?'#0078d7':'#00a6d6';g.fillStyle='#000';g.fillRect(0,0,W,H);
    if(this.state==='boot'){g.fillStyle='#fff';g.textAlign='center';g.font='bold '+Math.max(22,W*.12)+'px Segoe UI';g.fillText('⊞',W/2,H*.43);g.font=Math.max(11,W*.045)+'px Segoe UI';g.fillText(era==='w10m'?'Microsoft Lumia':'Windows Phone',W/2,H*.53);for(let i=0;i<5;i++){g.fillStyle='rgba(255,255,255,'+(.22+i*.13)+')';g.beginPath();g.arc(W*.36+i*W*.07,H*.62,Math.max(2,W*.009),0,Math.PI*2);g.fill();}g.textAlign='left';return;}
    if(this.state==='off'||this.state==='sleep')return;
    if(this.state==='shutdown'){g.fillStyle='#fff';g.textAlign='center';g.font=Math.max(14,W*.05)+'px Segoe UI';g.fillText('正在关闭手机…',W/2,H*.5);g.textAlign='left';return;}
    if(this.state==='lock'){const grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,accent);grad.addColorStop(1,'#18243b');g.fillStyle=grad;g.fillRect(0,0,W,H);g.fillStyle='#fff';g.textAlign='left';g.font='300 '+Math.max(34,W*.16)+'px Segoe UI Light';g.fillText('9:41',W*.09,H*.25);g.font=Math.max(12,W*.045)+'px Segoe UI';g.fillText('星期三 · 12月31日',W*.1,H*.29);g.textAlign='center';g.fillText('向上滑动以解锁',W/2,H*.91);g.textAlign='left';return;}
    if(this.state==='app'){g.fillStyle='#fff';g.textAlign='left';g.font='300 '+Math.max(20,W*.085)+'px Segoe UI Light';g.fillText(this.windowsPhoneAppTitle||'应用',W*.08,H*.16);g.fillStyle=accent;g.fillRect(W*.08,H*.23,W*.84,2);g.fillStyle='#ddd';g.font=Math.max(12,W*.042)+'px Segoe UI';const lines=this.windowsPhoneAppTitle==='设置'?['系统','主题','Wi-Fi','蓝牙','帐户','更新和安全']:this.windowsPhoneAppTitle==='照片'?['相机胶卷','相册','收藏夹']:['Windows Phone','应用内容','触摸以继续'];lines.forEach((line,i)=>{g.fillText(line,W*.1,H*(.32+i*.075));g.strokeStyle='#333';g.beginPath();g.moveTo(W*.08,H*(.35+i*.075));g.lineTo(W*.92,H*(.35+i*.075));g.stroke();});g.textAlign='center';g.fillStyle='#888';g.fillText('◁           ○           ▢',W/2,H*.965);g.textAlign='left';return;}
    const tiles=[['电话','#1687c8','☎'],['联系人','#7b4aa8','♙'],['短信','#008a78','✉'],['Internet Explorer','#0876bc','e'],['照片','#8a4c9f','▧'],['商店','#087c72','▣'],['设置','#555b63','⚙'],['Office','#c54b32','O'],['地图','#397f9c','⌖'],['音乐','#a33b72','♫'],['日历','#2863a5','31'],['Xbox','#4d8a39','X']];
    if(era==='wp7'||era==='wp75'||era==='wp78')tiles.splice(8,4);
    const margin=W*.07,gap=W*.025,tw=(W-margin*2-gap)/2,th=Math.min(H*.14,tw*.82),top=H*.12;
    g.fillStyle='#fff';g.textAlign='left';g.font='300 '+Math.max(24,W*.105)+'px Segoe UI Light';g.fillText('start',margin,H*.09);g.fillStyle='#aaa';g.font=Math.max(9,W*.032)+'px Segoe UI';g.fillText(era==='w10m'?'Windows 10 Mobile':era.toUpperCase().replace('WP','Windows Phone '),margin,H*.115);
    tiles.forEach((tile,i)=>{const x=margin+(i%2)*(tw+gap),y=top+Math.floor(i/2)*(th+gap)-this.windowsPhoneScroll;if(y>H||y+th<top)return;g.fillStyle=tile[1];g.fillRect(x,y,tw,th);g.fillStyle='#fff';g.font=Math.max(18,tw*.26)+'px Segoe UI';g.fillText(tile[2],x+tw*.09,y+th*.48);g.font=Math.max(9,W*.035)+'px Segoe UI';g.fillText(tile[0],x+tw*.09,y+th*.83);});
    g.fillStyle='#888';g.textAlign='center';g.font=Math.max(9,W*.032)+'px Segoe UI';g.fillText('◁             ○             ▢',W/2,H*.97);g.textAlign='left';
  };
  PhoneOS.prototype.windowsPhonePointer=function(type,x,y){
    const W=this.W,H=this.H;if(type==='down'){this.ptr={x0:x,y0:y};return;}if(type!=='up'||!this.ptr)return;const p=this.ptr;this.ptr=null;
    if(Math.abs(y-p.y0)>24){this.windowsPhoneScroll=Math.max(0,this.windowsPhoneScroll+p.y0-y);this.draw();return;}
    if(['off','boot','shutdown'].includes(this.state))return;
    if(this.state==='lock'){this.go('home');this.draw();return;}
    if(y>H*.925){if(this.state==='app')this.go('home');else if(this.state==='home')this.go('lock');this.draw();return;}
    if(this.state==='app'){if(x>W*.78&&y<H*.14)this.go('home');this.draw();return;}
    if(this.state==='home'){const margin=W*.07,gap=W*.025,tw=(W-margin*2-gap)/2,th=Math.min(H*.14,tw*.82),col=Math.max(0,Math.min(1,Math.floor((x-margin)/(tw+gap)))),row=Math.max(0,Math.floor((y-H*.12+this.windowsPhoneScroll)/(th+gap))),idx=row*2+col,names=['电话','联系人','短信','Internet Explorer','照片','商店','设置','Office','地图','音乐','日历','Xbox'],ids=['phone','contacts','messages','browser','photos','store','settings','office','maps','music','calendar','xbox'];this.windowsPhoneAppTitle=names[idx]||'应用';this.openApp(ids[idx]||'store');}
    this.dirtyOff=true;this.lastDraw=-1;this.emit();this.draw();
  };
  PhoneOS.prototype.windowsPointer = function(type,x,y){
    const W=this.W,H=this.H,bar=H-Math.max(28,H*.065);
    if(type==='down'){this.ptr={x0:x,y0:y};return;}
    if(type==='move'||!this.ptr)return;
    if(type==='up'){const p=this.ptr;this.ptr=null;if(Math.hypot(x-p.x0,y-p.y0)>12)return;
      if(this.state==='off'||this.state==='boot')return;
      if(y>=bar){const startHit=this.windowsEra==='win11'?(x>W*.42&&x<W*.58):x<W*.14;if(startHit){this.windowsStart=!this.windowsStart;if(this.state==='app')this.go('home');}else if(this.state==='app'){this.go('home');}else{this.windowsStart=false;} }
      else if(this.windowsStart){const idx=Math.max(0,Math.min(3,Math.floor((y-(H-Math.min(H*.58,430)+48))/42)));const names=['应用程序','文件资源管理器','设置','电源'];this.windowsStart=false;if(idx===3)this.go('shutdown');else this.openApp(idx===2?'settings':idx===0?'store':'documents');this.windowsAppTitle=names[idx];}
      else if(this.state==='app'&&x>W*.82&&y<H*.25){this.go('home');}
      else if(this.state==='home'){if(this.windowsEra==='win8'){const col=Math.max(0,Math.min(2,Math.floor((x-W*.08)/(W*.23)))),row=Math.max(0,Math.floor((y-H*.13)/(H*.18))),idx=row*3+col,ids=['browser','documents','photos','settings','computer','store','music','terminal'];this.windowsAppTitle=['浏览器','文件','照片','设置','此电脑','商店','音乐','终端'][idx]||'商店';this.openApp(ids[idx]||'store');}else{const col=Math.max(0,Math.floor((x-18)/Math.max(78,W*.095))),row=Math.max(0,Math.floor((y-24)/Math.max(82,H*.15))),idx=row*2+col;const ids=['computer','browser','documents','recycle'];this.windowsAppTitle=['此电脑','浏览器','文档','回收站'][idx]||'文件资源管理器';this.openApp(ids[idx]||'computer');}}
      this.dirtyOff=true;this.lastDraw=-1;this.emit();
    }
  };
  const museumDrawBeforeWindows=PhoneOS.prototype.draw;
  PhoneOS.prototype.draw=function(){
    if(!this.isWindows||this.androidMode)return museumDrawBeforeWindows.call(this);
    const g=this.g,W=this.W,H=this.H,scale=this.renderScale||S;
    g.save();g.setTransform(scale,0,0,scale,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);
    const version=String(this.firmwareVersion||this.d.windowsRelease||'Windows 11'),lower=version.toLowerCase();
    if(this.isWindowsPhoneRuntime()){this.drawWindowsPhoneShell(g,version);g.restore();return;}
    const year=lower.includes('nt 3.')?1994:lower.includes('nt 4.0')?1996:lower.includes('1.0')?1985:lower.includes('2.')?1987:lower.includes('3.')?1992:lower.includes('95')?1995:lower.includes('98')?1998:lower.includes('2000')?2000:lower.includes('millennium')?2000:lower.includes('xp')?2001:lower.includes('vista')?2007:lower.includes('windows 7')?2009:lower.includes('windows 8')?2012:lower.includes('windows 10')?2015:2021;
    if(this.state==='boot'){
      const dosText=lower.includes('windows 1.')||lower.includes('windows 2.')||lower.includes('windows 3.')||lower.includes('workgroups'),dosGui=lower.includes('windows 95')||lower.includes('windows 98')||lower.includes('millennium'),ntShell=lower.includes('nt 3.')||lower.includes('nt 4.0')||lower.includes('windows 2000')||lower.includes('windows xp');this.windowsBootEra=dosText?'dos-bootstrap':dosGui?'dos-vmm':ntShell?'classic-nt-loader':year<2012?'aero-loader':year<2015?'metro-loader':'modern-loader';
      g.fillStyle=dosText||dosGui||ntShell?'#000':year<2015?'#061426':'#05080e';g.fillRect(0,0,W,H);
      if(dosText){
        g.fillStyle='#e5e5e5';g.font='14px monospace';g.textAlign='left';
        g.fillText('Starting MS-DOS...',W*.08,H*.34);g.fillText('HIMEM.SYS  EMM386.EXE',W*.08,H*.4);
        g.fillText('Microsoft Windows '+version.replace(/^Windows\s*/i,''),W*.08,H*.49);
        g.fillText('C:\\WINDOWS> WIN',W*.08,H*.58);
        g.fillStyle='#aaa';g.fillRect(W*.08,H*.68,W*.68,5);g.fillStyle='#fff';g.fillRect(W*.08,H*.68,W*.4,5);
      }else{
        const cx=W/2,cy=H*.4,s=Math.min(W,H)*.105;
        const panes=year<2012?['#f35325','#81bc06','#05a6f0','#ffba08']:['#e8f3ff','#cce6ff','#8ecbff','#d7ebff'];
        panes.forEach((color,i)=>{const x=i%2,y=Math.floor(i/2);g.fillStyle=color;g.fillRect(cx+(x?5:-s)-s*.02,cy+(y?5:-s)-s*.02,s*.88,s*.88);});
        if(year>=2007&&year<2012){
          const pulse=(Date.now()%1200)/1200;
          g.strokeStyle='rgba(180,230,255,.78)';g.lineWidth=Math.max(2,H*.006);g.beginPath();g.arc(cx,cy+s*1.45,s*.42,pulse*Math.PI*1.8,pulse*Math.PI*1.8+Math.PI*1.4);g.stroke();
        }else{
          const pulse=(Date.now()%1000)/1000;
          for(let i=0;i<5;i++){const angle=(i/5)*Math.PI*2+pulse*Math.PI*2;g.fillStyle='rgba(235,245,255,'+(0.25+i*.14)+')';g.beginPath();g.arc(cx+Math.cos(angle)*s*.9,cy+s*1.42+Math.sin(angle)*s*.2,Math.max(2,H*.004),0,Math.PI*2);g.fill();}
        }
        g.fillStyle='#fff';g.font='500 '+Math.max(15,H*.04)+'px Segoe UI,Arial';g.textAlign='center';
        g.fillText(year<2007?'Microsoft Windows '+version.replace(/^Windows\s*/i,''):version,cx,H*.68);
        if(year<2007){g.strokeStyle='#aaa';g.strokeRect(W*.34,H*.76,W*.32,7);g.fillStyle='#ddd';g.fillRect(W*.34,H*.76,W*.18,7);}
        g.textAlign='left';
      }
    }else if(this.state==='shutdown'){
      g.fillStyle='#05080d';g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font=Math.max(16,H*.04)+'px Segoe UI';g.textAlign='center';g.fillText('正在关闭 Windows…',W/2,H/2);g.textAlign='left';
    }else if(this.state!=='off'&&this.state!=='sleep')this.drawWindowsDesktop(g);
    g.restore();
  };
  const museumPointerBeforeWindows=PhoneOS.prototype.pointer;
  PhoneOS.prototype.pointer=function(type,x,y){if(this.isWindows&&!this.androidMode){if(this.isWindowsPhoneRuntime())this.windowsPhonePointer(type,x,y);else this.windowsPointer(type,x,y);return;}return museumPointerBeforeWindows.call(this,type,x,y);};
})();
