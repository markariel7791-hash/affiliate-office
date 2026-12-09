# Affiliate Office — Phase 1: Office Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A private "Affiliate Office" dashboard artifact where the owner manages the 2 FB pages, uploads Shopee affiliate products (link + photos), and sees (still empty) Drafts / Posted / Playbook areas that later agents will fill.

**Architecture:** A claude.ai artifact published from files (`dashboard/index.html`, `dashboard/style.css`, `dashboard/lib.js`, `dashboard/app.js`). All data lives in the artifact's `db`; photos live in the artifact's `assets`. `lib.js` holds pure logic (validation, ids, view-model helpers), works both in the browser (`window.AO`) and in Node (`module.exports`) so it is unit-tested with `node --test`. Later phases' cloud agents read/write the same db via the `db_*` tools and upload videos via `upload_asset`.

**Tech Stack:** Plain HTML/CSS/JS (no framework), artifact capabilities `db`, `assets`, `user`; Node 22 built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-09-affiliate-office-design.md` (§6.1 Dashboard, §7 Phase 1)

## Global Constraints

- Completely separate from "Agent Office" (Converge): new artifact, own db, no shared code or connectors.
- No Zapier, no Shopee scraping; products come only from the owner's uploads.
- UI copy in Taglish, friendly tone.
- Pages (ids are fixed, later phases depend on them): `techtifeed` = "TechTifeed.ph", niche "Gadgets, phone at tech accessories"; `boodlebahay` = "Boodle Bahay.ph", niche "Home at kitchen finds".
- Page defaults: `reelsPerDay: 1`, `autoPost: false`, `fbPageId: ""`.
- Accepted link hosts: `shopee.ph`, `s.shopee.ph`, `shope.ee`, `shp.ee` (https only). Affiliate query params must be kept as-is, never stripped.
- Photos: 1–5 per product (3–5 recommended), JPEG/PNG/WebP only, ≤ 10 MB each.
- Artifact rules from `guide` pages topic apply (CSP, no alert/confirm, textContent for db values, `claude:search` meta, light/dark).
- Never seed db from page code; seed with `db_write` after publish.

## Data model (db)

| Path | Fields |
|---|---|
| `pages/{pageId}` | `id, name, niche, accent` (hex), `reelsPerDay` (int ≥1), `autoPost` (bool), `fbPageId` (string) |
| `products/{productId}` | `id, pageId, url, name, price` (number\|null), `photos` (asset id[]), `status` ("new"\|"drafted"\|"posted"\|"archived"), `score` (null), `angle` (null), `notes, createdAt` (ISO string) |
| `drafts/{draftId}` | `id, productId, pageId, type` ("reel"\|"photo"), `mediaAssetId, caption, firstComment, status` ("pending"\|"approved"\|"rejected"\|"posted"), `createdAt, fbPostUrl` — written by Phase 2; Phase 1 only reads/renders and lets owner set status |
| `playbook/{pageId}` | `updatedAt, sections: [{title, points: string[]}]` — written by Phase 4; Phase 1 only renders |

## Review Focus

1. Same Shopee link uploaded twice (even with trailing slash / different host case) → rejected with "Na-upload mo na ito" message, not a duplicate row.
2. Non-Shopee or `http://` link pasted → clear Taglish error, nothing saved.
3. iPhone HEIC photo or 20 MB photo chosen → that file rejected with a reason, others still upload.
4. db slow/unavailable (`use("db")` null or no answer in 10 s) → page shows "Hindi ma-load ang data" with no writes; never seeds or overwrites.
5. Archiving a product that has pending drafts → product goes to "archived", its pending drafts become "rejected"; nothing is hard-deleted.

---

### Task 1: Repo + product validation logic

**Files:**
- Create: `package.json` (`{"name":"affiliate-office","private":true,"scripts":{"test":"node --test"}}`), `.gitignore` (`node_modules/`, `out/`)
- Create: `dashboard/lib.js`
- Test: `test/lib.validate.test.js`

**Interfaces:**
- Produces (on `window.AO` in browser, `module.exports` in Node):
  - `PAGE_IDS: string[]` = `["techtifeed","boodlebahay"]`
  - `normalizeUrl(url: string) -> string` — lowercase host, drop trailing `/` from path, keep query; used only for duplicate comparison.
  - `validateProduct(input: {url, name, price, pageId, photoCount}, existingUrls: string[]) -> {ok: boolean, errors: string[]}`
  - `validatePhoto(file: {type: string, size: number}) -> string|null` (null = ok, else Taglish reason)

- [ ] **Step 1: `git init`, add package.json/.gitignore, commit "chore: init repo"**
- [ ] **Step 2: Write failing tests**

```js
const t = require('node:test'), assert = require('node:assert');
const AO = require('../dashboard/lib.js');
const ok = {url:'https://s.shopee.ph/AbC123', name:'Mini blender', price:299, pageId:'boodlebahay', photoCount:3};
t.test('valid product passes', () => assert.deepStrictEqual(AO.validateProduct(ok, []), {ok:true, errors:[]}));
t.test('non-shopee host rejected', () => assert.equal(AO.validateProduct({...ok, url:'https://lazada.com.ph/x'}, []).ok, false));
t.test('http rejected', () => assert.equal(AO.validateProduct({...ok, url:'http://shopee.ph/x'}, []).ok, false));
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
```

- [ ] **Step 3: Run `npm test` → FAIL (module not found)**
- [ ] **Step 4: Implement `dashboard/lib.js`** — IIFE that assigns to `module.exports` when defined, else `window.AO`. Use `new URL()` in try/catch for parsing.
- [ ] **Step 5: Run `npm test` → all PASS**
- [ ] **Step 6: Commit "feat: product and photo validation"**

### Task 2: View-model helpers

**Files:**
- Modify: `dashboard/lib.js`
- Test: `test/lib.view.test.js`

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  - `newId(prefix: string, now: number = Date.now()) -> string` → `prefix + "_" + now.toString(36) + 4 random base36 chars`
  - `pageStats(pageId, products[], drafts[]) -> {products: number, pending: number, posted: number}` (products excludes "archived"; pending = drafts with status "pending"; posted = drafts with status "posted")
  - `sortProducts(products[]) -> products[]` — status order new, drafted, posted, archived; then `createdAt` newest first; returns a new array.
  - `archivePlan(productId, drafts[]) -> {product: {status:"archived"}, draftUpdates: [{id, status:"rejected"}]}` — only drafts of that product with status "pending".

- [ ] **Step 1: Write failing tests** — `newId('p', 0)` matches `/^p_0[a-z0-9]{4}$/`; `pageStats` with 3 products (1 archived) and drafts [pending, posted, rejected] → `{products:2, pending:1, posted:1}`; `sortProducts` puts a "new" from yesterday before a "posted" from today, and does not mutate input; `archivePlan('p1', [{id:'d1',productId:'p1',status:'pending'},{id:'d2',productId:'p1',status:'posted'},{id:'d3',productId:'p2',status:'pending'}])` → `draftUpdates` equals `[{id:'d1',status:'rejected'}]`.
- [ ] **Step 2: Run `npm test` → new tests FAIL**
- [ ] **Step 3: Implement the four functions in `dashboard/lib.js`**
- [ ] **Step 4: Run `npm test` → all PASS**
- [ ] **Step 5: Commit "feat: dashboard view-model helpers"**

### Task 3: Dashboard page

**Files:**
- Create: `dashboard/index.html`, `dashboard/style.css`, `dashboard/app.js`

**Interfaces:**
- Consumes: all `window.AO` functions; db paths from the Data model table; `claude.use("db")`, `claude.use("assets")`.
- Produces: the page that Phase 2+ agents' data shows up in. Element ids later phases may rely on: none (agents talk to db only).

Design: follow `guide` pages topic (read it first). Subject has no look of its own → use the guide's first fallback card. Each page card uses its `accent` from db. Title "Affiliate Office". Views routed on hash: `#products` (default), `#drafts`, `#posted`, `#playbook`, `#pages`.

- [ ] **Step 1: Build views**
  - Header: title + one stat row per page from `pageStats`.
  - `#products`: add form (page select, Shopee link, name, price optional, photos file input `accept="image/jpeg,image/png,image/webp" multiple`, notes) → on submit: `validateProduct` with existing urls, upload each photo via `assets.upload` after `validatePhoto` (skip rejected files, list reasons), then `db.doc("products/"+newId("p")).set({... status:"new", score:null, angle:null, createdAt:new Date().toISOString()})`. List uses `sortProducts`, shows first photo (`"/_blob/"+id`), page, status, and an "I-archive" button that applies `archivePlan` (in-page confirm row, not `confirm()`).
  - `#drafts`: drafts with status "pending" grouped by page; shows video (`<video controls src="/_blob/...">`) or image, caption, first comment; buttons Approve / Reject set `status`. Empty state: "Wala pang drafts — gagawin ito ng Content Agent sa Phase 2."
  - `#posted`: drafts with status "posted" with `fbPostUrl` link (only if starts with `https://`).
  - `#playbook`: per page sections; empty state "Wala pang research — Phase 4."
  - `#pages`: per page editable niche, accent, reelsPerDay (number ≥1), autoPost toggle (disabled with note "Bubuksan sa Phase 5"), fbPageId (read-only, "Ise-set sa Phase 3"). Save writes `pages/{id}` with `update`.
- [ ] **Step 2: db wiring** — one `onSnapshot` per collection (pages, products, drafts, playbook) set up once; 10 s load timer → "Hindi ma-load ang data. Subukan ulit mamaya." if no snapshot; if `use("db")` is null show the same message and disable forms. All db strings rendered with `textContent` or escaped.
- [ ] **Step 3: Verify locally** — `npm test` PASS; `node -e "require('./dashboard/lib.js')"` no error; open-check HTML has `<title>Affiliate Office</title>` and `claude:search` meta.
- [ ] **Step 4: Publish** — `publish_files` with the 4 dashboard files (`as` = `index.html`, `style.css`, `lib.js`, `app.js`), title "Affiliate Office", icon "store". Then `declare_capabilities` with `{db:{}, assets:{}, user:{}}`. Record slug in `dashboard/ARTIFACT.md`.
- [ ] **Step 5: Commit "feat: Affiliate Office dashboard"**

### Task 4: Seed pages and smoke test

**Files:**
- Modify: `dashboard/ARTIFACT.md` (add db paths and seed values)

- [ ] **Step 1: Seed** — `db_write` `pages/techtifeed` and `pages/boodlebahay` with the Global Constraints values; accents: techtifeed `#1E6FD9`, boodlebahay `#D9822B` (my call, editable in `#pages`).
- [ ] **Step 2: Verify** — `db_list` on `pages` returns exactly the 2 docs with those fields.
- [ ] **Step 3: Owner smoke test** — ask the owner to open the artifact, upload one real product with 3 photos, then confirm with `db_list products` that the row exists with 3 photo ids and status "new".
- [ ] **Step 4: Commit "chore: seed pages"**; push to GitHub `affiliate-office` once connected.
