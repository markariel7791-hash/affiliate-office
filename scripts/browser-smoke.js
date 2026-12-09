const { chromium } = require('playwright'); const path = require('path');
const dir = path.join(__dirname, '..', 'dashboard');
const stub = `
(() => {
  const data = {pages:{techtifeed:{id:'techtifeed',name:'TechTifeed.ph',niche:'Gadgets',accent:'#1E6FD9',reelsPerDay:1,autoPost:false,fbPageId:''},
    boodlebahay:{id:'boodlebahay',name:'Boodle Bahay.ph',niche:'Home',accent:'#D9822B',reelsPerDay:1,autoPost:false,fbPageId:''}},
    products:{}, drafts:{d1:{id:'d1',productId:'px',pageId:'techtifeed',type:'reel',caption:'Test <b>cap</b>',status:'pending'}}, playbook:{}};
  const subs = {};
  const fire = c => (subs[c]||[]).forEach(cb => cb({docs:Object.entries(data[c]).map(([id,v])=>({id,data:()=>v}))}));
  const db = { collection: c => ({ onSnapshot: (cb) => { (subs[c]=subs[c]||[]).push(cb); setTimeout(()=>fire(c),10); } }),
    doc: p => { const [c,id]=p.split('/'); return { set: async v => { data[c][id]=v; fire(c); }, update: async v => { data[c][id]=Object.assign({},data[c][id],v); fire(c); } }; } };
  let n=0; const assets = { upload: async f => ({id:'a'+(++n), url:'x'}) };
  window.__data = data;
  window.claude = { use: async k => k==='db'?db:k==='assets'?assets:null };
})();`;
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type()==='error' && errs.push(m.text()));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.pathname.startsWith('/_blob/')) return r.fulfill({body:''}); if (u.hostname==='app.test') return r.fulfill({path: path.join(dir, u.pathname==='/'?'index.html':u.pathname)}); if (u.pathname.startsWith('/_blob/')) return r.fulfill({body:''}); return r.abort(); });
  await pg.addInitScript(stub);
  await pg.goto('http://app.test/');
  await pg.waitForSelector('.stat');
  console.log('stats:', await pg.$$eval('.stat', e => e.map(x=>x.textContent.replace(/\s+/g,' ').trim())));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
  await pg.selectOption('#fPage','boodlebahay'); await pg.fill('#fUrl','https://s.shopee.ph/AbC123'); await pg.fill('#fName','Mini blender'); await pg.fill('#fPrice','299');
  await pg.setInputFiles('#fPhotos', [{name:'a.png',mimeType:'image/png',buffer:png},{name:'b.heic',mimeType:'image/heic',buffer:png}]);
  await pg.click('#addBtn'); await pg.waitForTimeout(200);
  console.log('formErr:', await pg.textContent('#formErr'));
  console.log('products:', JSON.stringify(Object.values(await pg.evaluate(()=>window.__data.products)).map(p=>({page:p.pageId,photos:p.photos,status:p.status}))));
  await pg.fill('#fUrl','https://S.shopee.ph/AbC123/'); await pg.fill('#fName','Dup'); await pg.setInputFiles('#fPhotos', [{name:'a.png',mimeType:'image/png',buffer:png}]);
  await pg.click('#addBtn'); await pg.waitForTimeout(100);
  console.log('dupErr:', await pg.textContent('#formErr'));
  await pg.click('[data-arch]'); await pg.click('[data-arch-yes]'); await pg.waitForTimeout(100);
  console.log('after archive:', await pg.textContent('.prod .st'));
  await pg.goto('http://app.test/#drafts'); await pg.waitForSelector('.draft');
  console.log('draft caption escaped:', await pg.$eval('.draft p', e => e.innerHTML));
  await pg.click('[data-dset=approved]'); await pg.waitForTimeout(100);
  console.log('d1 status:', await pg.evaluate(()=>window.__data.drafts.d1.status));
  await pg.goto('http://app.test/#pages'); await pg.waitForSelector('form[data-page]');
  await pg.fill('form[data-page=techtifeed] input[name=niche]','Phone accessories'); await pg.click('form[data-page=techtifeed] button'); await pg.waitForTimeout(100);
  console.log('niche:', await pg.evaluate(()=>window.__data.pages.techtifeed.niche));
  await pg.setViewportSize({width:360,height:800}); await pg.goto('http://app.test/'); await pg.waitForSelector('.stat');
  console.log('overflow@360:', await pg.evaluate(()=>document.documentElement.scrollWidth));
  await pg.screenshot({path:path.join(require('os').tmpdir(),'ao-shot.png'), fullPage:true});
  console.log('errors:', errs);
  await b.close();
})();
