import html
s=open('page.html',encoding='utf-8').read()
sol=open('solver.js',encoding='utf-8').read().split("if(typeof module!=='undefined')")[0]
lic=open('licenses/arknights-blacksea-route.txt',encoding='utf-8').read().split('\n---')[0].strip()
import json as _j
s=s.replace('__PARTS__',_j.dumps({x['n']:{'t':x['t'],'d':x['d']} for x in _j.load(open('overlay/items.json',encoding='utf-8')) if x['k']=='부품'},ensure_ascii=False,separators=(',',':')))
s=s.replace('__SOLVER__',sol).replace('__MAPS__',open('maps.json').read()).replace('__RELICS__',open('overlay/relics.json',encoding='utf-8').read().replace('</','<\\/')).replace('__MIT__',html.escape(lic).replace('\n\n','<br><br>'))
open('index.html','w',encoding='utf-8').write(s)
