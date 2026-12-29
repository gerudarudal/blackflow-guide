function solve(q){
  // q: {cells:[{x,y,v,g,block,stop,kind}], adj:[[i]], start, ap, items:[{id,n,cov,free,bonus,only,not,cost}], ms}
  const C=q.cells,N=C.length,I=q.items,t0=Date.now();
  const track=[];C.forEach((c,i)=>{if(!c.done&&!c.block&&i!==q.start&&(c.v>0||c.g))track.push(i)});
  track.sort((a,b)=>C[b].v-C[a].v);
  const bit=Array(N).fill(-1);track.forEach((c,k)=>bit[c]=k);
  const can=(it,a,b)=>{
    if(a===b||C[b].block)return false;
    const dx=Math.abs(C[a].x-C[b].x),dy=Math.abs(C[a].y-C[b].y),k=C[b].kind;
    if(it.only&&!it.only.includes(k)||it.not&&it.not.includes(k))return false;
    switch(it.cov){case'adj8':return Math.max(dx,dy)===1;case'adj12':return dx+dy<=2;
      case'line2':return dx*dy===0&&dx+dy<=2;case'line3':return dx*dy===0&&dx+dy<=3;
      case'cross':return dx*dy===0;default:return true}};
  const byVal=(a,b)=>C[b].v-C[a].v;
  const land=I.map(it=>C.map((_,a)=>C.map((_,b)=>b).filter(b=>can(it,a,b)).sort(byVal)));
  const walk=C.map((_,a)=>q.adj[a].filter(b=>!C[b].block).sort(byVal));
  const at=C.map(c=>c.stop);// warp: 비밀통로 짝. 한쪽을 밟는 순간 다른 쪽에 서게 된다(강제). 그래서 통로를 지나쳐 걸을 수 없다
  const warp=q.warp||{},land_=b=>warp[b]===undefined?b:warp[b];const dist=C.map(()=>99);{C.forEach((c,i)=>{if(at[i]&&!c.block)dist[i]=0});for(let ch=true;ch;){ch=false;for(let a=0;a<N;a++)for(const b of warp[a]===undefined?q.adj[a]:[...q.adj[a],a]){if(C[b].block)continue;const d=dist[land_(b)]+1;if(d<dist[a]){dist[a]=d;ch=true}}}}
  let best={s:q.exit?-1e9:0,path:[]},cut=false,n=0;const memo=new Map(),path=[],left=I.map(i=>i.n);
  const seen=track.map(()=>false),grp=[],res_=[];track.forEach((c,k)=>{if(C[c].grp)grp.push(k);if(C[c].resid)res_.push(k)}); // grp: 경로 전체에서 한 번만 점수를 받는 칸(상점)
  const bound=ap=>{let k=ap;for(let i=0;i<I.length;i++)k+=left[i]*((I[i].free?1:0)+(I[i].bonus||0));
    for(let i=0;i<track.length;i++)if(!seen[i])k+=C[track[i]].g||0;
    let s=0;for(let i=0;i<track.length&&k>0;i++)if(!seen[i]&&C[track[i]].v>0){s+=C[track[i]].v;k--}return s};
  const extra=()=>{let s=0;for(let i=0;i<I.length;i++)if(I[i].cost<0)s-=left[i]*I[i].cost;return s}; // 이 층이 끝나면 사라지는 가공품은 쓰는 쪽에 점수를 준다
  const go=(p,ap,s)=>{
    if(cut)return;if((++n&1023)===0&&Date.now()-t0>q.ms){cut=true;return}
    if((!q.exit||path.length&&at[p])&&s>best.s+1e-9)best={s,path:path.slice()};
    if(ap<=0||path.length&&C[p].stop)return;
    if(s+bound(ap)+extra()<=best.s+1e-9)return;
    if(q.exit&&dist[p]>ap&&!left.some(x=>x)){let g=0;for(let i=0;i<track.length;i++)if(!seen[i])g+=C[track[i]].g||0;if(dist[p]>ap+g)return}
    let key=p+'|'+left.join('')+'|';for(let i=0;i<seen.length;i+=16){let w=0;for(let j=0;j<16&&i+j<seen.length;j++)if(seen[i+j])w|=1<<j;key+=String.fromCharCode(w+1)}
    const m=memo.get(key);if(m!==undefined&&m>=ap)return;memo.set(key,ap);
    const step=(b,it)=>{const k=bit[b],fresh=k>=0&&!seen[k];if(C[b].grp&&!fresh||C[b].noBack&&b===q.start)return;
      const e=land_(b),k2=e===b?-1:bit[e],was2=k2>=0&&seen[k2],a=ap-(it>=0&&I[it].free?0:1)+(it>=0&&I[it].bonus||0)+(fresh?C[b].g||0:0);
      const gain=(fresh?C[b].v:0),cost=(it>=0?I[it].cost:0)+(C[b].pen||0),off=fresh&&C[b].grp?grp.filter(j=>!seen[j]&&C[track[j]].grp===C[b].grp):fresh&&C[b].clear?res_.filter(j=>!seen[j]):null; // 거점을 깨면 떠돌이 주민이 모두 사라진다
      if(fresh)seen[k]=true;if(k2>=0)seen[k2]=true;if(off)for(const j of off)seen[j]=true;if(it>=0)left[it]--;path.push({to:b,it:it>=0?I[it].id:null,ap:a,gain,...(e===b?{}:{land:e})});
      go(e,a,s+gain-cost);
      path.pop();if(it>=0)left[it]++;if(off)for(const j of off)seen[j]=false;if(fresh)seen[k]=false;if(k2>=0)seen[k2]=was2};
    if(warp[p]!==undefined&&!C[p].block)step(p,-1); // 통로 위에서 제자리로 다시 들어가면 1을 쓰고 건너간다
    for(const b of walk[p])step(b,-1);
    for(let i=0;i<I.length;i++)if(left[i]>0)for(const b of land[i][p])if(I[i].free||!q.adj[p].includes(b))step(b,i)};
  go(q.start,q.ap,0);
  if(q.exit&&best.s===-1e9){const r=solve({...q,exit:false,cells:C.map(c=>({...c,stop:false,block:c.block||c.stop}))});r.noexit=true;r.cut=r.cut||cut;return r}
  return{score:best.s,path:best.path,cut,n,ms:Date.now()-t0,gain:best.path.reduce((t,s)=>t+s.gain,0)};
}
// 다시 들르지 않을 상점(off)은 막고 푼다. 그래서 출구에 못 가면 지나가는 것만 허용해 다시 푼다
function plan(q){
  const strict={...q,cells:q.cells.map((c,i)=>c.off?{...c,v:0,block:true}:c)},r=solve(strict);
  if(!q.cells.some(c=>c.off||c.grp||c.noBack)||r.path.length&&!r.noexit)return r;
  const l=solve({...q,ms:Math.min(q.ms,1500),cells:q.cells.map(c=>c.noBack?{...c,noBack:false}:c.off?{...c,v:0}:c.grp?{...c,grp:'',v:c.v*.5}:c)});
  if(l.path.length&&(!l.noexit||!r.path.length)){l.through=l.path.some(s=>q.cells[s.to].off);return l}return r;
}
if(typeof module!=='undefined'){module.exports=solve;module.exports.plan=plan}
