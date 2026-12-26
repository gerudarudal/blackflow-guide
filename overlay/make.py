import re,html
s=open('../index.html',encoding='utf-8').read()
def r(a,b):
    global s
    assert a in s,a[:60]; s=s.replace(a,b,1)
s=re.sub(r'<link rel="stylesheet"[^>]+>\n?','',s); s=re.sub(r'<meta name="claude:search"[^>]+>','',s)
r('<meta name="viewport"','''<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data:; font-src file:"><meta name="viewport"''')
# 좁은 창에서도 읽히는 짧은 노드 이름
r("${me?'현재 위치':ac&&b.n[k]==='emp'?'도토리':t&&t!=='emp'?esc(T[t][0].split(' (')[0]):''}","${me?'':ac&&b.n[k]==='emp'?'도토리':t&&t!=='emp'?esc(T[t][0].split(' (')[0]):''}")
r('</head><body><main>','''<style>
@font-face{font-family:"Pretendard Variable";src:url(fonts/PretendardVariable.woff2);font-weight:45 920}@font-face{font-family:"Barlow Condensed";src:url(fonts/barlow-600.woff2);font-weight:600}
body{font-size:14px;height:100vh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #5a5f66}
main{padding:8px!important;overflow-y:auto;flex:1;width:100%}
button,select{min-height:32px!important;padding:0 10px}h2{font-size:14px!important}small{font-size:12px!important}
#bar{display:flex;align-items:stretch;background:var(--deep);-webkit-app-region:drag;flex:none;height:36px;border-bottom:1px solid var(--line)}
#bar strong{flex:1;display:flex;align-items:center;gap:8px;white-space:nowrap;overflow:hidden;font-size:14px;font-weight:800;letter-spacing:-.02em}#bar strong::before{content:"";flex:none;width:12px;height:100%;background:repeating-linear-gradient(135deg,var(--hi) 0 5px,#0f1011 5px 10px)}
#bar button{-webkit-app-region:no-drag;min-height:0!important;padding:0 10px;font-size:12px;white-space:nowrap;border:0;border-left:1px solid var(--line);background:none;color:var(--dim)}#bar button:hover{background:#303337;color:var(--ink)}
#bar button[aria-pressed=true]{background:none;color:var(--ink);box-shadow:inset 0 -3px var(--go)}#bar #w-hide,#bar #w-quit{width:36px;padding:0;font-size:14px;color:var(--ink)}#bar #w-quit:hover{background:#d33}
#bar button:focus-visible{outline-offset:-3px}
#find{display:none;gap:6px;align-items:center;flex-wrap:wrap;background:var(--hi);color:#0f1011;font-weight:600;font-size:12px;padding:5px 10px;flex:none}body.nogame #find{display:flex}#find span{flex:1 1 150px}#find button{background:#0f1011;color:var(--ink);border:0}#find select{margin:0;flex:1 1 100%;display:none;color:var(--ink)}#find.open select{display:block}
#seen{display:none;background:var(--up);border:1px solid var(--line);padding:8px 10px;margin-bottom:8px}#seen.has{display:block;max-height:45vh;overflow-y:auto}#seen ul{list-style:none;margin:6px 0 0;padding:0}#seen li{display:flex;gap:10px;align-items:center;padding:4px 0;font-size:14px;font-weight:600;line-height:1.3;border-top:1px solid var(--line)}#seen li b{flex:none;width:44px;text-align:center;font:600 20px/28px var(--num);background:var(--c);color:#0f1011;clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%)}#seen li b.no{background:#3a3d41;color:var(--dim)}#seen li b.g{background:none;color:var(--c);box-shadow:inset 0 0 0 2px var(--c);clip-path:none}#drop{display:none;background:#3a1416;border:1px solid #d92b2b;padding:8px 10px;margin-bottom:8px;font-size:13px}#drop.has{display:block}#drop ol{margin:6px 0 0;padding-left:20px}#drop li{padding:2px 0}#seen li span{flex:1}#seen small{display:block;font-weight:400}
header h1,#hint,#todo,#brush,body:not(.pick) #shapes{display:none!important}p:has(>#hint){display:none}
header{margin-bottom:6px!important;padding:0!important;border:0!important;gap:6px!important;flex-wrap:nowrap!important}#floors{flex-wrap:nowrap!important}#floors button{width:38px!important;font-size:18px!important}
#shapes button{min-width:74px!important}
#work{grid-template-columns:minmax(0,1fr)!important;gap:8px!important}#board{padding:2px!important}
#map{min-width:0!important;max-height:none!important}#map text:not(.big):not(.v):not(.k){font-size:17px!important}#map .w{font-size:14px!important}
#work>div>.row{margin:6px 0 0!important}aside>section{padding:10px 12px!important}
#next{font-size:20px!important}#steps{margin:6px 0!important}#steps li{padding:3px 0!important;font-size:13px!important}
.num button{width:32px!important}.num output{font-size:21px!important}.it{padding:3px 0!important}.it>div:first-child,label.ck,#tips{font-size:13px!important}label.ck{min-height:32px!important}
select,#gold{font-size:13px!important}#gold{min-height:30px;width:70px}summary{min-height:32px!important}#vals input{min-height:32px!important;font-size:13px!important}
#pop{position:fixed;z-index:9;background:var(--deep);border:1px solid var(--ink);padding:6px;display:grid;grid-template-columns:1fr 1fr;gap:2px;width:330px;max-width:calc(100vw - 8px);max-height:calc(100vh - 44px);overflow:auto;box-shadow:0 8px 30px #000c}
#pop[hidden]{display:none}#pop .nf{grid-column:1/-1;padding:4px 6px 8px;font-size:12px;line-height:1.45;border-bottom:1px solid var(--line);margin-bottom:2px}#pop .nf b{display:block;font-size:14px}#pop .nf small{display:block!important}
#evt{display:none;background:var(--up);border:1px solid var(--line);padding:8px 10px;margin-bottom:8px}#evt.has{display:block}#evt ul{list-style:none;margin:6px 0 0;padding:0}#evt li{border-top:1px solid var(--line);padding:5px 0 5px 10px;box-shadow:inset 3px 0 var(--c);font-size:13px;line-height:1.4}#evt li b{display:block}#pop button{display:flex;align-items:center;gap:9px;text-align:left;font-size:12px;line-height:1.15;padding:3px 8px;min-height:30px!important}#pop i{flex:none;width:9px;height:9px;transform:rotate(45deg)}#pop small{display:none}
body.mini header,body.mini #work>div>.row,body.mini aside>section:not(:first-child),body.mini details,body.mini #steps,body.mini #note,body.mini #set,body.mini #auto:not(.warn){display:none!important}
#auto{display:flex;align-items:center;gap:10px;background:var(--up);border:1px solid var(--line);border-left:4px solid var(--go);padding:4px 6px 4px 10px;margin-bottom:6px;font-size:13px;line-height:1.35}#auto span{flex:1}#auto.warn{border-left-color:var(--hi)}#auto.off{border-left-color:var(--line);color:var(--dim)}#auto button{flex:none;font-size:12px}body.help #evt,body.help #drop,body.help #auto,body.buff #auto,body.buff header,body.buff #seen,body.buff #set{display:none!important}#buff .ln{font-size:13px;padding:5px 0}#b-body>section,#b-body>.top{padding:9px 12px!important;margin-bottom:6px!important}.tiles{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))!important}.tiles strong{font-size:24px!important}#buff .ln .num button{min-height:28px!important}#buff .ad input{min-height:32px;font-size:13px}#buff .ln select{min-height:28px;display:inline-block}
body.mini #map{max-height:calc(100vh - 176px)!important}body.mini:has(#auto.warn) #map{max-height:calc(100vh - 240px)!important}body.mini #score{display:none}
#set{border-top:1px solid var(--line);padding:8px 0;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}#set input[type=range]{accent-color:var(--go);width:140px;vertical-align:middle}
::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:#5a5f66}::-webkit-scrollbar-track{background:var(--deep)}
#tabs{display:none!important}body.help header,body.help #seen,body.help #set{display:none!important}#help>div{padding:10px 12px!important}#help p,#help ol li,#help dt,.lg div{font-size:13px!important}#help dd{font-size:12px!important}.lg{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))!important}#help kbd{display:inline-block;min-width:38px;text-align:center;font:600 16px/24px var(--num);background:var(--ink);color:#0f1011;margin-right:10px}#w-ok{position:sticky;bottom:0;width:100%;min-height:40px!important;background:var(--go);color:#0f1011;border:0;font-weight:800;box-shadow:0 -8px 14px #1a1b1d}#w-ok:hover{background:#6fd1ff}#w-kb{list-style:none;margin:8px 0 0;padding:0}#w-kb li{padding:4px 0;font-size:13px;border-top:1px solid var(--line)}.ti{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}.ti b{font:600 19px/28px var(--num);padding:0 13px;color:#0f1011;clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%)}
@media(max-width:470px){#bar strong{font-size:0}#bar button{padding:0 8px}}@media(max-width:380px){#w-help{font-size:0!important}#w-help::before{content:"?";font-size:14px}#bar button{padding:0 7px!important}#bar strong{font-size:0}#floors button{width:32px!important}}
</style></head><body>
<div id="bar"><strong>흑류수해 길잡이</strong><button id="w-buff" aria-pressed="false">버프</button><button id="w-help" aria-pressed="false">사용법</button><button id="w-compact"></button><button id="w-dock" aria-pressed="true">게임에 붙이기</button><button id="w-tier" aria-pressed="true">화면 인식</button><button id="w-hide" aria-label="숨기기">–</button><button id="w-quit" aria-label="끝내기">✕</button></div>
<div id="find"><span id="w-msg"></span><button id="w-list">직접 고르기</button><select id="w-win" aria-label="게임 창"></select></div><main><section id="drop" aria-live="polite"><h2>버릴 부품 추천</h2><ol id="w-drop"></ol><small>가까이에 상인이 있으면 버리지 말고 파는 게 이득이에요.</small></section><section id="evt" aria-live="polite"><h2>선택지 결과</h2><ul id="w-evt"></ul></section><section id="seen" aria-live="polite"><h2>지금 화면에 보이는 것</h2><ul id="w-seen"></ul></section>''')
r('<div class="row" id="floors" role="group" aria-label="층"></div></header>','<div class="row" id="floors" role="group" aria-label="층"></div><button id="w-pick" aria-expanded="false">맵 모양</button></header>')
r('<div id="work">','<div id="auto"><span id="w-auto" aria-live="polite"></span><button id="w-fill"></button></div><div id="work">')
r('</main>','<div id="set"><label for="w-op"><small>투명도</small> <input id="w-op" type="range" min="35" max="100"></label><label for="w-size"><small>크기</small> <input id="w-size" type="range" min="70" max="150" step="5"> <small id="w-sz"></small></label><label class="ck"><input type="checkbox" id="w-ask" checked>게임 맵에 물음표 표시</label><label class="ck"><input type="checkbox" id="w-flow" checked>경로 빛 흐르기</label><small id="w-keys"></small></div></main><div id="pop" role="dialog" aria-label="노드 종류" hidden></div>')
r('<!--APP1-->','''<div><h2>시작하기</h2><ol>
<li>명일방주를 <b>창 모드</b>로 켜세요.<small>보조창이 게임 옆에 자동으로 붙어서 따라다녀요. 옆에 자리가 없으면 따로 떠 있어요.</small></li>
<li>상점이나 보상 화면을 열면 소장품과 부품 이름 옆에 <b>등급</b>이 떠요.<small>화면이 멈춘 뒤 1~3초쯤 걸려요. 짧은 설명은 보조창에 나와요.</small></li>
<li>게임에서 <b>맵</b>을 열면 층, 맵 모양, 노드, 현재 위치, 행동력이 저절로 채워지고 게임 맵 위에 <b>주황색 빛</b>이 갈 길을 따라 흘러요.<small>1~3초쯤 걸려요. 이동하고 나서 맵이 다시 멈추면 새로 계산해요.</small></li>
<li>맵의 노드 옆 <b>물음표</b>에 마우스를 올리거나 누르면 그 노드의 설명과 추천 점수가 나와요.<small>'우연한 만남'에 들어가면 선택지마다 <b>결과</b>를 옆에 적어 줘요.</small></li>
<li>가공품은 얻거나 쓰면 저절로 반영돼요.<small>안내가 뜨면 '이동 방식 선택' 창을 한 번 열어 주세요. 목록이 길면 끝까지 내려 주세요.</small></li>
<li>위쪽 <b>버프</b>를 누르면 지금까지 얻은 소장품의 효과를 모두 합쳐서 보여 줘요.<small>게임 화면 아래의 소장품 칸을 읽어서, 새로 얻거나 없어진 소장품을 자동으로 반영해요.</small></li></ol></div>
<div><h2>맵 자동 입력</h2><dl>
<dt>맵을 축소해 두세요</dt><dd>확대하면 보이는 칸이 적어서 맵 모양을 구별하지 못할 때가 있어요. 그때는 노란 안내가 떠요. 맵을 축소하거나 '맵 모양'에서 직접 고르세요.</dd>
<dt>잘못 읽은 칸은 눌러서 고치세요</dt><dd>고친 값은 게임 화면이 바뀔 때까지 그대로 남아요.</dd>
<dt>도토리와 늑대 표시도 읽어요</dt><dd>도토리가 붙은 칸은 8점(중국 서버 점수에서는 12점)을 더하고, 늑대가 있는 빈칸은 떠돌이 '주민'으로 넣어요. 8점은 Team Keo의 값이 아니라 중국 공략을 보고 제가 정한 값이에요.</dd>
<dt>소장품은 최근 6개만 화면에 나와요</dt><dd>더 오래된 소장품이 없어지면 어떤 것인지 알 수 없어서 버프 탭에 노란 안내가 떠요. 앱을 도중에 켰다면 그전에 얻은 소장품은 직접 추가해 주세요.</dd>
<dt>3~5층 오른쪽 구역과 '미태동의 요람'</dt><dd>맵 모양 자료가 없어서 화면에 보이는 칸과 길을 직접 읽어 그려요. 길이 빠졌으면 맵을 조금 움직여 주세요. 여러 화면을 합쳐서 채워요.</dd>
<dt>부품이 넘쳤을 때</dt><dd>부품을 버리는 화면을 열면 버릴 것에 빨간 표시를 붙여요. Team Keo 등급이 낮은 것부터이고, 값이 많이 오른 자연물과 바로 쓸 가공품은 남겨요.</dd></dl></div>
<div><h2>등급 보는 법</h2><div class="ti"><b style="background:#ff4b4b">GOD</b><b style="background:#ffa91f">S</b><b style="background:#ffe14d">A</b><b style="background:#4cc6ff">B</b><b style="background:#c3ccd3">C</b><b style="background:#959ca3">D~F</b></div><p>왼쪽일수록 좋아요. +는 같은 등급에서 조금 더, −는 조금 덜 좋다는 뜻이에요. SS와 SSS는 S보다 좋아요.</p><p><small>색이 찬 등급은 Team Keo 영상의 등급이에요. 테두리만 있는 등급은 영상에 없어서 희귀도와 비슷한 효과를 보고 제가 매긴 추정이에요. '결말'은 결말을 바꾸는 소장품이에요.</small></p></div>''')
r('<!--APP2-->','''<div><h2>단축키</h2><ul id="w-kb"></ul></div>
<div><h2>잘 안 될 때</h2><dl>
<dt>명일방주 창을 찾지 못해요</dt><dd>노란 줄의 '직접 고르기'를 눌러 게임 창을 고르세요.</dd>
<dt>등급이 안 떠요</dt><dd>위쪽 '화면 인식'에 파란 줄이 있는지 보세요. 이름이 마우스나 알림에 가려져도 못 읽어요. 게임이 맨 앞에 있을 때만 표시돼요.</dd>
<dt>보조창이 안 따라와요</dt><dd>손으로 끌면 떨어져요. '게임에 붙이기'를 다시 누르세요.</dd>
<dt>보조창이 사라졌어요</dt><dd>작업 표시줄의 앱 아이콘을 누르세요. 오른쪽 클릭하면 '창 위치와 크기 되돌리기'와 '끝내기'도 있어요.</dd>
<dt>화면이 작거나 커요</dt><dd>길잡이 화면 맨 아래의 '크기'로 조절하세요.</dd></dl></div><button id="w-ok">사용법 닫고 길잡이 보기</button>''')
i=s.index('<!--PAINT-->');j=s.index('<!--/PAINT-->');s=s[:i]+'맵의 칸을 누르고 목록에서 노드 종류를 고르세요.'+s[j:]
s=s.replace('칠할 노드를 고르고 맵을 누르세요','맵의 칸을 눌러 노드를 고르세요')
r('</body>','''<script>{
const $=i=>document.getElementById(i),O=window.overlay,pop=$('pop'),names={moved:'이동 완료',toggle:'숨기기',tier:'화면 인식',compact:'간단히'};
let thru=false,cell=null;
const pick=v=>{document.body.classList.toggle('pick',v);$('w-pick').setAttribute('aria-expanded',v)};
const close=()=>{pop.hidden=true;const k=cell;cell=null;if(k)document.querySelector(`#map [data-k="${k}"]`)?.focus({preventScroll:true})};
const NF={"unk":["미지의 신비","아직 드러나지 않은 비전투 노드예요. 우연한 만남, 상인, 소원성취 같은 노드일 수 있어요.","가까이 가면 정체가 드러나요."],"haz":["미지의 위협","아직 드러나지 않은 전투 노드예요. 작전이나 긴급 작전일 수 있어요.","3층부터는 도착한 곳에서 2칸 안에 긴급 작전이 없어요."],"fight":["작전","일반 전투예요. 이기면 각뿔과 소장품 같은 보상을 받아요.",""],"emg":["긴급 작전","더 강한 적이 나오는 전투예요. 그만큼 보상이 좋아요.",""],"root":["이상원","프랙토피아의 중심이에요. 제거하면 큰 보상을 줘요.","문명개화 분대라면 행동력 +2와 소장품 2개를 더 받아요."],"enc":["우연한 만남","선택지를 고르는 이벤트예요. 들어가면 선택지마다 결과를 보여 드려요.",""],"wish":["소원성취","여러 보상 가운데 원하는 것을 하나 골라요.",""],"shop":["교활한 상인","각뿔로 소장품과 모집권을 사고, 부품을 팔 수 있어요.","자연물을 팔아서 각뿔을 마련하세요."],"secret":["비경 상인","메카니스트가 부품을 사고파는 상점이에요.","2층에서는 가공품 위주로 팔아요."],"view":["부감 포인트","주변 노드의 정체를 보여 주고 행동력을 +1 줘요.",""],"roam":["떠돌이 '주민'","맵을 돌아다니는 적이에요. 같은 칸에 가면 전투가 벌어져요.","움직일 때마다 위치가 바뀌어요."],"base":["'주민' 거점","어려운 전투지만 보상이 좋아요.","보안등급 4 이상에서만 나와요."],"ahead":["앞서 출발","오퍼 일부를 먼저 보내요. 한동안 편성에서 빠지지만 돌아올 때 보상을 가져와요.",""],"gain":["득과 실","가진 것을 내고 다른 보상으로 바꿔요.",""],"safe":["안전한 곳","목표 HP 회복이나 오퍼 임시 승급처럼 정비할 것을 골라요.",""],"aid":["긴급 전력","각뿔로 오퍼를 임시로 고용해요.",""],"narrow":["외나무다리","상대를 골라 싸워요. 져도 목표 HP가 깎이지 않아요.","어려운 상대일수록 보상이 좋아요."],"wonder":["기이한 공간","가공품 1개를 쓰고 숨은 구역 흑담으로 들어가요.","들어가려면 가공품을 1개 남겨 두세요."],"fate":["운명의 암시","결말이 갈리는 이야기 노드예요. 가진 물건에 따라 달라져요.",""],"port":["비밀통로","두 개가 짝이에요. 밟는 순간 반대편 통로로 옮겨져요. 이 칸을 지나쳐서 걸을 수는 없어요.","옮겨질 때 행동력은 더 쓰지 않아요. 한 번 지나도 계속 열려 있어요."],"trail":["험로의 샛길","보스와 싸우지 않고 다음 층으로 나가는 길이에요.",""],"end":["험로의 끝","이 층의 출구예요. 남은 행동력이 희망으로 바뀌어요.","들어가면 이 층이 끝나요."],"boss":["험난한 길","이 층의 보스 전투예요. 이기면 다음 층으로 가요.","들어가면 이 층이 끝나요."]};
const open=g=>{const r=g.getBoundingClientRect();cell=g.dataset.k;
 pop.innerHTML=[...document.querySelectorAll('#brush button')].map(b=>`<button data-t="${b.dataset.b}">${b.innerHTML}</button>`).join('');{const t=window.guide.typeAt(cell),n=NF[t];if(n){const d=document.createElement('div');d.className='nf';const b=document.createElement('b');b.textContent=n[0];const s=document.createElement('span');s.textContent=n[1]+(n[2]?' '+n[2]:'');const m=document.createElement('small');m.textContent='틀렸으면 아래에서 바꾸세요.';d.append(b,s,m);pop.prepend(d)}}pop.hidden=false;
 const w=pop.offsetWidth,h=pop.offsetHeight;pop.style.left=Math.max(4,Math.min(innerWidth-w-4,r.left+r.width/2-w/2))+'px';
 pop.style.top=Math.max(36,r.bottom+h+4<innerHeight?r.bottom:r.top-h>36?r.top-h:innerHeight-h-4)+'px';pop.querySelector('button').focus({preventScroll:true})};
$('map').addEventListener('click',e=>{if(thru)return;const g=e.target.closest('.n');if(!g)return;e.stopImmediatePropagation();open(g)},true);
$('map').addEventListener('keydown',e=>{const g=e.target.closest('.n');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();open(g)}},true);
pop.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cell)return;e.stopPropagation();const k=cell;
 document.querySelector(`#brush [data-b="${b.dataset.t}"]`).click();thru=true;document.querySelector(`#map [data-k="${k}"]`)?.dispatchEvent(new MouseEvent('click',{bubbles:true}));thru=false;close()});
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target))close()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden)close()});
const tab=k=>{const v=!document.body.classList.contains(k);$(v?'t-'+k:'t-map').click();for(const n of['help','buff'])$('w-'+n).setAttribute('aria-pressed',v&&n===k)};$('w-buff').onclick=()=>tab('buff');$('w-help').onclick=()=>{tab('help');try{localStorage.setItem('helpSeen','1')}catch{}};$('w-ok').onclick=()=>$('w-help').click();try{if(!localStorage.getItem('helpSeen'))$('w-help').click()}catch{}
$('w-pick').onclick=()=>pick(!document.body.classList.contains('pick'));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b?.dataset.l)pick(true);else if(b?.dataset.s)pick(false)});
for(const k of['compact','dock','tier','hide','quit'])$('w-'+k).onclick=()=>O?.do(k);
$('w-op').oninput=e=>O?.do('opacity',e.target.value/100);
$('w-size').oninput=e=>{$('w-sz').textContent=e.target.value+'%'};$('w-size').onchange=e=>O?.do('size',e.target.value/100);
O?.onMoved(()=>$('did').click());
let gainTill=0;O?.onSense?.(x=>{if(!x)return;const l=x.event?x.event.o:[];$('evt').classList.toggle('has',l.length>0);$('evt').querySelector('h2').textContent=x.event?x.event.t+': 선택지 결과':'선택지 결과';$('w-evt').replaceChildren(...l.map(o=>{const li=document.createElement('li'),b=document.createElement('b');b.textContent=o.n;li.append(b,o.r);li.style.setProperty('--c',{'!':'#ff5a47','+':'#4ade80','-':'#ffb300','?':'#b99aff','.':'#8a9097'}[o.k]);return li}));if(l.length&&!document.body.classList.contains('help'))document.querySelector('main').scrollTop=0;
 if(fill){const t=window.guide.readSense(x);if(t){gainTill=Date.now()+15000;note(t)}}});
{let v=true;try{v=localStorage.getItem('ask')!=='0'}catch{}$('w-ask').checked=v;O?.do('ask',v);$('w-ask').onchange=e=>{const c=e.target.checked;O?.do('ask',c);try{localStorage.setItem('ask',c?'1':'0')}catch{}}}
{let v=true;try{v=localStorage.getItem('flow')!=='0'}catch{}$('w-flow').checked=v;O?.do('flow',v);$('w-flow').onchange=e=>{const c=e.target.checked;O?.do('flow',c);try{localStorage.setItem('flow',c?'1':'0')}catch{}}}
O?.onBar?.(b=>{if(fill)window.guide.readBar(b)});
O?.onFound(l=>{window.guide.sawNames(l);$('seen').classList.toggle('has',l.length>0);$('w-seen').replaceChildren(...l.map(x=>{const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span');b.textContent=x.t||'–';if(!x.t)b.className='no';if(x.g)b.className='g';else b.style.setProperty('--c',{G:'#ff4b4b',S:'#ffa91f',A:'#ffe14d',B:'#4cc6ff',C:'#c3ccd3',D:'#959ca3',E:'#959ca3',F:'#959ca3'}[x.t[0]]);s.textContent=x.n;const d=document.createElement('small');d.textContent=(x.g?'추정 등급'+(x.d?' · ':''):'')+(x.d||'');s.append(d);li.append(b,s);return li}))});
let fill=true;try{fill=localStorage.getItem('fill')!=='0'}catch{}
const note=(t,c)=>{$('w-auto').textContent=t;$('auto').className=c||'';$('w-fill').textContent=fill?'끄기':'켜기';$('w-fill').setAttribute('aria-label','맵 자동 입력 '+(fill?'끄기':'켜기'))},rest=()=>fill?note('게임에서 맵을 열면 자동으로 채워요.'):note('맵과 소장품 자동 입력을 꺼 뒀어요.','off');rest();
$('w-fill').onclick=()=>{fill=!fill;try{localStorage.setItem('fill',fill?'1':'0')}catch{}rest()};
O?.onMap?.(m=>{if(!fill||!m)return;if(!m.ok)return note((m.L===7?'미태동의 요람':m.L+'층')+' 맵인데 모양이 확실하지 않아요. 게임에서 맵을 축소하거나 위의 맵 모양에서 직접 고르세요.','warn');window.guide.readMap(m);
 if(m.pos&&Date.now()<gainTill)return;if(m.pos&&window.guide.doubt())note((m.L===7?"미태동의 요람":m.L+"층")+" 맵을 읽었어요. 가공품이 남아 있는지 확실하지 않아서 걸어가는 길만 추천해요. 게임에서 이동 방식 선택 창을 한 번 열어 주세요.",'warn');else if(m.pos)note((m.L===7?'미태동의 요람':m.L+'층')+' 맵을 읽었어요.'+(m.ap==null?' 행동력 숫자가 가려져서 움직인 만큼 계산했어요.':''));else if(m.lost)note((m.L===7?'미태동의 요람':m.L+'층')+' 맵을 읽었는데 현재 위치를 못 찾았어요. 서 있는 칸을 눌러 현재 위치로 지정하세요.','warn')});
window.onDrop=(l,n,sell)=>{$('drop').classList.toggle('has',l.length>0);$('drop').querySelector('h2').textContent=`부품 상자가 ${n}칸 넘쳤어요. 이걸 ${sell?'파세요':'버리세요'}`;$('drop').querySelector('small').hidden=!!sell;$('w-drop').replaceChildren(...l.map(t=>{const li=document.createElement('li');li.innerHTML='<b></b> <small></small>';li.firstChild.textContent=t.n;li.lastChild.textContent=t.why+(t.d?' · '+t.d:'');return li}));if(l.length)document.querySelector('main').scrollTop=0};
$('w-list').onclick=()=>O?.do('windows');
O?.onWindows(l=>{$('find').classList.add('open');$('w-win').replaceChildren(new Option('게임 창을 고르세요',''),...l.map((w,i)=>new Option(w.t.slice(0,60),i)));$('w-win').onchange=e=>{const w=l[e.target.value];if(w)O.do('pick',w)}});
let fl='';const floorNow=()=>{const f=document.querySelector('#floors [aria-pressed=true]')?.dataset.l;if(f&&f!==fl){fl=f;O?.do('floor',+f)}};new MutationObserver(floorNow).observe($('floors'),{childList:true,subtree:true,attributes:true});floorNow();
const MSG={none:'명일방주 창을 찾는 중입니다. 게임을 켜 주세요.',error:'게임 창을 찾는 기능을 불러오지 못했습니다.'};
O?.onState(s=>{document.body.classList.toggle('mini',s.compact);document.body.classList.toggle('nogame',s.game!=='found'||s.scan.endsWith('failed'));if(s.compact)close();
 $('w-msg').textContent=MSG[s.game]||(s.scan==='model-failed'?'글자 인식을 불러오지 못해 등급과 맵을 읽을 수 없습니다.':s.scan==='capture-failed'?'게임 화면을 읽지 못했습니다. 다시 시도하는 중입니다.':'');$('w-list').hidden=s.game!=='none';
 if(s.game==='found')$('find').classList.remove('open');
 $('w-compact').textContent=s.compact?'펼치기':'간단히';$('w-dock').setAttribute('aria-pressed',s.dock);$('w-tier').setAttribute('aria-pressed',s.tier);$('w-op').value=Math.round(s.opacity*100);$('w-size').value=Math.round(s.size*100);$('w-sz').textContent=Math.round(s.size*100)+'%';
 $('w-kb').innerHTML=Object.keys(names).map(k=>`<li><kbd></kbd><span></span></li>`).join('');Object.keys(names).forEach((k,i)=>{const l=$('w-kb').children[i];l.children[0].textContent=s.keys[k];l.children[1].textContent={moved:'추천대로 이동했다고 알리기',toggle:'보조창 내리기, 다시 열기',tier:'화면 인식과 게임 안 표시 켜고 끄기',compact:'간단히 보기, 펼치기'}[k]+(s.failed.includes(k)?' (다른 앱이 사용 중)':'')});
 $('w-keys').textContent=Object.keys(names).map(k=>s.keys[k]+' '+names[k]+(s.failed.includes(k)?' (다른 앱이 사용 중)':'')).join(' · ')});
}</script></body>''')
r('<h2>길 추천 받기</h2>','<h2>직접 입력하기</h2><p>자동 입력을 끄거나 맵을 못 읽을 때 쓰세요.</p>')
exec(open('skin.py',encoding='utf-8').read())
open('overlay.html','w',encoding='utf-8').write(s)
l=open('../licenses/arknights-blacksea-route.txt',encoding='utf-8').read()
open('LICENSE.txt','w',encoding='utf-8').write('글자 검출 모델: PaddleOCR PP-OCRv4 (Apache License 2.0)\n한국어 인식 모델: EasyOCR korean_g2 (Apache License 2.0)\nONNX Runtime Web (MIT), Koffi (MIT)\n글꼴: Pretendard, Barlow Condensed (SIL Open Font License 1.1)\n소장품과 부품의 이름, 효과, 아이콘 견본: 테라 아카이브. 등급: Team Keo\n\n'+'맵 구조와 중국 서버 점수: https://github.com/kamisamax9/arknights-blacksea-route\n\n'+l)
from PIL import Image,ImageDraw
S=1024;im=Image.new('RGBA',(S,S),(0,0,0,0));d=ImageDraw.Draw(im)
d.polygon([(30,30),(994,30),(994,834),(834,994),(30,994)],fill='#17181a');d.line([(30,30),(994,30),(994,834),(834,994),(30,994),(30,30)],fill='#f5f6f7',width=34)
P=[(280,740),(280,470),(550,470),(750,270)];d.line(P,fill='#23b8ff',width=70,joint='curve')
for (x,y),c,q in zip(P,['#f5f6f7','#f5f6f7','#f5f6f7','#ffd500'],[110,90,90,140]): d.polygon([(x,y-q),(x+q,y),(x,y+q),(x-q,y)],fill=c,outline='#17181a',width=20)
im.resize((256,256),Image.LANCZOS).save('icon.png')
