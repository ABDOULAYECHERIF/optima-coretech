// Free website audit form (landing pages built by build_landing.py). Sends the request to OCT HQ, which saves the lead
// with the same notifications and team email as Safira. Settings and texts come from window.OCT_LP.
(function () {
  var C = window.OCT_LP || {}, form = document.querySelector(".oct-lp-form");
  if (!form) return;
  if (/^(localhost|127\.)/.test(location.hostname)) C.api = localStorage.getItem("lp-api") || "http://localhost:5610/api/public/lead";   // local preview: local OCT HQ
  // ad and campaign parameters from the landing URL, kept for this visit only, so the team can see where a lead came from
  var KEY = "oct-lp-src", src = {};
  try { src = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { /* private mode */ }
  new URLSearchParams(location.search).forEach(function (v, k) { if (/^utm_|^ref$/.test(k)) src[k] = v.slice(0, 120); });
  try { sessionStorage.setItem(KEY, JSON.stringify(src)); } catch (e) { /* private mode */ }

  var btn = form.querySelector("button[type=submit]"), note = form.querySelector(".oct-lp-note"), label = btn.innerHTML;
  function invalid(input) { input.closest("label").classList.add("is-invalid"); input.focus(); return true; }
  form.addEventListener("input", function (e) { var l = e.target.closest("label"); l && l.classList.remove("is-invalid"); });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements, email = f.email.value.trim();
    if (!f.name.value.trim() && invalid(f.name)) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && invalid(f.email)) return;
    if (!f.website.value.trim() && invalid(f.website)) return;
    btn.disabled = true; btn.textContent = C.sending || "Sending…";
    var data = { form: "audit", name: f.name.value, email: email, website: f.website.value, industry: f.industry.value, phone: f.phone.value,
                 business: "", company_url: f.company_url.value, lang: C.lang, page: location.pathname, utm: src };
    fetch(C.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || r.status); }); })
      .then(function () {
        var card = form.closest(".oct-lp-formcard");
        card.innerHTML = '<div class="oct-lp-done" role="status" tabindex="-1"><span class="oct-lp-check" aria-hidden="true">✓</span><h2 class="oct-lp-formtitle"></h2><p></p></div>';
        card.querySelector("h2").textContent = C.ok_title;
        card.querySelector("p").textContent = (C.ok_text || "").replace("{email}", email);
        card.querySelector(".oct-lp-done").focus();
        if (typeof window.octConvert === "function") window.octConvert("lead_created", "audit form");   // consent.js: only after consent
      })
      .catch(function () {
        btn.disabled = false; btn.innerHTML = label;
        note.textContent = C.err; note.classList.add("is-error");
      });
  });
  // the "Get my free audit" button at the bottom puts the cursor straight in the form
  document.querySelectorAll('a[href="#audit"]').forEach(function (a) {
    a.addEventListener("click", function () { setTimeout(function () { form.elements.name && form.elements.name.focus({ preventScroll: true }); }, 450); });
  });
})();
