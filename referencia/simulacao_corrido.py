import asyncio
from playwright.async_api import async_playwright
JS='''()=>{const {rate}=__t,out=[];
const corr=(a,b)=>{const m=x=>x.reduce((s,v)=>s+v,0)/x.length,A=m(a),B=m(b);let n=0,p=0,q=0;a.forEach((v,i)=>{n+=(v-A)*(b[i]-B);p+=(v-A)**2;q+=(b[i]-B)**2});return n/Math.sqrt(p*q||1)};
const poi=l=>{let k=0,p=1,L=Math.exp(-l);do{k++;p*=Math.random()}while(p>L);return k-1};
for(const cor of [false,true]){const acc={5:[],10:[],20:[],40:[]};
for(let run=0;run<300;run++){const P=[...Array(10)].map((_,i)=>'p'+i),tr={};P.forEach(p=>tr[p]=1+Math.random()*9);const S={};
for(let w=1;w<=40;w++){const R=rate(S,()=>5);let best,bs=99;for(let r=0;r<60;r++){const a=[...P].sort(()=>Math.random()-.5),t=[a.slice(0,5),a.slice(5)],m=t.map(x=>x.reduce((s,p)=>s+(R[p]??5),0)/5),d=Math.abs(m[0]-m[1]);if(d<bs){bs=d;best=t}}
const sk=best.map(x=>x.reduce((s,p)=>s+tr[p],0)/5),f=10**((sk[0]-sk[1])/9);
S[String(w).padStart(3,'0')]={games:[{cor,pa:best[0],pb:best[1],ga:poi(6*f),gb:poi(6/f),goals:[],gold:null}]};
if(acc[w]){const q=rate(S,()=>5);acc[w].push(corr(P.map(p=>tr[p]),P.map(p=>q[p])))}}}
out.push((cor?'com peso ':'sem peso ')+Object.entries(acc).map(([k,v])=>k+': '+(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2)).join('  '))}return out}'''
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();g=await b.new_page();e=[];g.on('pageerror',lambda x:e.append(str(x)))
    await g.goto((__import__('pathlib').Path(__file__).parent/'index.html').resolve().as_uri());print(*await g.evaluate(JS),sep='\n')
    await g.fill('#draft','\n'.join(f'{i+1}. Jog{chr(65+i)}' for i in range(10)));await g.click('[data-a=add]');await g.click('[data-a=mk]');await g.click('[data-a=start]');await g.click('.foot .go')
    for _ in range(3): await g.click('.half >> nth=0');await g.click('[data-j="1"]')
    await g.click('[data-a=fin]');await g.click('[data-a=close1]');await g.click('nav [data-v=equipas]')
    print(await g.evaluate("[...document.querySelectorAll('.pl small')].map(x=>x.textContent).join('|')"),e);await b.close()
asyncio.run(main())
