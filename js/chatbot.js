// Safira, the AI assistant. Answers come from Claude through OCT HQ (src/site-assistant.js in the oct-hq repo),
// which also saves the lead. If that server can't be reached, contact details still go to the team by email (Formspree).
(function () {
  const API = /^(localhost|127\.)/.test(location.hostname) ? localStorage.getItem("safira-api") || "http://localhost:5610/api/public/assistant" : "https://oct-hq.eu/api/public/assistant";
  const FORM = "https://formspree.io/f/xovnyjve";
  const KEY = "safira-chat";
  const TEXT = {
    en: {
      hello: "Hi, I'm Safira, OptimaCoreTech's AI assistant. What would help your business most right now?",
      options: ["I need a website", "I need an app", "Answer my customers 24/7", "What does it cost?"],
      teaser: "Need a website, an app or an AI agent? Ask me anything.",
      note: "AI assistant. We only use what you share to answer you.",
      placeholder: "Type your message...", listening: "Listening... Speak now",
      offline: "I can't connect right now. Leave your email or phone number and the team will get back to you, or WhatsApp us on +32 465 856 075.",
      saved: "Thanks, the team has your details and will get back to you, usually within one business day.",
    },
    nl: {
      hello: "Hoi, ik ben Safira, de AI-assistent van OptimaCoreTech. Wat zou je zaak nu het meest vooruithelpen?",
      options: ["Ik wil een website", "Ik wil een app", "Mijn klanten 24/7 antwoorden", "Wat kost het?"],
      teaser: "Website, app of AI-agent nodig? Vraag het me gerust.",
      note: "AI-assistent. We gebruiken je gegevens alleen om je te antwoorden.",
      placeholder: "Typ je bericht...", listening: "Ik luister...",
      offline: "Ik krijg nu geen verbinding. Laat je e-mailadres of telefoonnummer achter en het team neemt contact op, of stuur een WhatsApp naar +32 465 856 075.",
      saved: "Bedankt, het team heeft je gegevens en neemt contact met je op, meestal binnen één werkdag.",
    },
    fr: {
      hello: "Bonjour, je suis Safira, l'assistante IA d'OptimaCoreTech. Qu'est-ce qui aiderait le plus votre entreprise en ce moment ?",
      options: ["Je veux un site web", "Je veux une application", "Répondre à mes clients 24h/24", "Combien ça coûte ?"],
      teaser: "Besoin d'un site, d'une app ou d'un agent IA ? Posez-moi vos questions.",
      note: "Assistante IA. Vos données servent uniquement à vous répondre.",
      placeholder: "Votre message...", listening: "Je vous écoute...",
      offline: "Je n'arrive pas à me connecter. Laissez votre e-mail ou votre numéro et l'équipe vous recontacte, ou écrivez-nous sur WhatsApp au +32 465 856 075.",
      saved: "Merci, l'équipe a bien vos coordonnées et vous répondra, en général sous un jour ouvrable.",
    },
  };

  function start() {
    const $ = (s) => document.querySelector(s);
    const button = $(".chatbot-button"), win = $(".chatbot-window"), log = $("#chatbot-messages"), input = $("#chatbot-input"),
      send = $("#chatbot-send"), mic = $("#voice-input"), feedback = $("#voice-feedback"), teaser = $(".chatbot-teaser");
    if (!button || !win || !log || !input) return;

    const pageLang = document.documentElement.lang.slice(0, 2), browserLang = navigator.language || "en";
    const lang = pageLang !== "en" && TEXT[pageLang] ? pageLang : TEXT[browserLang.slice(0, 2)] ? browserLang.slice(0, 2) : "en";
    const T = TEXT[lang];
    input.placeholder = T.placeholder;
    $(".chatbot-note").textContent = T.note;
    feedback.textContent = T.listening;

    // the conversation follows the visitor from page to page (this tab only)
    let state = { id: null, messages: [], open: false, seen: false };
    try { state = Object.assign(state, JSON.parse(sessionStorage.getItem(KEY)) || {}); } catch (e) { /* private mode */ }
    const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };
    let busy = false;

    // ---------------------------------------------------------------- messages
    const down = () => { log.scrollTop = log.scrollHeight; };
    function draw(text, who) {
      const el = document.createElement("div");
      el.className = who === "bot" ? "message bot-message" : "message user-message";   // full names, or the CSS clean-up drops them
      if (who === "bot") {
        // text only, with web addresses turned into links
        text.split(/(https?:\/\/[^\s<>"]+)/).forEach((part, i) => {
          if (i % 2 === 0) return el.append(part);
          const tail = (part.match(/[.,;:!?)]+$/) || [""])[0], url = tail ? part.slice(0, -tail.length) : part, a = document.createElement("a");
          a.href = url;
          a.textContent = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
          if (!/^https:\/\/(www\.)?optimacoretech\.com(\/|$)/.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
          el.append(a, tail);
        });
      } else el.textContent = text;
      log.append(el);
      down();
    }
    function add(text, who) { state.messages.push({ who, text }); state.messages = state.messages.slice(-80); save(); draw(text, who); }
    function options() {
      const box = document.createElement("div");
      box.className = "options-container";
      T.options.forEach((label) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "option-button"; b.textContent = label;
        b.addEventListener("click", () => ask(label));
        box.append(b);
      });
      log.append(box);
    }
    function typing() {
      const el = document.createElement("div");
      el.className = "typing-indicator";
      el.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
      log.append(el); down();
      return el;
    }
    function render() {
      log.textContent = "";
      draw(T.hello, "bot");
      if (!state.messages.length) options();
      state.messages.forEach((m) => draw(m.text, m.who));
    }

    // ---------------------------------------------------------------- talking to Safira
    async function ask(text) {
      text = text.trim();
      if (!text || busy) return;
      busy = true; send.disabled = true;
      log.querySelectorAll(".options-container").forEach((e) => e.remove());
      add(text, "user");
      const dots = typing(), t0 = Date.now(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
      let reply = "";
      try {
        const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
          body: JSON.stringify({ chat_id: state.id, message: text, page: location.pathname, lang: { nl: "nl-BE", fr: "fr-BE" }[pageLang] || browserLang }) });
        const data = await r.json();
        if (data.chat_id) state.id = data.chat_id;
        reply = data.reply || "";
        if (data.lead && !state.lead) { state.lead = true; track(); }
      } catch (e) { /* handled below */ }
      clearTimeout(timer);
      if (!reply) reply = (await emailLead()) ? T.saved : T.offline;
      const wait = 600 - (Date.now() - t0);
      if (wait > 0) await new Promise((ok) => setTimeout(ok, wait));
      dots.remove();
      add(reply, "bot");
      busy = false; send.disabled = false;
    }
    // server unreachable: a message with an email address or phone number still reaches the team
    async function emailLead() {
      const said = state.messages.filter((m) => m.who === "user").map((m) => m.text), all = said.join("\n");
      const email = (all.match(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i) || [""])[0], phone = (all.match(/(?:\+|\b0)\d(?:[\s./()-]{0,3}\d){7,13}/) || [""])[0];
      if (!email && !phone) return false;
      try {
        const r = await fetch(FORM, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ _subject: "New lead from Safira (website chat)", email: email || undefined, phone, message: all }) });
        return r.ok;
      } catch (e) { return false; }
    }
    function track() {
      if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { method: "Safira" });
      else if (Array.isArray(window.dataLayer)) window.dataLayer.push({ event: "generate_lead", method: "Safira" });
      if (typeof window.octConvert === "function") window.octConvert("lead_created", "Safira");   // consent.js: ad measurement, only after consent
    }

    // ---------------------------------------------------------------- open and close
    function open(focus) {
      win.classList.add("active"); button.classList.add("active", "seen"); button.setAttribute("aria-expanded", "true");
      teaser.hidden = true; state.open = true; state.seen = true; save(); down();
      if (focus) input.focus();
    }
    function close() {
      win.classList.remove("active"); button.classList.remove("active"); button.setAttribute("aria-expanded", "false");
      state.open = false; save(); stopVoice();
    }
    button.addEventListener("click", () => (win.classList.contains("active") ? close() : open(true)));
    $(".chatbot-close").addEventListener("click", () => { close(); button.focus(); });
    win.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); button.focus(); } });
    const submit = () => { if (busy) return; const v = input.value; input.value = ""; ask(v); };
    send.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submit(); } });
    // other pages and buttons can open the chat: <a href="#chat"> or [data-open-chat]
    document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('[data-open-chat], a[href="#chat"]'); if (a) { e.preventDefault(); open(true); } });

    // ---------------------------------------------------------------- voice input
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null, listening = false;
    if (Speech) {
      rec = new Speech();
      rec.interimResults = true;
      rec.lang = { nl: "nl-BE", fr: "fr-BE" }[lang] || "en-US";
      rec.onstart = () => { listening = true; mic.classList.add("listening"); feedback.style.display = "block"; };
      rec.onresult = (e) => {
        input.value = Array.from(e.results).map((r) => r[0].transcript).join("");
        if (e.results[e.results.length - 1].isFinal) setTimeout(submit, 400);
      };
      rec.onerror = rec.onend = () => { listening = false; mic.classList.remove("listening"); feedback.style.display = "none"; };
      mic.addEventListener("click", () => { if (listening) rec.stop(); else try { rec.start(); } catch (e) { /* already starting */ } });
    } else mic.style.display = "none";
    function stopVoice() { if (rec && listening) rec.stop(); }

    // ---------------------------------------------------------------- first impression
    render();
    const phone = window.matchMedia("(max-width: 767px)").matches;
    if (state.seen) button.classList.add("seen");
    if (state.open && !phone) open(false);
    else if (!state.seen) setTimeout(() => {
      if (state.seen) return;
      if (!phone && !document.querySelector(".sec-1-home-4-wrap, .oct-landing")) return open(false);
      // on a phone, over the homepage hero and on landing pages (the form sits there), the open chat would cover the page, so a small bubble invites instead
      teaser.querySelector(".chatbot-teaser-text").textContent = T.teaser;
      teaser.hidden = false;
    }, 5000);
    teaser.querySelector(".chatbot-teaser-text").addEventListener("click", () => open(true));
    teaser.querySelector(".chatbot-teaser-close").addEventListener("click", () => { teaser.hidden = true; state.seen = true; save(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
