/* Affiliate Office: pure logic shared by the dashboard (window.AO) and tests (module.exports). */
(function (root) {
  var PAGE_IDS = ["techtifeed", "boodlebahay"];
  var HOSTS = ["shopee.ph", "s.shopee.ph", "shope.ee", "shp.ee"];
  var PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
  var MAX_PHOTO_BYTES = 10 * 1024 * 1024;

  function parse(url) {
    try { return new URL(String(url).trim()); } catch (e) { return null; }
  }

  function normalizeUrl(url) {
    var u = parse(url);
    if (!u) return String(url).trim();
    var path = u.pathname.replace(/\/+$/, "");
    return u.protocol + "//" + u.host.toLowerCase() + path + u.search;
  }

  function validateProduct(input, existingUrls) {
    var errors = [];
    var u = parse(input.url);
    if (!u || u.protocol !== "https:" || HOSTS.indexOf(u.hostname.toLowerCase()) < 0) {
      errors.push("Shopee link lang ang pwede (https://shopee.ph, s.shopee.ph, shope.ee o shp.ee).");
    } else {
      var n = normalizeUrl(input.url);
      var dup = (existingUrls || []).some(function (e) { return normalizeUrl(e) === n; });
      if (dup) errors.push("Na-upload mo na ito dati.");
    }
    var name = String(input.name == null ? "" : input.name).trim();
    if (!name) errors.push("Lagyan ng pangalan ang product.");
    else if (name.length > 120) errors.push("Hanggang 120 characters lang ang pangalan.");
    if (input.price != null && input.price !== "" && !(Number(input.price) > 0)) {
      errors.push("Dapat positibong numero ang presyo (o iwanang blangko).");
    }
    if (PAGE_IDS.indexOf(input.pageId) < 0) errors.push("Pumili ng page.");
    var c = Number(input.photoCount) || 0;
    if (c < 1 || c > 5) errors.push("Maglagay ng 1 hanggang 5 na photos.");
    return { ok: errors.length === 0, errors: errors };
  }

  function validatePhoto(file) {
    if (PHOTO_TYPES.indexOf(file.type) < 0) return "JPG, PNG o WebP lang ang pwede.";
    if (file.size > MAX_PHOTO_BYTES) return "Masyadong malaki (hanggang 10 MB lang).";
    return null;
  }

  function newId(prefix, now) {
    var t = (now == null ? Date.now() : now).toString(36);
    var r = "";
    for (var i = 0; i < 4; i++) r += Math.floor(Math.random() * 36).toString(36);
    return prefix + "_" + t + r;
  }

  function pageStats(pageId, products, drafts) {
    var s = { products: 0, pending: 0, posted: 0 };
    (products || []).forEach(function (p) { if (p.pageId === pageId && p.status !== "archived") s.products++; });
    (drafts || []).forEach(function (d) {
      if (d.pageId !== pageId) return;
      if (d.status === "pending") s.pending++;
      else if (d.status === "posted") s.posted++;
    });
    return s;
  }

  var STATUS_ORDER = { "new": 0, drafted: 1, posted: 2, archived: 3 };
  function sortProducts(products) {
    return (products || []).slice().sort(function (a, b) {
      var sa = STATUS_ORDER[a.status], sb = STATUS_ORDER[b.status];
      sa = sa == null ? 9 : sa; sb = sb == null ? 9 : sb;
      if (sa !== sb) return sa - sb;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function archivePlan(productId, drafts) {
    return {
      product: { status: "archived" },
      draftUpdates: (drafts || [])
        .filter(function (d) { return d.productId === productId && d.status === "pending"; })
        .map(function (d) { return { id: d.id, status: "rejected" }; })
    };
  }

  var AO = {
    PAGE_IDS: PAGE_IDS,
    newId: newId,
    pageStats: pageStats,
    sortProducts: sortProducts,
    archivePlan: archivePlan,
    normalizeUrl: normalizeUrl,
    validateProduct: validateProduct,
    validatePhoto: validatePhoto
  };
  if (typeof module !== "undefined" && module.exports) module.exports = AO;
  else root.AO = AO;
})(typeof window !== "undefined" ? window : this);
