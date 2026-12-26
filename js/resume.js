/* One-page résumé, rendered from data/profile.js in either language.
   SN.resumeHTML(lang) is a pure function: the page calls it on every language switch, and
   scripts/portfolio.mjs calls it to write the static English copy into resume.html. */
(function () {
  "use strict";
  var SN = window.SN;
  function esc(s) { return String(s).replace(/[{}]/g, "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  SN.resumeHTML = function (lang) {
    var fmt = SN.ui ? SN.ui.fmt : esc, zh = lang === "zh", P = SN.person;
    function x(v) { return fmt(SN.t(v, lang)); }
    function w(en, z) { return zh ? fmt(z) : fmt(en); }
    function bare(href) { return href.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""); }
    var projects = SN.projects.map(function (p, i) {
      var live = (p.links || [])[0];
      return '<li class="pj"><b class="no">' + pad(i + 1) + '</b><div><h3><a data-to="#work/' + esc(p.id) + '" href="index.html?lang=' + lang + "#work/" + esc(p.id) + '">' + x(p.title) + "</a>" + (p.status ? "<span>" + x(p.status) + "</span>" : "") + "</h3><p>" + x(p.summary) + "</p>" +
        '<ul class="ev">' + (p.facts || []).map(function (f) { return "<li><b>" + esc(f.value) + "</b> " + x(f.label) + "</li>"; }).join("") + (live ? '<li><a href="' + esc(live.href) + '">' + esc(bare(live.href)) + "</a></li>" : "") + '<li class="st">' + (p.stack || []).map(x).join(zh ? "、" : ", ") + "</li></ul></div></li>";
    }).join("");
    return '<header class="hd"><div><h1>' + x(P.name) + " <span>" + x(P.nameAlt) + "</span></h1><p class=\"role\">" + x(P.role) + '</p></div><address><a data-mail></a><span data-wx></span><a data-to="" href="index.html?lang=' + lang + '">sunning.dev</a>' + SN.links.map(function (l) { return '<a href="' + esc(l.href) + '">' + esc(l.label === "LinkedIn" ? "linkedin.com/in/" + l.href.split("/in/")[1] : bare(l.href)) + "</a>"; }).join("") + "</address></header>" +
      '<p class="lead" id="bio">' + x(P.hook) + "</p>" +
      '<section><h2>' + w("Selected work", "项目") + '</h2><ol class="pjs">' + projects + "</ol></section>" +
      '<section><h2>' + w("Available for", "可承接") + '</h2><ul class="tri">' + SN.offers.map(function (o) { return "<li><h3>" + x(o.title) + "</h3><p>" + o.points.map(x).join(zh ? "；" : ". ") + (zh ? "。" : ".") + "</p></li>"; }).join("") + "</ul></section>" +
      '<section><h2>' + w("How I work", "工作方式") + '</h2><div class="duo"><p>' + x(P.method) + "</p><p>" + x(P.notCS) + "</p></div></section>" +
      '<section><h2>' + w("Training", "专业训练") + '</h2><div class="duo"><p>' + x(P.study) + "</p><p>" + x(P.edge.short) + (zh ? "。" : ". ") + x(P.edge.proof) + (zh ? "。" : ".") + "</p></div></section>";
  };

  if (typeof document === "undefined" || !document.getElementById) return;
  var UI = SN.ui, $ = UI.$, $$ = UI.$$, cv = $("#cv"), status = $("#status"), manual = $("#manual"), lang = UI.lang, timer = 0;
  var MAIL = SN.contact.email.join("@"), WX = SN.contact.wechat.join("");
  function links(print) {                       // a PDF needs absolute addresses
    var base = (print ? "https://sunning.dev/" : "index.html") + "?lang=" + lang;
    $$("[data-to]").forEach(function (a) { a.href = base + a.getAttribute("data-to"); });
  }
  function render(next) {
    lang = next; UI.lang = next;
    document.documentElement.lang = next === "zh" ? "zh-Hans" : "en";
    cv.innerHTML = SN.resumeHTML(next);
    var m = $("[data-mail]"); m.textContent = MAIL; m.href = "mailto:" + MAIL; $("[data-wx]").textContent = (next === "zh" ? "微信 " : "WeChat ") + WX;
    document.title = next === "zh" ? "孙柠 Sun Ning · 履历" : "Sun Ning 孙柠 · Résumé";
    $$("[data-zh]").forEach(function (el) { if (!el.dataset.en) el.dataset.en = el.textContent; el.textContent = next === "zh" ? el.dataset.zh : el.dataset.en; });
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === next)); });
    status.textContent = ""; manual.hidden = true; links(false);
  }
  $$("[data-lang]").forEach(function (b) { b.addEventListener("click", function () {
    render(b.dataset.lang); SN.saveLang(lang);
    try { var u = new URL(location.href); u.searchParams.set("lang", lang); history.replaceState(null, "", u.href); } catch (e) { /* file:// may refuse */ }
  }); });
  $("#copy").addEventListener("click", function () {
    var zh = lang === "zh", text = SN.t(SN.person.name, lang) + " · " + SN.t(SN.person.role, lang) + "\n" + SN.t(SN.person.hook, lang) + "\nsunning.dev";
    clearTimeout(timer); manual.hidden = true;
    UI.copy(text).then(function (ok) {
      status.textContent = ok ? (zh ? "简介已复制" : "Bio copied") : (zh ? "已选中简介，请手动复制。" : "Your bio is selected. Copy it manually.");
      if (ok) timer = setTimeout(function () { status.textContent = ""; }, 2500); else { manual.value = text; manual.hidden = false; manual.focus(); manual.select(); }
    });
  });
  $("#print").addEventListener("click", function () { window.print(); });
  window.addEventListener("beforeprint", function () { links(true); });
  window.addEventListener("afterprint", function () { links(false); });
  render(lang);
})();
