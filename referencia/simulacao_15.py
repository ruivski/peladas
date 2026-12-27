import asyncio
from playwright.async_api import async_playwright
JS='''()=>{const {rate,balance,D}=__t;const W=[1,5,10,20,40],acc={};
const corr=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),B=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q||1)};
for(let run=0;run<30;run++){const P=[...Array(15)].map((_,i)=>'p'+i),tr={};P.forEach(p=>tr[p]=1+Math.random()*9);const S={};
 for(let w=1;w<=40;w++){const R=rate(S,()=>5.5);let best,bs=99;for(let r=0;r<300;r++){const a=[...P].sort(()=>Math.random()-.5),t=[0,1,2].map(i=>a.slice(i*5,i*5+5)),m=t.map(x=>x.reduce((s,p)=>s+(R[p]??5.5),0)/5),d=Math.max(...m)-Math.min(...m);if(d<bs){bs=d;best=t}}
  const T=best,sk=T.map(x=>x.reduce((s,p)=>s+tr[p],0)/5);let a=0,b=1,c=2;const games=[];
  for(let g=0;g<12;g++){const pw=1/(1+10**((sk[b]-sk[a])/4.5)),dr=Math.random()<.25,win=Math.random()<pw;games.push({pa:T[a],pb:T[b],ga:dr?0:win?2:0,gb:dr?0:win?0:2,goals:[],gold:null});if(win){[b,c]=[c,b]}else{[a,c]=[c,a]}}
  S[String(w).padStart(3,'0')]={games};
  if(W.includes(w)){const R2=rate(S,()=>5.5);(acc[w]??=[]).push([corr(P.map(p=>tr[p]),P.map(p=>R2[p]??5.5)),Math.max(...sk)-Math.min(...sk)])}}}
return Object.entries(acc).map(([w,v])=>[w,...[0,1].map(i=>(v.reduce((s,x)=>s+x[i],0)/v.length).toFixed(2))].join(' '))}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();g=await b.new_page(viewport={'width':360,'height':720});e=[];g.on('pageerror',lambda x:e.append(str(x)))
    await g.goto((__import__('pathlib').Path(__file__).parent/'index.html').resolve().as_uri())
    print('peladas corr dif_equipas',await g.evaluate(JS))
    await g.click('[data-a=demo]');await g.click('[data-a=add]')
    await g.evaluate("()=>{const n=__t.L.names;__t.D.sessions.a={date:'2026-12-01',teams:[],games:Array(6).fill({pa:n.slice(0,5),pb:n.slice(5,10),ga:2,gb:0,goals:[],gold:null})}}")
    await g.click('[data-a=lv][data-i="14"][data-d="1"]');await g.wait_for_timeout(2800);await g.screenshot(path='/tmp/l.png')
    print(await g.evaluate("[...document.querySelectorAll('.pl b')].map(x=>x.textContent).join(' ')"),await g.evaluate("document.documentElement.scrollWidth"),e)
    await g.click('[data-a=auto]');print(await g.evaluate("[...document.querySelectorAll('.pl b')].map(x=>x.textContent).join(' ')"));await b.close()
asyncio.run(main())
