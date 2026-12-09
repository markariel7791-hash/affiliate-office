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

  var AO = {
    PAGE_IDS: PAGE_IDS,
    normalizeUrl: normalizeUrl,
    validateProduct: validateProduct,
    validatePhoto: validatePhoto
  };
  if (typeof module !== "undefined" && module.exports) module.exports = AO;
  else root.AO = AO;
})(typeof window !== "undefined" ? window : this);
