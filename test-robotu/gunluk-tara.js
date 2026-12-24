// Profillerdeki her dersin her sınıf düzeyinde bir yıllık günlük planı üretir; kodsuz çıktı, başka çıktının bileşeni ve tekrar arar.
// Çalıştırma: node gunluk-tara.js (yaklaşık 3 dakika)
const R=require('./robot'),P=require('./profiller');(async()=>{const t=await R.chromium.launch();const gor=new Set(),is=[];
const kod=/^["“]?(?:[A-ZÇĞİÖŞÜ][A-ZÇĞİÖŞÜa-zçğıöşü]{0,5}\.? ?){0,2}(?:[A-Z]?\d+\.)+ ?[A-Z]{0,2}\d*/;let ok=0;const bad=[];
for(const o of P)if(!/okul-oncesi|pdr|meslek-lisesi|saglik/.test(o.id))is.push(o);
const bas=Date.now();
await Promise.all([1,2,3,4].map(async()=>{while(is.length){const o=is.shift();const {p,ctx,hatalar}=await R.ac(t,'2026-12-24T10:00:00');try{await R.profilDoldur(p,o);await R.git(p,'#/gunluk-toplu');await R.bekle(p,700);
const ds=await p.$$eval('#gtDers option',l=>l.map(x=>x.textContent));for(const d of ds){await p.selectOption('#gtDers',d);await R.bekle(p,500);const ss=await p.$$eval('#gtSinif option',l=>l.map(x=>x.textContent));for(const s of ss){const k=d+'|'+parseInt(s);if(gor.has(k))continue;gor.add(k);await p.selectOption('#gtSinif',s);await R.bekle(p,450);
await p.$$eval('.hafta-sec input',l=>l.forEach(x=>x.checked||x.click()));await p.click('#gtTek');await p.waitForSelector('.toplu .sayfa',{timeout:30000});
const l=(await p.$$eval('.toplu .sayfa',s=>s.map(x=>{const r=[...x.querySelectorAll('tr')].find(r=>r.cells[0]&&r.cells[0].textContent.trim().startsWith('Öğrenme çık'));return r?r.cells[1].innerText.trim():''})));const dolu=l.filter(x=>x&&!/^\.{5}/.test(x));
const a=dolu.filter(x=>!kod.test(x)),b=dolu.filter(x=>new Set(x.match(/\b[A-ZÇĞİÖŞÜ]{1,6}\.\d+\.\d+\.[A-Z]?\d+/g)||[]).size>1),c=dolu.filter(x=>(x.match(/^[abcç]\)/gm)||[]).some((h,n,z)=>z.indexOf(h)!==n));let en=1,u=1;l.forEach((x,i)=>{u=i&&x&&!/^\.{5}/.test(x)&&x.split('\n')[0]===l[i-1].split('\n')[0]?u+1:1;en=Math.max(en,u)});
if(a.length||b.length||c.length||l.length-dolu.length>5||en>6)bad.push(k+' hafta '+l.length+' kodsuz '+a.length+' başka '+b.length+' karışık '+c.length+' boş '+(l.length-dolu.length)+' üstüste '+en+' :: '+(a[0]||b[0]||c[0]||'').replace(/\n/g,' ¦ ').slice(0,190));else ok++;
await R.git(p,'#/gunluk-toplu');await R.bekle(p,250)}}}catch(e){bad.push(o.id+' HATA '+e.message.slice(0,120))}finally{if(hatalar.length)bad.push(o.id+' '+hatalar[0]);await ctx.close()}}}));console.log('temiz',ok,'toplam',gor.size,Math.round((Date.now()-bas)/1000)+'s');bad.forEach(x=>console.log(x));await t.close()})()
