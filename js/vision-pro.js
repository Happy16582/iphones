/* Browser-based Apple Vision Pro / visionOS spatial experience.
   Camera access is requested only after the visitor presses Wear. */
(function(){
 class VisionProExperience{
  constructor(){
   this.active=false;this.stream=null;this.device=null;this.bootTimer=null;this.appWindow=null;this.mode='home';
   this.mount();
  }
  mount(){
   const root=document.createElement('section');root.id='visionExperience';root.className='vp-experience';root.hidden=true;
   root.innerHTML=`
    <video class="vp-passthrough" id="vpPassthrough" autoplay muted playsinline></video>
    <div class="vp-camera-fallback" id="vpCameraFallback"><div class="vp-fallback-mark">◌</div><b>环境透视模拟</b><span>摄像头不可用时显示此空间背景</span></div>
    <div class="vp-vignette"></div>
    <div class="vp-boot" id="vpBoot"><div class="vp-apple"><svg viewBox="0 0 100 100" aria-label="Apple"><path d="M54 17c8-12 21-15 30-14-1 13-10 23-23 24M49 28C34 17 15 24 8 41c-9 23 4 52 18 59 9 4 15-2 25-2s16 6 25 2c9-5 17-21 20-33-14-5-18-26-1-35-13-13-31-11-46-4Z" fill="white"/></svg></div><div class="vp-boot-progress"><i></i></div><span>正在启动 visionOS…</span></div>
    <div class="vp-ui" id="vpUI" hidden>
     <header class="vp-menubar"><span class="vp-menubar-brand">◉</span><span id="vpDate">空间计算</span><span class="vp-menu-center">环境 · 透视</span><span class="vp-status">◉　Wi‑Fi　100%</span><button id="vpExit" aria-label="摘下 Vision Pro">摘下</button></header>
     <div class="vp-home" id="vpHome">
      <div class="vp-home-heading"><small>空间计算</small><h1>你好。</h1><p>看向一个 App，然后轻点以打开。</p></div>
      <div class="vp-app-grid">
       <button data-vp-app="photos"><span class="vp-app-icon photos">▧</span><b>照片</b></button>
       <button data-vp-app="safari"><span class="vp-app-icon safari">◉</span><b>Safari</b></button>
       <button data-vp-app="settings"><span class="vp-app-icon settings">⚙</span><b>设置</b></button>
       <button data-vp-app="files"><span class="vp-app-icon files">▰</span><b>文件</b></button>
       <button data-vp-app="tv"><span class="vp-app-icon tv">▶</span><b>Apple TV</b></button>
       <button data-vp-app="messages"><span class="vp-app-icon messages">●</span><b>信息</b></button>
       <button data-vp-app="environments"><span class="vp-app-icon environments">◒</span><b>环境</b></button>
       <button data-vp-app="gallery"><span class="vp-app-icon gallery">✧</span><b>空间图库</b></button>
      </div>
      <div class="vp-home-footer"><span>眼动与手势交互 · 浏览器触控 / 鼠标模拟</span><span id="vpCameraStatus">正在连接环境摄像头</span></div>
     </div>
     <div class="vp-window" id="vpWindow" hidden><div class="vp-window-bar" id="vpWindowBar"><span class="vp-window-dot"></span><b id="vpWindowTitle">照片</b><button id="vpWindowClose" aria-label="关闭窗口">×</button></div><div class="vp-window-content" id="vpWindowContent"></div></div>
     <div class="vp-dock"><button data-vp-app="photos">▧</button><button data-vp-app="safari">◉</button><button data-vp-app="settings">⚙</button><button data-vp-app="gallery">✧</button></div>
    </div>`;
   document.body.appendChild(root);this.root=root;
   root.querySelectorAll('[data-vp-app]').forEach(b=>b.addEventListener('click',()=>this.openApp(b.dataset.vpApp)));
   root.querySelector('#vpExit').addEventListener('click',()=>this.exit());
   root.querySelector('#vpWindowClose').addEventListener('click',()=>{root.querySelector('#vpWindow').hidden=true;});
   this.enableWindowDrag();
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.active)this.stopCamera();});
   window.addEventListener('pagehide',()=>this.stopCamera());
  }
  async enter(device){
   if(this.active)return;
   const selected=window.museum?.current;
   if(selected?.d?.visionPro&&(!selected.os.isOn()||['boot','shutdown'].includes(selected.os.state)))return;
   this.active=true;this.device=device;this.root.hidden=false;this.root.classList.add('vp-entering');
   const status=this.root.querySelector('#vpCameraStatus'),video=this.root.querySelector('#vpPassthrough'),fallback=this.root.querySelector('#vpCameraFallback');
   status.textContent='正在请求后置摄像头权限…';
   let cameraReady=false,cameraTimer=null,playTimer=null;
   this.root.querySelector('#vpBoot').hidden=false;this.root.querySelector('#vpUI').hidden=true;
   this.root.classList.remove('vp-entering');this.root.classList.add('vp-booting');clearTimeout(this.bootTimer);
   this.bootTimer=setTimeout(()=>{
    if(!this.active)return;
    this.root.classList.remove('vp-booting');this.root.querySelector('#vpBoot').hidden=true;this.root.querySelector('#vpUI').hidden=false;
    this.root.querySelector('#vpDate').textContent=this.device?.os||'visionOS';
    if(cameraReady){fallback.hidden=true;this.root.querySelector('#vpCameraStatus').textContent='后置摄像头实时透视';}else{fallback.hidden=false;this.root.querySelector('#vpCameraStatus').textContent='摄像头未连接 · 模拟透视模式';}
   },3200);
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('当前浏览器不支持摄像头访问');
    this.cameraRequestExpired=false;
    const request=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    request.then(lateStream=>{if(this.cameraRequestExpired||!this.active)lateStream.getTracks().forEach(t=>t.stop());}).catch(()=>{});
    const timeout=new Promise((_,reject)=>{cameraTimer=setTimeout(()=>{this.cameraRequestExpired=true;reject(new Error('摄像头权限请求超时'));},30000);});
    const stream=await Promise.race([request,timeout]);clearTimeout(cameraTimer);this.cameraRequestExpired=false;
    if(!this.active){stream.getTracks().forEach(t=>t.stop());return;}
    this.stream=stream;video.srcObject=stream;await Promise.race([video.play(),new Promise((_,reject)=>{playTimer=setTimeout(()=>reject(new Error('摄像头视频启动超时')),8000);})]);clearTimeout(playTimer);cameraReady=true;fallback.hidden=true;status.textContent='后置摄像头已连接 · 实时环境透视';
   }catch(error){
    clearTimeout(cameraTimer);clearTimeout(playTimer);clearTimeout(this.bootTimer);this.stopCamera();fallback.hidden=false;status.textContent='摄像头未连接 · 使用模拟环境';this.root.dataset.cameraError=error?.name||'unavailable';
    this.root.classList.remove('vp-booting');this.root.querySelector('#vpBoot').hidden=true;this.root.querySelector('#vpUI').hidden=false;
   }
   if(!this.active)return;
  }
  stopCamera(){if(this.stream){this.stream.getTracks().forEach(t=>t.stop());this.stream=null;}const v=this.root?.querySelector('#vpPassthrough');if(v)v.srcObject=null;}
  exit(){
   if(!this.active)return;this.active=false;clearTimeout(this.bootTimer);this.stopCamera();const selected=window.museum?.current;if(selected?.d?.visionPro&&selected.os.state==='sleep')selected.os.go('home');this.root.hidden=true;this.root.classList.remove('vp-entering','vp-booting');this.root.querySelector('#vpWindow').hidden=true;this.root.querySelector('#vpUI').hidden=true;this.root.querySelector('#vpBoot').hidden=false;this.mode='home';const btn=document.querySelector('#visionWear');if(btn){btn.querySelector('span').textContent='戴上 Vision Pro';btn.querySelector('b').textContent='◉';}
  }
  openApp(id){
   if(!this.active||this.root.querySelector('#vpUI').hidden)return;
   const names={photos:'照片',safari:'Safari',settings:'设置',files:'文件',tv:'Apple TV',messages:'信息',environments:'环境',gallery:'空间图库'};
   const content=this.root.querySelector('#vpWindowContent');let body='';
   if(id==='photos')body='<div class="vp-app-hero photo-hero"><span>空间照片</span><b>回忆，近在眼前。</b><small>空间照片与全景照片</small></div><div class="vp-photo-row"><div>山间日落</div><div>海岸线</div><div>城市夜景</div></div>';
   else if(id==='safari')body='<div class="vp-browser-bar">⌕　搜索或输入网站名称</div><div class="vp-app-hero safari-hero"><b>Safari</b><span>探索整个空间网络</span></div>';
   else if(id==='settings')body='<h2>设置</h2><div class="vp-setting-row"><span>环境透视</span><b>已开启</b></div><div class="vp-setting-row"><span>空间音频</span><b>模拟</b></div><div class="vp-setting-row"><span>眼动与手势</span><b>触控 / 鼠标模拟</b></div><div class="vp-setting-row"><span>visionOS 版本</span><b>'+this.escape(this.device?.os||'visionOS')+'</b></div>';
   else if(id==='files')body='<h2>文件</h2><div class="vp-file-list"><div>▧　最近项目</div><div>▰　我的空间</div><div>☁　iCloud Drive（模拟）</div></div>';
   else if(id==='tv')body='<div class="vp-app-hero tv-hero"><span>Apple TV</span><b>为大银幕而生。</b><small>空间影院体验（模拟）</small></div>';
   else if(id==='messages')body='<h2>信息</h2><div class="vp-message">你好！欢迎来到空间计算。</div>';
   else if(id==='environments')body='<h2>环境</h2><div class="vp-photo-row"><button data-vp-env="mountain">☀ 山脉</button><button data-vp-env="moon">☾ 月球</button><button data-vp-env="theater">▣ 影院</button></div><p>环境切换为界面模拟，不会修改真实摄像头画面。</p>';
   else body='<div class="vp-app-hero gallery-hero"><span>空间图库</span><b>探索沉浸式内容</b><small>空间场景与互动内容</small></div>';
   content.innerHTML=body;this.root.querySelector('#vpWindowTitle').textContent=names[id]||'App';this.root.querySelector('#vpWindow').hidden=false;
   content.querySelectorAll('[data-vp-env]').forEach(b=>b.addEventListener('click',()=>{this.root.dataset.environment=b.dataset.vpEnv;content.querySelectorAll('[data-vp-env]').forEach(x=>x.classList.toggle('active',x===b));}));
  }
  enableWindowDrag(){
   const bar=this.root.querySelector('#vpWindowBar'),win=this.root.querySelector('#vpWindow');let drag=null;
   bar.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=win.getBoundingClientRect();drag={x:e.clientX-r.left,y:e.clientY-r.top};bar.setPointerCapture(e.pointerId);});
   bar.addEventListener('pointermove',e=>{if(!drag)return;win.style.left=Math.max(12,Math.min(innerWidth-win.offsetWidth-12,e.clientX-drag.x))+'px';win.style.top=Math.max(58,Math.min(innerHeight-win.offsetHeight-90,e.clientY-drag.y))+'px';});
   const end=()=>drag=null;bar.addEventListener('pointerup',end);bar.addEventListener('pointercancel',end);
  }
  escape(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 }
 window.VisionProExperience=new VisionProExperience();
})();