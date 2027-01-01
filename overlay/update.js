'use strict';
// Stable releases only. No caller-supplied URLs, paths or executable arguments.
const fs=require('fs'), path=require('path'),crypto=require('crypto'),https=require('https');
const {pipeline}=require('stream/promises'),{Transform}=require('stream');
const repo='gerudarudal/blackflow-guide', latest='https://api.github.com/repos/'+repo+'/releases/latest';
const tag=/^v?((?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7})\.(?:0|[1-9]\d{0,7}))$/;
function newer(a,b){
 const x=a.split('.'),y=b.split('.');
 for(let i=0;i<3;i++)if(+x[i]!==+y[i])return +x[i]>+y[i];
 return false
}
function select(r,current){
 const v=tag.exec(r.tag_name)?.[1];
 if(!v||r.draft||r.prerelease)throw Error('release');
 if(!newer(v,current))return null;
 const name='BlackflowGuide-'+v+'.zip',a=r.assets?.find(x=>x.name===name);
 const url='https://github.com/'+repo+'/releases/download/'+r.tag_name+'/'+name;
 const valid=a&&a.browser_download_url===url&&a.state==='uploaded'&&Number.isSafeInteger(a.size)&&a.size>0&&a.size<=536870912&&/^sha256:[a-f0-9]{64}$/i.test(a.digest);
 return {v,notes:String(r.body||'변경 내역은 GitHub에서 확인하세요.').slice(0,6000),asset:valid?{url,size:a.size,hash:a.digest.slice(7).toLowerCase()}:null}
}
function get(url,signal,left=4){
 return new Promise((resolve,reject)=>{
  const u=new URL(url);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!['api.github.com','github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com'].includes(u.hostname))return reject(Error('origin'));
  const req=https.get(u,{signal,headers:{'User-Agent':'BlackflowGuide-Updater',Accept:u.hostname==='api.github.com'?'application/vnd.github+json':'application/octet-stream'}},res=>{
   if([301,302,303,307,308].includes(res.statusCode)&&left&&res.headers.location){
    res.resume();try{resolve(get(new URL(res.headers.location,u).href,signal,left-1))}catch(e){reject(e)}return
   }
   if(res.statusCode!==200){res.resume();reject(Error('HTTP '+res.statusCode));return}
   resolve(res)
  });
  req.setTimeout(30000,()=>req.destroy(Error('timeout')));req.on('error',reject)
 })
}
async function fetchLatest(version){
 const response=await get(latest,AbortSignal.timeout(14000));let n=0,chunks=[];
 for await(const chunk of response){n+=chunk.length;if(n>2000000)throw Error('metadata');chunks.push(chunk)}
 return select(JSON.parse(Buffer.concat(chunks).toString('utf8')),version)
}
async function writeChecked(input,target,a,progress){
 const sha=crypto.createHash('sha256');let n=0,prev=-1;
 await pipeline(input,new Transform({transform(chunk,_,done){
  n+=chunk.length;if(n>a.size)return done(Error('integrity'));
  sha.update(chunk);const percent=Math.floor(100*n/a.size);if(percent!==prev){progress(percent);prev=percent}done(null,chunk)
 }}),fs.createWriteStream(target,{flags:'wx'}));
 if(n!==a.size||sha.digest('hex')!==a.hash)throw Error('integrity')
}
function start({app,cfg,send,save,game,log}){
 const installed=app.getVersion(),root=path.dirname(process.execPath),home=path.join(app.getPath('userData'),'updates');
 const boot=process.env.BF_UPDATE_ID;delete process.env.BF_UPDATE_ID;
 const recovered=process.env.BF_ROLLBACK==='1';delete process.env.BF_ROLLBACK;
 let found=null,phase='idle',message='',progress=0,notify=false,busy=false,view=false,model=false,controller;
 const emit=(open=false)=>send({installed,auto:cfg.autoUpdates!==false,phase,message,progress,notify,busy,open,latest:found?.v,notes:found?.notes,canInstall:!!found?.asset});
 function ready(which){
  if(which==='view')view=true;if(which==='ready')model=true;
  if(view&&model&&/^[0-9a-f]{32}$/.test(boot||'')){
   const folder=path.join(home,boot);
   try{if(fs.readFileSync(path.join(folder,'version'),'utf8')===installed)fs.writeFileSync(path.join(folder,'healthy'),String(process.pid))}catch(e){log('health',e.message)}
  }
 }
 async function check(manual){
  if(busy)return emit(manual);
  busy=true;found=null;notify=false;phase='checking';message='GitHub에서 최신 버전을 확인하고 있습니다.';emit(manual);
  try{
   found=await fetchLatest(installed);
   if(!manual&&(cfg.autoUpdates===false||found?.v===cfg.skipUpdate||(found?.v===cfg.remindVersion&&Date.now()<Number(cfg.remindAfter||0))))found=null;
   phase=found?'available':'idle';notify=!!found;
   message=found?(found.asset?'설치하면 가이드가 잠시 종료된 뒤 다시 열립니다.':'검증 가능한 ZIP이 없어 자동 설치할 수 없습니다. GitHub에서 확인해 주세요.'):(manual?'최신 버전입니다.':'')
  }catch(e){phase='error';message='업데이트를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.';log('update check',e.message)}
  finally{busy=false;emit(!!found&&!manual&&!game.h)}
 }
 async function install(){
  if(busy||!found?.asset)return;
  if(!app.isPackaged||process.platform!=='win32'||path.basename(process.execPath).toLowerCase()!=='blackflowguide.exe'){
   phase='error';message='Windows 배포본의 BlackflowGuide.exe에서만 설치할 수 있습니다.';return emit()
  }
  const release=found,id=crypto.randomBytes(16).toString('hex'),folder=path.join(home,id);
  let child,handed=false;
  busy=true;progress=0;phase='download';message='업데이트 다운로드 중';emit();
  try{
   fs.mkdirSync(folder,{recursive:true});const zip=path.join(folder,'release.zip');
   controller=new AbortController();
   const response=await get(release.asset.url,controller.signal);
   await writeChecked(response,zip,release.asset,n=>{progress=n;emit()});
   phase='verify';message='파일을 검증하고 설치를 준비하고 있습니다.';emit();
   const helper=path.join(folder,'Update.exe');
   fs.writeFileSync(helper,fs.readFileSync(path.join(__dirname,'updater.bin')),{flag:'wx'});
   fs.writeFileSync(path.join(folder,'version'),release.v);
   child=require('child_process').spawn(helper,[String(process.pid),root,release.asset.hash,release.v],{cwd:folder,windowsHide:true,detached:true,stdio:'ignore'});
   await new Promise((resolve,reject)=>{
    let n=0;const timer=setInterval(()=>{
     if(fs.existsSync(path.join(folder,'prepared'))){clearInterval(timer);resolve()}
     else if(++n>1200){clearInterval(timer);reject(Error('prepare timeout'))}
    },150);
    const fail=()=>{clearInterval(timer);reject(Error('prepare'))};child.once('error',fail);child.once('exit',fail)
   });
   if(child.exitCode!==null)throw Error('prepare');
   save();fs.writeFileSync(path.join(folder,'commit'),'1');handed=true;child.unref();app.quit()
  }catch(e){
   if(handed)return;
   phase='error';message=controller?.signal.aborted?'다운로드를 취소했습니다.':e.message==='integrity'?'ZIP 크기 또는 SHA-256 불일치로 설치를 중단했습니다.':'설치를 준비하지 못했습니다. 네트워크, 디스크 공간과 폴더 쓰기 권한을 확인하세요.';
   log('update failed',e.message);busy=false;emit();
   if(!child||child.exitCode!==null||!child.pid)fs.rm(folder,{recursive:true,force:true},()=>{})
  }
 }
 function action(k){
  if(k==='ready'){ready('view');emit()}
  if(k==='open')emit(true);
  if(k==='check')check(true);
  if(k==='install')install();
  if(k==='cancel'&&phase==='download')controller?.abort();
  if(k==='web')require('electron').shell.openExternal('https://github.com/'+repo+'/releases/latest');
  if(k==='toggle'){cfg.autoUpdates=cfg.autoUpdates===false;save();emit()}
  if(!busy&&found&&(k==='later'||k==='skip')){
   if(k==='skip')cfg.skipUpdate=found.v;else {cfg.remindAfter=Date.now()+86400000;cfg.remindVersion=found.v;}
   notify=false;save();emit()
  }
 }
 if(recovered){phase='error';message='새 버전이 정상적으로 시작되지 않아 이전 버전으로 복구했습니다.';notify=true}
 else if(boot){phase='idle';message='v'+installed+' 설치를 마쳤습니다.'}
 else if(cfg.autoUpdates!==false)setTimeout(()=>{if(cfg.autoUpdates!==false&&!busy&&phase==='idle')check(false)},4500);
 // Only remove our completed, expired sessions. Unfinished backups remain for recovery.
 try{for(const id of fs.readdirSync(home))if(/^[a-f0-9]{32}$/.test(id)&&id!==boot){
  const dir=path.join(home,id),st=fs.lstatSync(dir);
  if(st.isDirectory()&&!st.isSymbolicLink()&&Date.now()-st.mtimeMs>86400000&&fs.existsSync(path.join(dir,'finished')))fs.rm(dir,{recursive:true,force:true},()=>{})
 }}catch{}
 return {action,ready}
}
module.exports={start,newer,select,writeChecked};
