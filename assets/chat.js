// Talk to the dots: one box under the name. Claude answers, can have the dots draw,
// and when there's a real reason, offers a way to email Nick (and help writing it).
// Claude runs behind a small helper with spending limits. No key lives in this file.
(function () {
  "use strict";
  var HELPER = "https://ozyruypvzliynmpxqaeq.supabase.co/functions/v1/chat";
  var MAX_TURNS = 14;
  function $(id) { return document.getElementById(id); }
  var box = $("ask"), form = $("ask-form"), input = $("ask-in"), go = $("ask-go"), log = $("ask-log"), chips = $("ask-chips");
  if (!box || !form || !input || !go || !log) return;
  var pop = $("pop"), popMail = $("pop-mail"), popHelp = $("pop-help"), popX = $("pop-x");
  var MAIL = popMail ? (popMail.getAttribute("href") || "").split("?")[0] : "mailto:me@nickyg.net";

  // Inside the Claude preview the helper can't be reached, so a short script stands in.
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  var SAMPLE = framed || location.hostname.indexOf("claude") !== -1;

  var turns = [], busy = false, helping = false, offered = false;
  var dots = function () { return window.ngDots && window.ngDots.ready() ? window.ngDots : null; };

  // While it's being tried out, the helper only answers the signed-in owner.
  function call(body) {
    var tk = window.ngAdmin && window.ngAdmin.token ? window.ngAdmin.token() : Promise.resolve("");
    return tk.then(function (t) { body.token = t; return post(body); });
  }
  function post(body) {
    return fetch(HELPER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          d.status = res.status; if (!res.ok && !d.error) d.error = "That didn't work. Try again in a minute."; return d;
        });
      }, function () { return { error: "Can't reach the dots right now." }; });
  }

  function line(cls, text) {
    var p = document.createElement("p"); p.className = cls; p.textContent = text;
    log.appendChild(p); log.hidden = false; log.scrollTop = log.scrollHeight; return p;
  }

  function draft(d) {
    var wrap = document.createElement("div"); wrap.className = "ask-draft";
    var s = document.createElement("input"); s.type = "text"; s.value = d.subject; s.setAttribute("aria-label", "Subject");
    var b = document.createElement("textarea"); b.value = d.body; b.rows = 7; b.setAttribute("aria-label", "Your note to Nick");
    var a = document.createElement("a"); a.className = "btn"; a.textContent = "Open in your email ";
    var arrow = document.createElement("span"); arrow.setAttribute("aria-hidden", "true"); arrow.textContent = "\u2197"; a.appendChild(arrow);
    function upd() { a.href = MAIL + "?subject=" + encodeURIComponent(s.value) + "&body=" + encodeURIComponent(b.value); }
    s.addEventListener("input", upd); b.addEventListener("input", upd); upd();
    var hint = document.createElement("div"); hint.className = "mono"; hint.textContent = "Change anything. It sends from your own email.";
    wrap.appendChild(hint); wrap.appendChild(s); wrap.appendChild(b); wrap.appendChild(a);
    log.appendChild(wrap); log.scrollTop = log.scrollHeight;
  }

  function offer(text) {
    if (offered || !pop) return;
    var t = $("pop-t"); if (t && text) t.textContent = text;
    offered = true;
    setTimeout(function () { pop.hidden = false; requestAnimationFrame(function () { pop.classList.add("in"); }); }, 700);
  }
  function closePop() { if (!pop) return; pop.classList.remove("in"); setTimeout(function () { pop.hidden = true; }, 300); }

  function drawThing(thing) {
    var d = dots();
    if (!d) return;
    d.think(true);
    var got = SAMPLE ? Promise.resolve(sampleShape(thing)) : call({ action: "shape", thing: thing });
    got.then(function (r) {
      d.think(false);
      if (r && r.error) line("ask-it ask-aside", r.status === 429 ? "The dots are out of drawings for now. Try again later." : r.error);
      else if (!r || !r.ok || !r.paths || !d.show(r.paths.join(" "), 7000)) line("ask-it ask-aside", "The dots couldn't manage that one.");
    });
  }

  function send(text) {
    text = (text || "").trim();
    if (busy || !text) return;
    if (turns.length >= MAX_TURNS) { line("ask-it", "That's a good chat. Email Nick for the rest."); return; }
    busy = true; go.disabled = true; input.value = "";
    if (chips) chips.hidden = true;
    turns.push({ who: "visitor", text: text });
    line("ask-me", text);
    var wait = line("ask-it ask-wait", "\u2026");
    var d = dots(); if (d) d.think(true);
    var body = { action: "chat", turns: turns, mode: helping ? "help" : undefined };
    (SAMPLE ? sampleReply() : call(body)).then(function (r) {
      busy = false; go.disabled = false;
      if (d) d.think(false);
      wait.remove();
      if (r.error) { turns.pop(); line("ask-it ask-aside", r.error); return; }
      turns.push({ who: "site", text: r.say, memo: r.memo || "" });
      line("ask-it", r.say);
      if (r.draw) drawThing(r.draw);
      if (r.draft) { helping = false; draft(r.draft); }
      if (r.offer_email) offer(r.offer_line);
    });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  if (chips) chips.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-say]"); if (b) send(b.getAttribute("data-say"));
  });
  if (popX) popX.addEventListener("click", closePop);
  if (popMail) popMail.addEventListener("click", function () { setTimeout(closePop, 200); });
  if (popHelp) popHelp.addEventListener("click", function () {
    closePop(); helping = true; send("Help me write a note to Nick.");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && pop && !pop.hidden) closePop(); });

  // Owner only for now: signed out, point to the sign-in instead of the box.
  if (!SAMPLE && !(window.ngAdmin && window.ngAdmin.signedIn())) {
    var gate = document.createElement("p"); gate.className = "mono ask-gate";
    gate.appendChild(document.createTextNode("This is a test area. "));
    var a = document.createElement("a"); a.href = "/write/"; a.textContent = "Sign in"; gate.appendChild(a);
    gate.appendChild(document.createTextNode(" to try it."));
    box.parentNode.insertBefore(gate, box);
    return;
  }

  // show the box once the dots are ready (or right away if they never will be)
  (function ready(tries) {
    if (dots() || tries <= 0) { box.hidden = false; return; }
    setTimeout(function () { ready(tries - 1); }, 400);
  })(12);

  // ---- preview stand-ins ----
  var SHAPES = {
    mountain: ["M4 88 L36 22 L50 46 L62 30 L96 88 Z", "M70 18 A8 8 0 1 0 86 18 A8 8 0 1 0 70 18 Z"],
    coffee: ["M18 36 H70 V70 Q70 88 54 88 H34 Q18 88 18 70 Z", "M70 44 H78 Q92 44 92 56 Q92 68 78 68 H70 Z", "M70 50 H77 Q85 50 85 56 Q85 62 77 62 H70 Z", "M32 10 Q38 16 32 22 Q28 26 32 30 H39 Q35 26 39 22 Q45 16 39 10 Z", "M50 10 Q56 16 50 22 Q46 26 50 30 H57 Q53 26 57 22 Q63 16 57 10 Z"]
  };
  function sampleShape(thing) { return { ok: true, paths: /coffee|cup/.test(thing) ? SHAPES.coffee : SHAPES.mountain }; }
  function sampleReply() {
    var t = turns[turns.length - 1].text.toLowerCase(), n = turns.filter(function (x) { return x.who === "visitor"; }).length, r;
    if (helping && /help me write/.test(t)) r = { say: "Sure. What would you want to talk to Nick about?" };
    else if (helping) r = { say: "Here's a draft. Change anything.", draft: { subject: "Ski shop, AI booking tool", body: "Hi Nick,\n\nI run a ski tuning shop in Salt Lake and I'm trying to build a booking tool with AI. I saw you built the tool that runs your business yourself. Up for a coffee or a quick call to swap notes?\n\n[your name]" } };
    else if (/draw|loves/.test(t)) r = { say: "Easy. Mountains, mostly.", draw: "a mountain at sunrise" };
    else if (/game|play/.test(t)) r = { say: "I'm drawing something Nick reaches for every morning. Guess.", draw: "a coffee cup", memo: "secret: coffee" };
    else if (/coffee/.test(t)) r = { say: "Got it in one. He'd rather talk over one than over email, for what it's worth." };
    else if (/into|who|what/.test(t)) r = { say: "Skiing, a mountain bike, golf, a 3D printer, a home lab, and building his own tools with AI. What do you do?" };
    else if (n >= 2) r = { say: "That's a real overlap. He builds his own tools with AI too, and he skis. You two should talk.", offer_email: true };
    else r = { say: "Nice. Tell me a bit more, or ask me something about Nick." };
    r.say = "Preview: " + r.say;
    return new Promise(function (res) { setTimeout(function () { res(r); }, 900); });
  }
})();
