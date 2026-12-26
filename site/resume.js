/* One-page résumé, written from data/profile.js and data/portfolio.js.
   window.RESUME(SN, PORTFOLIO, lang, opt) returns the HTML of the sheet. The page calls it
   on every language switch, and scripts/portfolio.mjs calls it once for the no-script copy. */
window.RESUME = function (SN, PORTFOLIO, lang, opt) {
  "use strict";
  opt = opt || {};
  var zh = lang === "zh", root = opt.root || "";
  var W = {
    work: ["Selected projects", "项目经历"], services: ["Available for", "可以合作"], method: ["How I work", "工作方式"], study: ["Education", "教育背景"],
    live: ["Live app", "在线应用"], reel: ["18-second reel", "18 秒样片"], play: ["Try it on the site", "在网站上试一试"], wechat: ["WeChat", "微信"], email: ["Email", "邮箱"], site: ["Site", "网站"]
  };
  function w(k) { return W[k][zh ? 1 : 0]; }
  function t(v) { return Array.isArray(v) ? v[zh ? 1 : 0] : SN.t(v, lang); }
  function e(v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function a(href, text, ext) { return '<a href="' + e(href) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + e(text) + (ext ? '<span aria-hidden="true"> ↗</span>' : "") + "</a>"; }
  function row(k, v) { return "<div><dt>" + e(k) + "</dt><dd>" + v + "</dd></div>"; }
  var home = root + "index.html?lang=" + lang;

  var jobs = SN.projects.map(function (p) {
    var c = PORTFOLIO.filter(function (x) { return x.id === p.id; })[0];
    if (c && c.draft) return "";
    c = c || { title: p.title, role: p.short, built: p.summary };
    var links = [a(home + "#work/" + p.id, w("play"))];
    if (p.media && p.media.video) links.push(a(root + p.media.video, w("reel")));
    (p.links || []).forEach(function (l) { links.push(a(l.href, t(l.label), true)); });
    return '<li class="job"><div class="job__id"><h3>' + e(t(c.title)) + "</h3><p>" + e(t(c.role)) + "</p>" +
      (p.status ? '<p class="job__st"><i aria-hidden="true"></i>' + e(t(p.status)) + "</p>" : "") + "</div>" +
      '<div class="job__do"><p>' + e(t(c.built)) + '</p><p class="job__m"><span>' + e((p.stack || []).map(t).join(zh ? "、" : ", ")) + '</span><span class="job__l">' + links.join("") + "</span></p></div>" +
      '<ul class="job__n">' + (p.facts || []).slice(0, 2).map(function (f) { return "<li><b>" + e(f.value) + "</b><span>" + e(t(f.label)) + "</span></li>"; }).join("") + "</ul></li>";
  }).join("");

  return '<header class="mast"><h1>' + e(t(SN.person.name)) + ' <span lang="' + (zh ? "en" : "zh-Hans") + '">' + e(t(SN.person.nameAlt)) + "</span></h1>" +
    '<p class="mast__role">' + e(t(SN.person.role)) + "</p>" +
    '<dl class="mast__c">' + (opt.mail ? row(w("email"), a("mailto:" + opt.mail, opt.mail)) : "") + (opt.wechat ? row(w("wechat"), e(opt.wechat)) : "") +
      row(w("site"), a(home, "sunning.dev")) + SN.links.map(function (l) { return row(l.label, a(l.href, l.handle, true)); }).join("") + "</dl></header>" +
    '<p class="lead">' + e(t(SN.person.method)) + "</p>" +
    '<section class="jobs"><h2>' + e(w("work")) + "</h2><ol>" + jobs + "</ol></section>" +
    '<div class="foot"><section><h2>' + e(w("services")) + "</h2><ul>" + SN.offers.map(function (o) { return "<li><b>" + e(t(o.title)) + "</b><span>" + e(t(o.tag)) + "</span></li>"; }).join("") + "</ul></section>" +
      "<section><h2>" + e(w("method")) + "</h2><ul>" + SN.principles.map(function (p) { return "<li><b>" + e(t(p.title)) + "</b></li>"; }).join("") + "</ul><p>" + e(t(SN.mode)) + "</p></section>" +
      "<section><h2>" + e(w("study")) + "</h2><p><b>" + e(t(SN.person.study)) + "</b></p><p>" + e(t(SN.person.edge.short)) + "</p></section></div>";
};
