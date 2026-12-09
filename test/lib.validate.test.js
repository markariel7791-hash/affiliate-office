const t = require('node:test'), assert = require('node:assert');
const AO = require('../dashboard/lib.js');
const ok = {url:'https://s.shopee.ph/AbC123', name:'Mini blender', price:299, pageId:'boodlebahay', photoCount:3};
t.test('valid product passes', () => assert.deepStrictEqual(AO.validateProduct(ok, []), {ok:true, errors:[]}));
t.test('non-shopee host rejected', () => assert.equal(AO.validateProduct({...ok, url:'https://lazada.com.ph/x'}, []).ok, false));
t.test('lookalike host rejected', () => assert.equal(AO.validateProduct({...ok, url:'https://shopee.ph.evil.com/x'}, []).ok, false));
t.test('http rejected', () => assert.equal(AO.validateProduct({...ok, url:'http://shopee.ph/x'}, []).ok, false));
t.test('garbage url rejected', () => assert.equal(AO.validateProduct({...ok, url:'not a link'}, []).ok, false));
t.test('all 4 hosts accepted', () => ['shopee.ph','s.shopee.ph','shope.ee','shp.ee'].forEach(h =>
  assert.equal(AO.validateProduct({...ok, url:`https://${h}/x`}, []).ok, true)));
t.test('duplicate after normalize rejected', () => {
  const r = AO.validateProduct({...ok, url:'https://S.Shopee.ph/AbC123/'}, ['https://s.shopee.ph/AbC123']);
  assert.equal(r.ok, false); assert.match(r.errors.join(' '), /Na-upload mo na ito/);
});
t.test('affiliate query kept by normalizeUrl', () =>
  assert.equal(AO.normalizeUrl('https://Shopee.ph/p/?af_id=9'), 'https://shopee.ph/p?af_id=9'));
t.test('name required, max 120', () => {
  assert.equal(AO.validateProduct({...ok, name:'  '}, []).ok, false);
  assert.equal(AO.validateProduct({...ok, name:'x'.repeat(121)}, []).ok, false);
});
t.test('price optional but positive', () => {
  assert.equal(AO.validateProduct({...ok, price:null}, []).ok, true);
  assert.equal(AO.validateProduct({...ok, price:-5}, []).ok, false);
});
t.test('unknown page rejected', () => assert.equal(AO.validateProduct({...ok, pageId:'converge'}, []).ok, false));
t.test('photo count 1..5', () => {
  assert.equal(AO.validateProduct({...ok, photoCount:0}, []).ok, false);
  assert.equal(AO.validateProduct({...ok, photoCount:6}, []).ok, false);
});
t.test('photo type and size', () => {
  assert.equal(AO.validatePhoto({type:'image/jpeg', size:2e6}), null);
  assert.match(AO.validatePhoto({type:'image/heic', size:2e6}), /JPG, PNG o WebP/);
  assert.match(AO.validatePhoto({type:'image/png', size:20e6}), /10 MB/);
});
