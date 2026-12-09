{
  const AO = window.AO;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const blob = (id) => "/_blob/" + encodeURIComponent(String(id));
  const safeHex = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || "") ? c : "#5b6170");
  const STATUS = { "new": "Bago", drafted: "May draft", posted: "Na-post", archived: "Naka-archive" };

  const state = { pages: [], products: [], drafts: [], playbook: [], loaded: false };
  let db = null, assets = null, confirmId = null;

  const VIEWS = ["products", "drafts", "posted", "playbook", "pages"];
  function route() {
    const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "products";
    VIEWS.forEach((n) => { $("v-" + n).hidden = n !== v; });
    document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  }
  window.addEventListener("hashchange", route);
  route();

  function notice(msg) { $("notice").hidden = !msg; $("notice").textContent = msg || ""; }
  const pageOf = (id) => state.pages.find((p) => p.id === id);
  const pageName = (id) => (pageOf(id) || {}).name || id;
  const chip = (id) => `<span class="chip" style="background:${safeHex((pageOf(id) || {}).accent)}">${esc(pageName(id))}</span>`;

  function renderStats() {
    $("stats").innerHTML = state.pages.map((p) => {
      const s = AO.pageStats(p.id, state.products, state.drafts);
      return `<div class="stat" style="background:${safeHex(p.accent)}"><b>${esc(p.name)}</b>
        <span>${s.products} products · ${s.pending} drafts · ${s.posted} posted</span></div>`;
    }).join("");
    const sel = $("fPage"), keep = sel.value;
    sel.innerHTML = state.pages.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
    if (keep) sel.value = keep;
  }

  function renderProducts() {
    const list = AO.sortProducts(state.products);
    $("prodCount").textContent = list.length ? list.length + " lahat" : "";
    $("prodList").innerHTML = list.length ? list.map((p) => {
      const img = p.photos && p.photos[0] ? `<img src="${blob(p.photos[0])}" alt="">` : `<div class="noimg"></div>`;
      const link = /^https:\/\//.test(p.url || "") ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.url)}</a>` : "";
      const act = p.status === "archived" ? "" : confirmId === p.id
        ? `<div class="row"><span>I-archive ito? Ire-reject din ang pending drafts nito.</span>
           <button data-arch-yes="${esc(p.id)}">Oo, i-archive</button><button data-arch-no>Huwag</button></div>`
        : `<div class="row"><button data-arch="${esc(p.id)}">I-archive</button></div>`;
      return `<li class="prod">${img}<div><b>${esc(p.name)}</b>
        <div class="meta">${chip(p.pageId)}<span class="st">${esc(STATUS[p.status] || p.status)}</span>
        ${p.price ? `<span>₱${esc(p.price)}</span>` : ""}<span>${(p.photos || []).length} photos</span></div>${link}${act}</div></li>`;
    }).join("") : `<li class="empty">Wala pang product. Mag-upload ng una mo sa form.</li>`;
  }

  function draftCard(d, withActions) {
    const media = d.mediaAssetId
      ? (d.type === "reel" ? `<video controls preload="metadata" src="${blob(d.mediaAssetId)}"></video>` : `<img src="${blob(d.mediaAssetId)}" alt="">`)
      : "";
    const prod = state.products.find((p) => p.id === d.productId);
    const fb = /^https:\/\//.test(d.fbPostUrl || "") ? `<a href="${esc(d.fbPostUrl)}" target="_blank" rel="noopener">Tingnan sa Facebook</a>` : "";
    return `<div class="card draft">${media}<b>${esc(prod ? prod.name : d.productId)}</b>
      <p>${esc(d.caption)}</p>${d.firstComment ? `<p class="muted">Unang comment: ${esc(d.firstComment)}</p>` : ""}${fb}
      ${withActions ? `<div class="row"><button class="primary" data-dset="approved" data-did="${esc(d.id)}">Approve</button>
      <button data-dset="rejected" data-did="${esc(d.id)}">Reject</button></div>` : ""}</div>`;
  }

  function byPage(items, render, emptyMsg) {
    if (!items.length) return `<p class="empty">${emptyMsg}</p>`;
    return state.pages.map((p) => {
      const mine = items.filter((d) => d.pageId === p.id);
      return mine.length ? `<div class="group"><h3>${esc(p.name)}</h3><div class="dgrid">${mine.map(render).join("")}</div></div>` : "";
    }).join("");
  }

  function renderDrafts() {
    $("draftList").innerHTML = byPage(state.drafts.filter((d) => d.status === "pending"), (d) => draftCard(d, true),
      "Wala pang drafts. Gagawin ito ng Content Agent sa Phase 2.");
    $("postedList").innerHTML = byPage(state.drafts.filter((d) => d.status === "posted"), (d) => draftCard(d, false),
      "Wala pang na-post.");
  }

  function renderPlaybook() {
    const books = state.playbook.filter((b) => b.sections && b.sections.length);
    $("playList").innerHTML = books.length ? books.map((b) => `<div class="card group"><h3>${esc(pageName(b.pageId || b.id))}</h3>
      <p class="muted">Huling update: ${esc(b.updatedAt || "")}</p>
      ${b.sections.map((s) => `<h4>${esc(s.title)}</h4><ul class="points">${(s.points || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}</div>`).join("")
      : `<p class="empty">Wala pang research. Gagawin ito ng Researcher sa Phase 4.</p>`;
  }

  function renderPages() {
    if (document.activeElement && $("pageForms").contains(document.activeElement)) return;
    $("pageForms").innerHTML = state.pages.length ? state.pages.map((p) => `<form class="card form" data-page="${esc(p.id)}">
      <h3>${esc(p.name)}</h3>
      <label>Niche<input name="niche" value="${esc(p.niche)}" maxlength="120"></label>
      <label>Kulay<input name="accent" type="color" value="${safeHex(p.accent)}"></label>
      <label>Reels kada araw<input name="reelsPerDay" type="number" min="1" max="10" value="${esc(p.reelsPerDay || 1)}"></label>
      <label class="check"><input type="checkbox" disabled ${p.autoPost ? "checked" : ""}> Auto-post (bubuksan sa Phase 5)</label>
      <label>Facebook Page ID<input value="${esc(p.fbPageId || "")}" readonly placeholder="Ise-set sa Phase 3"></label>
      <div class="row"><button class="primary" type="submit">I-save</button><span class="saved"></span></div></form>`).join("")
      : `<p class="empty">Wala pang pages sa database.</p>`;
  }

  function renderAll() { renderStats(); renderProducts(); renderDrafts(); renderPlaybook(); renderPages(); }

  $("addForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errs = [];
    const files = Array.from($("fPhotos").files || []);
    const good = files.filter((f) => { const r = AO.validatePhoto(f); if (r) errs.push(f.name + ": " + r); return !r; });
    const input = { url: $("fUrl").value.trim(), name: $("fName").value.trim(), price: $("fPrice").value === "" ? null : Number($("fPrice").value),
      pageId: $("fPage").value, photoCount: good.length };
    const v = AO.validateProduct(input, state.products.map((p) => p.url));
    const show = (list) => { $("formErr").innerHTML = list.map((x) => `<li>${esc(x)}</li>`).join(""); };
    if (!db || !assets) return show(["Hindi pa handa ang storage. Buksan ang Affiliate Office sa claude.ai."]);
    if (!v.ok) return show(errs.concat(v.errors));
    $("addBtn").disabled = true; show(errs);
    try {
      const photos = [];
      for (const f of good) photos.push((await assets.upload(f)).id);
      const id = AO.newId("p");
      await db.doc("products/" + id).set({ id, pageId: input.pageId, url: input.url, name: input.name, price: input.price,
        photos, status: "new", score: null, angle: null, notes: $("fNotes").value.trim(), createdAt: new Date().toISOString() });
      $("addForm").reset(); $("fPage").value = input.pageId;
      show(errs.length ? errs.concat(["Na-save ang product, pero hindi naisama ang mga photo sa itaas."]) : []);
    } catch (err) {
      show(["Hindi na-save. Subukan ulit. (" + (err && err.message ? err.message : "error") + ")"]);
    }
    $("addBtn").disabled = false;
  });

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.arch) { confirmId = t.dataset.arch; renderProducts(); return; }
    if (t.hasAttribute("data-arch-no")) { confirmId = null; renderProducts(); return; }
    if (t.dataset.archYes && db) {
      const plan = AO.archivePlan(t.dataset.archYes, state.drafts);
      t.disabled = true;
      try {
        await db.doc("products/" + t.dataset.archYes).update(plan.product);
        for (const u of plan.draftUpdates) await db.doc("drafts/" + u.id).update({ status: u.status });
      } catch (err) { notice("Hindi na-archive. Subukan ulit."); }
      confirmId = null; renderProducts();
      return;
    }
    if (t.dataset.dset && db) {
      t.disabled = true;
      try { await db.doc("drafts/" + t.dataset.did).update({ status: t.dataset.dset }); }
      catch (err) { notice("Hindi na-update ang draft. Subukan ulit."); t.disabled = false; }
    }
  });

  $("pageForms").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, id = f.dataset.page, msg = f.querySelector(".saved");
    const n = Math.max(1, Math.min(10, parseInt(f.reelsPerDay.value, 10) || 1));
    if (!db) return;
    try {
      await db.doc("pages/" + id).update({ niche: f.niche.value.trim(), accent: safeHex(f.accent.value), reelsPerDay: n });
      msg.textContent = "Na-save.";
      f.querySelector("button").blur();
    } catch (err) { msg.textContent = "Hindi na-save."; }
  });

  renderAll();
  const timer = setTimeout(() => { if (!state.loaded) notice("Hindi ma-load ang data. Subukan ulit mamaya."); }, 10000);

  (async () => {
    try { db = await claude.use("db"); } catch (e) { db = null; }
    try { assets = await claude.use("assets"); } catch (e) { assets = null; }
    if (!db) { clearTimeout(timer); notice("Hindi ma-load ang data. Buksan ang Affiliate Office sa claude.ai habang naka-sign in."); $("addBtn").disabled = true; return; }
    const KEYS = { pages: "pages", products: "products", drafts: "drafts", playbook: "playbook" };
    Object.keys(KEYS).forEach((k) => {
      db.collection(KEYS[k]).onSnapshot((snap) => {
        state[k] = snap.docs.map((d) => Object.assign({ id: d.id }, d.data()));
        if (!state.loaded) { state.loaded = true; clearTimeout(timer); notice(""); }
        renderAll();
      }, () => notice("Hindi ma-load ang data. Subukan ulit mamaya."));
    });
  })();
}
