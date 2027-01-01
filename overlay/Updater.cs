// Build with .NET Framework 4.8 csc.exe /target:winexe /r:System.IO.Compression.dll /out:updater.bin Updater.cs
using System;
using System.IO;
using System.IO.Compression;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
class Updater {
 static string home,root,work,exe,id;
 static string H(string n){return Path.Combine(home,n);}
 static string W(string n){return Path.Combine(work,n);}
 static string R(string n){return Path.Combine(root,n);}
 static readonly HashSet<string> allowed=new HashSet<string>(new string[]{
 "BlackflowGuide.exe",
 "chrome_100_percent.pak",
 "chrome_200_percent.pak",
 "d3dcompiler_47.dll",
 "dxcompiler.dll",
 "electron_wer.dll",
 "ffmpeg.dll",
 "icudtl.dat",
 "LICENSE.electron.txt",
 "LICENSE.txt",
 "LICENSES.chromium.html",
 "resources.pak",
 "snapshot_blob.bin",
 "v8_context_snapshot.bin",
 "vk_swiftshader.dll",
 "vk_swiftshader_icd.json",
 "vulkan-1.dll",
 "licenses/Apache-2.0.txt",
 "licenses/arknights-blacksea-route.txt",
 "licenses/BarlowCondensed-OFL.txt",
 "licenses/koffi-MIT.txt",
 "licenses/onnxruntime-web-MIT.txt",
 "licenses/Pretendard-OFL.txt",
 "locales/en-US.pak",
 "locales/ko.pak",
 "resources/app.asar",
 "resources/app.asar.unpacked/fonts/barlow-600.woff2",
 "resources/app.asar.unpacked/fonts/PretendardVariable.woff2",
 "resources/app.asar.unpacked/models/chars.json",
 "resources/app.asar.unpacked/models/det.onnx",
 "resources/app.asar.unpacked/models/korean_rec.onnx",
 "resources/app.asar.unpacked/ort/ort-wasm-simd-threaded.mjs",
 "resources/app.asar.unpacked/ort/ort-wasm-simd-threaded.wasm",
 "resources/app.asar.unpacked/ort/ort.wasm.min.js",
 "resources/app.asar.unpacked/node_modules/@koromix/koffi-win32-x64/index.js",
 "resources/app.asar.unpacked/node_modules/@koromix/koffi-win32-x64/package.json",
 "resources/app.asar.unpacked/node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.lib",
 "resources/app.asar.unpacked/node_modules/@koromix/koffi-win32-x64/win32_x64/koffi.node"
 },StringComparer.Ordinal);
 static void Require(bool ok){if(!ok)throw new InvalidDataException("Update validation failed");}
 static string Hash(Stream s){using(var a=SHA256.Create())return BitConverter.ToString(a.ComputeHash(s)).Replace("-","").ToLowerInvariant();}
 static string Digest(string p){using(var s=File.OpenRead(p))return Hash(s);}
 static void CleanPath(string p){
  for(string cur=p;cur!=null;cur=Path.GetDirectoryName(cur)){
   if(Directory.Exists(cur)||File.Exists(cur))Require((File.GetAttributes(cur)&FileAttributes.ReparsePoint)==0);
   if(String.Equals(cur,root,StringComparison.OrdinalIgnoreCase))return;
  }
  throw new InvalidDataException();
 }
 static void Move(string src,string dst){
  Directory.CreateDirectory(Path.GetDirectoryName(dst));
  for(int n=0;;n++)try{File.Move(src,dst);return;}catch(IOException){if(n>=39)throw;Thread.Sleep(200);}
 }
 static Process Launch(bool restore){
  var start=new ProcessStartInfo(exe){WorkingDirectory=root,UseShellExecute=false};
  if(restore)start.EnvironmentVariables["BF_ROLLBACK"]="1";else start.EnvironmentVariables["BF_UPDATE_ID"]=id;
  return Process.Start(start);
 }
 static void Log(string text){try{File.AppendAllText(H("install.log"),DateTime.UtcNow.ToString("s")+" "+text+Environment.NewLine);}catch{}}
 static void Unpack(string digest,string version){
  var names=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
  long total=0;
  using(var stream=new FileStream(H("release.zip"),FileMode.Open,FileAccess.Read,FileShare.Read)){
   Require(Hash(stream)==digest);stream.Position=0;
   using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
    foreach(var item in zip.Entries){
     string n=item.FullName;
     if(n.EndsWith("/",StringComparison.Ordinal)){
      Require(item.Length==0&&System.Linq.Enumerable.Any(allowed, f=>f.StartsWith(n,StringComparison.Ordinal)));continue;
     }
     Require(allowed.Contains(n)&&names.Add(n)&&item.Length>=0&&(total+=item.Length)<=1073741824L);
     CleanPath(R(n));
     string file=W("new/"+n);Directory.CreateDirectory(Path.GetDirectoryName(file));
     using(var input=item.Open())using(var output=new FileStream(file,FileMode.CreateNew,FileAccess.Write)){
      byte[] buf=new byte[131072];int got;
      while((got=input.Read(buf,0,buf.Length))>0){Require(output.Length+got<=item.Length);output.Write(buf,0,got);}
      Require(output.Length==item.Length);
     }
    }
   }
  }
  Require(names.Count==allowed.Count);
  Require(FileVersionInfo.GetVersionInfo(W("new/BlackflowGuide.exe")).ProductVersion==version);
 }
 static bool Healthy(int pid){
  try{return File.Exists(H("healthy"))&&File.ReadAllText(H("healthy"))==pid.ToString();}
  catch(IOException){return false;}
 }
 static int Main(string[] args){
  bool owned=false,cleanup=true,stopped=false,success=false;
  var replaced=new List<string>();var installed=new List<string>();
  Process fresh=null;
  try{
   home=Path.GetDirectoryName(Process.GetCurrentProcess().MainModule.FileName);id=Path.GetFileName(home);
   Require(args.Length==4&&Regex.IsMatch(id,"^[a-f0-9]{32}$")&&Regex.IsMatch(args[2],"^[a-f0-9]{64}$")&&Regex.IsMatch(args[3],@"^\d+\.\d+\.\d+$"));
   var parent=Process.GetProcessById(Int32.Parse(args[0]));
   root=Path.GetFullPath(args[1]);exe=R("BlackflowGuide.exe");
   Require(String.Equals(parent.MainModule.FileName,exe,StringComparison.OrdinalIgnoreCase));
   Require(File.ReadAllText(H("version"))==args[3]&&File.Exists(R("resources/app.asar")));
   work=R(".bf-update-"+id);CleanPath(exe);Require(!Directory.Exists(work));
   Directory.CreateDirectory(work);owned=true;
   Unpack(args[2],args[3]);
   var changes=new List<string>();
   foreach(string n in allowed)if(!File.Exists(R(n))||Digest(R(n))!=Digest(W("new/"+n)))changes.Add(n);
   File.WriteAllText(H("prepared"),"ok");
   if(!parent.WaitForExit(60000)||!File.Exists(H("commit")))return 3;
   stopped=true;
   foreach(string n in changes){
    CleanPath(R(n));
    if(File.Exists(R(n))){Move(R(n),W("old/"+n));replaced.Add(n);}
    Move(W("new/"+n),R(n));installed.Add(n);
   }
   fresh=Launch(false);
   var clock=Stopwatch.StartNew();
   while(clock.ElapsedMilliseconds<60000&&!fresh.HasExited){
    if(Healthy(fresh.Id)){
     if(!fresh.WaitForExit(3000)){success=true;Log("healthy "+args[3]);return 0;}break;
    }
    Thread.Sleep(250);
   }
   throw new IOException("Startup check failed");
  }catch(Exception e){
   Log(e.ToString());
   if(stopped&&!success){
    cleanup=false;
    try{
     if(fresh!=null&&!fresh.HasExited){fresh.Kill();Require(fresh.WaitForExit(10000));}
     for(int i=installed.Count-1;i>=0;i--)Move(R(installed[i]),W("new/"+installed[i]));
     for(int i=replaced.Count-1;i>=0;i--)Move(W("old/"+replaced[i]),R(replaced[i]));
     cleanup=true;Launch(true);Log("rolled back");
    }catch(Exception ex){Log("Recovery needed "+work+" "+ex);}
   }
   return 1;
  }finally{
   if(owned&&cleanup){
    try{Directory.Delete(work,true);}catch(Exception e){Log(e.Message);}
    try{File.Delete(H("release.zip"));File.WriteAllText(H("finished"),"ok");}catch{}
   }
  }
 }
}
