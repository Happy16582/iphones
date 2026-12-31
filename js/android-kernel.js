/* Museum Android virtual kernel. Browser-side deterministic OS model;
 * not a bootable Linux image and never accesses host files or hardware. */
(function(root){
'use strict';
const clone=o=>JSON.parse(JSON.stringify(o));
class AndroidKernel {
 constructor(release,deviceId){
  this.release=String(release);this.deviceId=deviceId||'museum-device';
  const profiles={
   '1.0':['Base 1.0','2.6.25','Dalvik VM',192,512,1,1],
   '1.1':['Base 1.1','2.6.25','Dalvik VM',192,512,1,2],
   '1.5':['Cupcake','2.6.27','Dalvik VM',192,512,1,3],
   '1.6':['Donut','2.6.29','Dalvik VM',256,1024,1,4],
   '2.0':['Eclair','2.6.29','Dalvik VM',256,1024,1,5],
   '2.1':['Eclair','2.6.29','Dalvik VM',256,1024,1,7],
   '2.2':['Froyo','2.6.32','Dalvik VM',256,1024,1,8],
   '2.3':['Gingerbread','2.6.35','Dalvik VM',512,2048,1,9],
   '3.0':['Honeycomb','2.6.36','Dalvik VM',1024,8192,2,11],
   '4.0':['Ice Cream Sandwich','3.0.1','Dalvik VM',1024,8192,2,14],
   '4.1':['Jelly Bean','3.0.31','Dalvik VM',1024,8192,2,16],
   '4.2':['Jelly Bean 4.2','3.4','Dalvik VM',1024,8192,2,17],
   '4.3':['Jelly Bean 4.3','3.4','Dalvik VM',1024,8192,4,18],
   '4.4':['KitKat','3.4','Dalvik VM',1024,8192,4,19],
   '5.0':['Lollipop','3.4','ART',2048,16384,4,21],
   '6.0':['Marshmallow','3.10','ART',2048,32768,4,23],
   '7.0':['Nougat','3.18','ART',3072,32768,4,24],
   '7.1':['Nougat MR1','3.18','ART',3072,32768,4,25],
   '8.0':['Oreo','4.4','ART',4096,65536,4,26],
   '8.1':['Oreo MR1','4.4','ART',4096,65536,4,27],
   '9':['Pie','4.9','ART',4096,65536,4,28],
   '10':['Android 10','4.14','ART',4096,65536,8,29],
   '11':['Android 11','4.19','ART',6144,131072,8,30],
   '12':['Android 12','5.4','ART',6144,131072,8,31],
   '13':['Tiramisu','5.10','ART',8192,131072,8,33],
   '14':['Upside Down Cake','5.15','ART',8192,131072,8,34],
   '15':['Vanilla Ice Cream','6.1','ART',8192,131072,8,35],
   '16':['Baklava','6.6','ART',8192,131072,8,36],
   '17':['Cinnamon Bun','6.12','ART',8192,131072,8,37],
   '18':['Android 18 Beta 1','6.15-virtual','ART',12288,262144,8,38]
  };
  const key=Object.keys(profiles).sort((a,b)=>b.length-a.length).find(k=>this.release===k||this.release.startsWith(k+' '))||'17';
  const p=profiles[key];
  this.profile={name:p[0],linux:p[1],init:key==='2.2'?'init.rc':'first-stage init + init.rc',fs:Number(key.split('.')[0])>=10?'EROFS / F2FS':key==='2.2'?'YAFFS2 / ext3':'ext4 / F2FS',runtime:p[2],ram:p[3]*1024*1024,storage:p[4]*1024*1024,cores:p[5],api:p[6],services:['servicemanager','vold','netd','surfaceflinger','mediaserver','zygote','system_server','audioserver'],drivers:['display','touchscreen','keypad','battery','wifi','radio','camera','audio','usb','bluetooth','sensors','vibrator','gpu']};

  this.state='off';this.clock=0;this.pid=1;this.processes=new Map();this.services=new Map();
  this.files=new Map();this.permissions=new Map();this.drivers=new Map();this.events=[];
  this.memory={total:this.profile.ram,used:0,allocations:new Map()};
  this.scheduler={queue:[],cursor:0,slices:0,policy:'round-robin'};
  this.bootStage='off';this.bootProgress=0;this.uptime=0;this.crashes=0;this.lastError=null;
  this._seedFilesystem();this._seedDrivers();
 }
 log(type,message){this.events.push({time:this.clock,type,message});if(this.events.length>160)this.events.shift();}
 _seedFilesystem(){
  const dirs=['/','/system','/system/bin','/system/etc','/system/framework','/system/app','/system/priv-app','/vendor','/vendor/etc','/data','/data/app','/data/data','/data/system','/cache','/dev','/proc','/sys','/mnt','/storage','/sdcard'];
  dirs.forEach(p=>this.files.set(p,{type:'dir',mode:493,owner:'root',data:null}));
  const files={
   '/system/build.prop':'ro.build.version.release='+this.release+'\nro.build.version.sdk='+this.profile.api+'\nro.product.device='+this.deviceId+'\nro.kernel.version='+this.profile.linux,
   '/system/etc/hosts':'127.0.0.1 localhost\n',
   '/init.rc':'on early-init\n    mount tmpfs tmpfs /dev\non init\n    mkdir /data 0771 system system\non boot\n    class_start core\n    class_start main\n',
   '/proc/version':'Linux version '+this.profile.linux+' (museum-virtual-kernel)',
   '/proc/cpuinfo':'processor\t: 0\nmodel name\t: Museum Virtual ARM',
   '/proc/meminfo':'MemTotal: '+Math.floor(this.profile.ram/1024)+' kB'
  };
  Object.entries(files).forEach(([p,data])=>this.files.set(p,{type:'file',mode:420,owner:'root',data}));
 }
 _seedDrivers(){this.profile.drivers.forEach(n=>this.drivers.set(n,{name:n,state:'unbound',major:0,minor:0,interrupts:0}));}
 boot(){if(this.state==='running'||this.state==='booting')return false;this.state='booting';this.bootStage='bootloader';this.bootProgress=0;this.clock++;this.log('kernel','Boot sequence started');return true;}
 _bootStep(){
  const stages=['bootloader','kernel-init','memory','vfs','drivers','init','services','zygote','system-server','launcher'];
  const i=Math.min(stages.length-1,Math.floor(this.bootProgress/10));this.bootStage=stages[i];this.bootProgress=Math.min(100,this.bootProgress+2);
  if(this.bootStage==='drivers')this.drivers.forEach(d=>{d.state='ready';d.major=1;d.interrupts++;});
  if(this.bootStage==='services')this.profile.services.forEach(n=>this.startService(n));
  if(this.bootStage==='zygote'&&!this.processByName('zygote'))this.spawn('zygote','root',0,18);
  if(this.bootStage==='system-server'&&!this.processByName('system_server'))this.spawn('system_server','system',1000,36);
  if(this.bootProgress>=100){this.state='running';this.bootStage='complete';this.uptime=0;this.spawn('com.android.systemui','system',1000,48);this.spawn('com.android.launcher','system',1000,32);this.log('kernel','Android userspace ready; launcher started');}
 }
 startService(name){if(this.services.has(name))return this.services.get(name);const p=this.spawn(name,'system',1000,8);const s={name,state:p?'running':'failed',pid:p?p.pid:null,restarts:0};this.services.set(name,s);return s;}
 stopService(name){const s=this.services.get(name);if(!s)return false;if(s.pid)this.kill(s.pid);s.state='stopped';return true;}
 spawn(name,user,uid,memoryMb){
  const mb=Math.max(1,Number(memoryMb)||8),bytes=mb*1024*1024;
  if(this.memory.used+bytes>this.memory.total){this.lastError='ENOMEM';this.log('oom','Cannot start '+name+': out of memory');return null;}
  const p={pid:this.pid++,name,user:user||'u0_a'+(this.pid+1),uid:uid==null?10000:uid,state:'runnable',priority:0,memory:bytes,cpuTicks:0,started:this.clock,foreground:false,crashes:0};
  this.processes.set(p.pid,p);this.memory.allocations.set(p.pid,bytes);this.memory.used+=bytes;this.scheduler.queue.push(p.pid);this.log('process','fork/exec '+name+' pid='+p.pid);return p;
 }
 processByName(name){return Array.from(this.processes.values()).find(p=>p.name===name)||null;}
 kill(pid){const p=this.processes.get(Number(pid));if(!p)return false;this.processes.delete(p.pid);this.memory.used=Math.max(0,this.memory.used-p.memory);this.memory.allocations.delete(p.pid);this.scheduler.queue=this.scheduler.queue.filter(x=>x!==p.pid);this.log('process','SIGKILL pid='+p.pid+' ('+p.name+')');return true;}
 launchApp(packageName,opts){if(this.state!=='running')return {ok:false,error:'SYSTEM_NOT_READY'};const name=String(packageName||'museum.app');const old=this.processByName(name);if(old){old.foreground=true;return {ok:true,pid:old.pid,existing:true};}const p=this.spawn(name,'u0_a100',10100,(opts&&opts.memoryMb)||24);if(!p)return {ok:false,error:this.lastError||'ENOMEM'};p.foreground=true;this.log('activity','ActivityManager launched '+name);return {ok:true,pid:p.pid};}
 grant(packageName,permission){this.permissions.set(packageName+':'+permission,true);this.log('permission','Granted '+permission+' to '+packageName);return true;}
 checkPermission(packageName,permission){return this.permissions.get(packageName+':'+permission)===true;}
 read(path){const f=this.files.get(path);if(!f||f.type!=='file')throw new Error('ENOENT: '+path);return f.data;}
 write(path,data,owner){if(this.state!=='running')throw new Error('EIO: kernel not running');const old=this.files.get(path);if(old&&old.owner==='root'&&owner!=='root')throw new Error('EACCES: '+path);this.files.set(path,{type:'file',mode:old?old.mode:420,owner:owner||'system',data:String(data)});this.log('vfs','write '+path);return true;}
 mkdir(path,owner){if(this.files.has(path))return false;this.files.set(path,{type:'dir',mode:493,owner:owner||'system',data:null});return true;}
 syscall(name,args){const a=args||{};switch(name){case 'getpid':return a.pid||1;case 'uname':return {sysname:'Linux',release:this.profile.linux,machine:'aarch64'};case 'open':return this.files.has(a.path)?{ok:true,path:a.path}:{ok:false,errno:'ENOENT'};case 'read':try{return {ok:true,data:this.read(a.path)}}catch(e){return {ok:false,errno:e.message}}case 'write':try{return {ok:this.write(a.path,a.data,a.owner)}}catch(e){return {ok:false,errno:e.message}}case 'fork':return this.spawn(a.name||'child',a.user,a.uid,a.memoryMb);case 'kill':return this.kill(a.pid);default:this.log('syscall','Unsupported syscall '+name);return {error:'ENOSYS',name};}}
 tick(ms){const delta=Math.max(1,Math.min(1000,Number(ms)||16));this.clock+=delta;if(this.state==='booting'){this._bootStep();return;}if(this.state!=='running')return;this.uptime+=delta;const q=this.scheduler.queue.filter(pid=>this.processes.has(pid));if(q.length){const pid=q[this.scheduler.cursor%q.length],p=this.processes.get(pid);if(p){p.cpuTicks++;p.state='running';this.scheduler.slices++;}this.scheduler.cursor=(this.scheduler.cursor+1)%Math.max(1,q.length);}}
 shutdown(){if(this.state==='off')return;this.log('kernel','Virtual kernel shutdown');this.state='off';this.bootStage='off';this.bootProgress=0;this.processes.clear();this.services.clear();this.scheduler.queue=[];this.memory.used=0;this.memory.allocations.clear();}
 stats(){return {release:this.release,name:this.profile.name,linux:this.profile.linux,state:this.state,bootStage:this.bootStage,bootProgress:this.bootProgress,uptime:this.uptime,pidCount:this.processes.size,serviceCount:Array.from(this.services.values()).filter(s=>s.state==='running').length,memoryTotal:this.memory.total,memoryUsed:this.memory.used,driverCount:Array.from(this.drivers.values()).filter(d=>d.state==='ready').length,schedulerSlices:this.scheduler.slices,filesystemEntries:this.files.size,crashes:this.crashes};}
 snapshot(){const s=this.stats();return clone({...s,processes:Array.from(this.processes.values()),services:Array.from(this.services.values()),drivers:Array.from(this.drivers.values()),events:this.events.slice(-30)});}
}
root.AndroidKernel=AndroidKernel;
})(window);
