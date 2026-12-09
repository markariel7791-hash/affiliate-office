const t = require('node:test'), assert = require('node:assert');
const AO = require('../dashboard/lib.js');
t.test('newId format', () => assert.match(AO.newId('p', 0), /^p_0[a-z0-9]{4}$/));
t.test('newId unique-ish', () => assert.notEqual(AO.newId('p'), AO.newId('p')));
t.test('pageStats counts', () => {
  const products = [{pageId:'a',status:'new'},{pageId:'a',status:'posted'},{pageId:'a',status:'archived'},{pageId:'b',status:'new'}];
  const drafts = [{pageId:'a',status:'pending'},{pageId:'a',status:'posted'},{pageId:'a',status:'rejected'},{pageId:'b',status:'pending'}];
  assert.deepStrictEqual(AO.pageStats('a', products, drafts), {products:2, pending:1, posted:1});
});
t.test('sortProducts orders by status then newest, no mutation', () => {
  const input = [
    {id:'posted-today', status:'posted', createdAt:'2026-12-09T10:00:00Z'},
    {id:'new-yesterday', status:'new', createdAt:'2026-12-08T10:00:00Z'},
    {id:'new-today', status:'new', createdAt:'2026-12-09T09:00:00Z'},
    {id:'arch', status:'archived', createdAt:'2026-12-09T11:00:00Z'},
    {id:'drafted', status:'drafted', createdAt:'2026-12-01T00:00:00Z'}];
  const copy = JSON.stringify(input);
  assert.deepStrictEqual(AO.sortProducts(input).map(p => p.id), ['new-today','new-yesterday','drafted','posted-today','arch']);
  assert.equal(JSON.stringify(input), copy);
});
t.test('archivePlan rejects only pending drafts of that product', () => {
  const plan = AO.archivePlan('p1', [{id:'d1',productId:'p1',status:'pending'},{id:'d2',productId:'p1',status:'posted'},{id:'d3',productId:'p2',status:'pending'}]);
  assert.deepStrictEqual(plan, {product:{status:'archived'}, draftUpdates:[{id:'d1',status:'rejected'}]});
});
