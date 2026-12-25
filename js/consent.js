// Cookie consent for optimacoretech.com (GDPR / Belgian DPA guidance).
// - Nothing non-essential runs before a choice: marketing scripts are written as
//   <script type="text/plain" data-consent="marketing">…</script> and only become real scripts after "Accept".
// - "Reject all" is as visible and as easy as "Accept all". The choice is kept 6 months (localStorage "oct-consent").
// - Any element with [data-cookie-settings] (footer link) reopens the choice.
// - OpenAI ads measurement pixel: loaded only with marketing consent and only once PIXEL_ID is filled in.
//   window.octConvert("lead_created") reports a lead; it does nothing without consent.
(function () {
  var PIXEL_ID = "";                                   // from Ads Manager > Conversions (empty = pixel off)
  var KEY = "oct-consent", VERSION = 1, MAX_AGE = 182 * 864e5;
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = {
    en: { title: "Cookies on this site", text: "We use only what the site needs. With your OK we also measure which companies visit and whether our ads lead to enquiries. You can change this any time.",
          accept: "Accept all", reject: "Reject all", settings: "Settings", save: "Save choice", policy: "Privacy policy", policyUrl: "/privacy.html",
          nec: "Strictly necessary", necText: "Remembers your cookie choice and keeps the chat open between pages. Always on.",
          mkt: "Marketing", mktText: "Apollo.io (which companies visit) and the OpenAI ads pixel (did an ad on ChatGPT lead to an enquiry).", on: "On", always: "Always on", close: "Close" },
    nl: { title: "Cookies op deze site", text: "We gebruiken alleen wat de site nodig heeft. Met je akkoord meten we ook welke bedrijven ons bezoeken en of onze advertenties tot aanvragen leiden. Je kunt dit altijd wijzigen.",
          accept: "Alles accepteren", reject: "Alles weigeren", settings: "Instellingen", save: "Keuze opslaan", policy: "Privacybeleid", policyUrl: "/privacy.html",
          nec: "Strikt noodzakelijk", necText: "Onthoudt je cookiekeuze en houdt de chat open tussen pagina's. Altijd aan.",
          mkt: "Marketing", mktText: "Apollo.io (welke bedrijven ons bezoeken) en de OpenAI-advertentiepixel (leidde een advertentie op ChatGPT tot een aanvraag).", on: "Aan", always: "Altijd aan", close: "Sluiten" },
    fr: { title: "Cookies sur ce site", text: "Nous utilisons seulement ce dont le site a besoin. Avec votre accord, nous mesurons aussi quelles entreprises nous visitent et si nos annonces mènent à des demandes. Vous pouvez changer d'avis à tout moment.",
          accept: "Tout accepter", reject: "Tout refuser", settings: "Paramètres", save: "Enregistrer", policy: "Politique de confidentialité", policyUrl: "/privacy.html",
          nec: "Strictement nécessaires", necText: "Retient votre choix et garde le chat ouvert d'une page à l'autre. Toujours actifs.",
          mkt: "Marketing", mktText: "Apollo.io (quelles entreprises nous visitent) et le pixel publicitaire d'OpenAI (une annonce sur ChatGPT a-t-elle mené à une demande).", on: "Actif", always: "Toujours actifs", close: "Fermer" }
  };
  T = T[lang] || T.en;

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.v === VERSION && Date.now() - c.ts < MAX_AGE) return c;
    } catch (e) { /* private mode or bad value */ }
    return null;
  }
  function write(marketing) {
    var c = { v: VERSION, marketing: !!marketing, ts: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* private mode: ask again next page */ }
    return c;
  }

  // ---------------------------------------------------------------- what consent switches on
  var started = false, pixel = false, queued = [];
  function runMarketing() {
    if (started) return; started = true;
    document.querySelectorAll('script[type="text/plain"][data-consent="marketing"]').forEach(function (old) {
      var s = document.createElement("script");
      for (var i = 0; i < old.attributes.length; i++) { var a = old.attributes[i]; if (a.name !== "type" && a.name !== "data-consent") s.setAttribute(a.name, a.value); }
      s.text = old.text; old.parentNode.replaceChild(s, old);
    });
    if (PIXEL_ID) {
      (function (w, d, t, u) {
        if (w.oaiq) return;
        var q = w.oaiq = function () { q.q.push(arguments); }; q.q = [];
        var js = d.createElement(t); js.async = true; js.src = u;
        var f = d.getElementsByTagName(t)[0]; f.parentNode.insertBefore(js, f);
      })(window, document, "script", "https://bzrcdn.openai.com/sdk/oaiq.min.js");
      window.oaiq("consent", true);
      window.oaiq("init", { pixelId: PIXEL_ID });
      window.oaiq("measure", "page_viewed", { type: "contents", contents: [{ id: location.pathname, name: document.title.slice(0, 100), content_type: "page" }] });
      pixel = true;
      queued.splice(0).forEach(function (e) { window.octConvert(e[0], e[1]); });
    }
  }
  function stopMarketing() {
    if (window.oaiq) try { window.oaiq("consent", false); } catch (e) { /* not loaded */ }   // also deletes the pixel's cookies
    if (started) location.reload();                    // scripts already running can only be stopped by a reload
  }
  window.octConvert = function (event, method) {
    var c = read();
    if (!c || !c.marketing || !PIXEL_ID) return;
    if (!pixel) { queued.push([event, method]); return; }
    window.oaiq("measure", event, { type: "customer_action" });
  };

  // ---------------------------------------------------------------- banner
  var css = "#oct-cc{position:fixed;left:24px;bottom:24px;z-index:99999;width:min(420px,calc(100vw - 32px));background:#1b1b1b;color:#efefef;border:1px solid #2c2c2c;border-radius:20px;padding:24px;font:15px/1.55 'DM Sans',system-ui,sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.45);opacity:0;transform:translateY(12px);transition:opacity .25s ease,transform .25s ease}" +
    "#oct-cc.in{opacity:1;transform:none}#oct-cc h2{font-size:18px;font-weight:600;margin:0 0 8px;color:#fff;letter-spacing:-.01em}#oct-cc p{margin:0 0 18px;color:#bdbdbd}" +
    "#oct-cc a{color:#efefef;text-decoration:underline;text-underline-offset:3px}#oct-cc .cc-row{display:flex;gap:10px;flex-wrap:wrap}" +
    "#oct-cc button{font:600 15px/1 'DM Sans',system-ui,sans-serif;border-radius:999px;padding:14px 18px;cursor:pointer;border:1px solid #efefef;transition:background .2s,color .2s,border-color .2s;flex:1 1 0;min-width:120px}" +
    "#oct-cc .cc-main{background:#efefef;color:#111}#oct-cc .cc-main:hover{background:#F0460E;border-color:#F0460E;color:#fff}" +
    "#oct-cc .cc-link{background:none;border:0;color:#bdbdbd;padding:12px 0 0;flex:0 0 auto;min-width:0;text-decoration:underline;text-underline-offset:3px;font-weight:500}#oct-cc .cc-link:hover{color:#fff}" +
    "#oct-cc button:focus-visible{outline:2px solid #F0460E;outline-offset:3px}" +
    "#oct-cc .cc-cat{border-top:1px solid #2c2c2c;padding:14px 0;display:flex;gap:16px;align-items:flex-start;justify-content:space-between}#oct-cc .cc-cat:last-of-type{margin-bottom:12px}" +
    "#oct-cc .cc-cat strong{display:block;color:#fff;font-weight:600;margin-bottom:2px}#oct-cc .cc-cat span{color:#a9a9a9;font-size:14px}#oct-cc .cc-cat em{font-style:normal;color:#8a8a8a;font-size:13px;white-space:nowrap;padding-top:2px}" +
    "#oct-cc .cc-sw{position:relative;flex:0 0 46px;height:26px;margin-top:2px}#oct-cc .cc-sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer;z-index:1}" +
    "#oct-cc .cc-sw i{position:absolute;inset:0;border-radius:99px;background:#3a3a3a;transition:background .2s}#oct-cc .cc-sw i:after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}" +
    "#oct-cc .cc-sw input:checked+i{background:#F0460E}#oct-cc .cc-sw input:checked+i:after{transform:translateX(20px)}#oct-cc .cc-sw input:focus-visible+i{outline:2px solid #F0460E;outline-offset:3px}" +
    "@media(max-width:767px){#oct-cc{left:16px;bottom:16px;padding:20px;border-radius:18px}}@media(prefers-reduced-motion:reduce){#oct-cc{transition:none}}";

  var box = null;
  function close() { if (!box) return; var b = box; box = null; b.classList.remove("in"); setTimeout(function () { b.remove(); }, 250); }
  function choose(marketing) {
    var before = read();
    write(marketing); close();
    if (marketing) runMarketing(); else if (before && before.marketing) stopMarketing();
  }
  function show(detail) {
    if (box) box.remove();
    if (!document.getElementById("oct-cc-css")) { var st = document.createElement("style"); st.id = "oct-cc-css"; st.textContent = css; document.head.appendChild(st); }
    var c = read();
    box = document.createElement("section");
    box.id = "oct-cc"; box.setAttribute("role", "dialog"); box.setAttribute("aria-labelledby", "oct-cc-t"); box.setAttribute("aria-live", "polite");
    box.innerHTML = '<h2 id="oct-cc-t">' + T.title + "</h2><p>" + T.text + ' <a href="' + T.policyUrl + '">' + T.policy + "</a></p>" +
      (detail ? '<div class="cc-cat"><div><strong>' + T.nec + "</strong><span>" + T.necText + "</span></div><em>" + T.always + "</em></div>" +
        '<div class="cc-cat"><div><strong>' + T.mkt + "</strong><span>" + T.mktText + '</span></div><label class="cc-sw"><input type="checkbox" id="oct-cc-m" aria-label="' + T.mkt + '"' + (c && c.marketing ? " checked" : "") + "><i></i></label></div>" : "") +
      '<div class="cc-row"><button type="button" class="cc-main" data-a="reject">' + T.reject + '</button><button type="button" class="cc-main" data-a="accept">' + T.accept + "</button></div>" +
      '<div class="cc-row">' + (detail ? '<button type="button" class="cc-link" data-a="save">' + T.save + "</button>" : '<button type="button" class="cc-link" data-a="settings">' + T.settings + "</button>") + "</div>";
    box.addEventListener("click", function (e) {
      var a = e.target.closest("button") && e.target.closest("button").getAttribute("data-a");
      if (a === "accept") choose(true);
      else if (a === "reject") choose(false);
      else if (a === "settings") show(true);
      else if (a === "save") choose(document.getElementById("oct-cc-m").checked);
    });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape" && read()) close(); });
    document.body.appendChild(box);
    requestAnimationFrame(function () { requestAnimationFrame(function () { box && box.classList.add("in"); }); });
    if (detail) { var m = document.getElementById("oct-cc-m"); m && m.focus(); }
  }

  function start() {
    var c = read();
    if (c && c.marketing) runMarketing();
    else if (!c) show(false);
    document.addEventListener("click", function (e) {
      var l = e.target.closest && e.target.closest("[data-cookie-settings]");
      if (l) { e.preventDefault(); show(true); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
