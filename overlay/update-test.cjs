const assert=require('node:assert/strict'),crypto=require('node:crypto'),os=require('node:os'),path=require('node:path'),fs=require('node:fs'),{Readable}=require('node:stream');
const {select,newer,writeChecked}=require(process.argv[2]||'./update.js');
const data=Buffer.from('update fixture'),hash=crypto.createHash('sha256').update(data).digest('hex');
const asset={state:'uploaded',name:'BlackflowGuide-0.21.1.zip',browser_download_url:'https://github.com/gerudarudal/blackflow-guide/releases/download/v0.21.1/BlackflowGuide-0.21.1.zip',size:data.length,digest:'sha256:'+hash};
const m={tag_name:'v0.21.1',assets:[asset]},choose=a=>select({...m,assets:[{...asset,...a}]},'0.21.0').asset;
(async()=>{
 assert(newer('0.21.10','0.21.9'));assert(!newer('0.21.0','0.21.0'));assert(!newer('0.19.7','0.21.0'));
 assert.equal(select(m,'0.21.1'),null);assert.equal(select(m,'0.22.0'),null);
 for(const bad of [{draft:true},{prerelease:true},{tag_name:'v0.21.1-beta'},{tag_name:'bad'}])assert.throws(()=>select({...m,...bad},'0.21.0'));
 assert.equal(choose({}).hash,hash);
 for(const invalid of [{name:'Source code.zip'},{state:'open'},{digest:''},{digest:'sha256:bad'},{size:0},{size:1e10},{browser_download_url:'https://example.org/file'}])assert(!choose(invalid));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bf-unit-'));
 try{
  let i=0,last=0;
  const check=buf=>writeChecked(Readable.from([buf]),path.join(dir,String(i++)),choose({}),n=>last=n);
  await check(data);assert.equal(last,100);
  await assert.rejects(check(Buffer.alloc(data.length)),/integrity/);
  await assert.rejects(check(data.subarray(1)),/integrity/);
  await assert.rejects(check(Buffer.concat([data,data])),/integrity/);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
 console.log('Version, URL, size, release status and SHA-256 tests passed')
})().catch(e=>{console.error(e);process.exitCode=1})
