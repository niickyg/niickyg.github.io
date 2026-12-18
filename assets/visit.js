// Two things a visitor can ask Claude for: a picture for the dots, and a reason to talk.
// Claude runs behind a small helper with spending limits. No key lives in this file.
(function () {
  "use strict";
  var HELPER = "https://ozyruypvzliynmpxqaeq.supabase.co/functions/v1/visit";
  function $(id) { return document.getElementById(id); }
  // Inside the Claude preview the helper can't be reached, so show samples there.
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  var SAMPLE = framed || location.hostname.indexOf("claude") !== -1;
  var SHAPES = {
    mountain: ["M4 88 L36 22 L50 46 L62 30 L96 88 Z", "M70 18 A8 8 0 1 0 86 18 A8 8 0 1 0 70 18 Z"],
    coffee: ["M18 36 H70 V70 Q70 88 54 88 H34 Q18 88 18 70 Z", "M70 44 H78 Q92 44 92 56 Q92 68 78 68 H70 Z", "M70 50 H77 Q85 50 85 56 Q85 62 77 62 H70 Z", "M32 10 Q38 16 32 22 Q28 26 32 30 H39 Q35 26 39 22 Q45 16 39 10 Z", "M50 10 Q56 16 50 22 Q46 26 50 30 H57 Q53 26 57 22 Q63 16 57 10 Z"],
    heart: ["M50 90 L12 50 A22 22 0 0 1 50 26 A22 22 0 0 1 88 50 Z"]
  };

  function call(body) {
    return fetch(HELPER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          d.status = res.status; if (!res.ok && !d.error) d.error = "That didn't work. Try again in a minute."; return d;
        });
      }, function () { return { status: 0, error: "Can't reach Claude right now." }; });
  }

  // 1. name a thing, the dots draw it
  var form = $("draw"), input = $("draw-in"), go = $("draw-go"), msg = $("draw-msg");
  function ready(tries) {
    if (window.ngDots && window.ngDots.ready()) { form.hidden = false; return; }
    if (tries > 0) setTimeout(function () { ready(tries - 1); }, 400);
  }
  if (form && input && go && msg) {
    ready(12);
    var busy = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var thing = input.value.trim();
      if (busy || thing.length < 2) return;
      function done(d) {
        busy = false; go.disabled = false;
        if (d.error) { msg.textContent = d.error; return; }
        if (!d.ok || !d.paths || !window.ngDots.show(d.paths.join(" "))) { msg.textContent = "The dots can't draw that one. Try another."; return; }
        msg.textContent = d.note || ""; input.value = "";
      }
      busy = true; go.disabled = true; msg.textContent = "Thinking about " + thing;
      if (SAMPLE) {
        var t = thing.toLowerCase(), pick = /coffee|cup|mug/.test(t) ? "coffee" : /heart|love/.test(t) ? "heart" : "mountain";
        setTimeout(function () { done({ ok: true, paths: SHAPES[pick], note: "Preview: a sample " + pick + ". On the real site Claude draws what you typed." }); }, 700);
      } else call({ action: "shape", thing: thing }).then(done);
    });
  }

  // 2. why we should talk
  var card = $("talk"), tform = $("talk-form");
  if (card && tform) {
    card.hidden = false;
    var tin = $("talk-in"), tgo = $("talk-go"), tmsg = $("talk-msg"), out = $("talk-out"), send = $("talk-send"), tbusy = false;
    var to = (send.getAttribute("href") || "").split("?")[0];
    tform.addEventListener("submit", function (e) {
      e.preventDefault();
      var line = tin.value.trim();
      if (tbusy || line.length < 4) return;
      function done(d) {
        tbusy = false; tgo.disabled = false;
        if (d.error) { tmsg.textContent = d.error; return; }
        if (!d.ok) { tmsg.textContent = d.say || "Tell me what you actually do, in a line."; return; }
        tmsg.textContent = d.note || "";
        $("talk-why").textContent = d.overlap; $("talk-subj").textContent = d.subject; $("talk-body").textContent = d.body;
        send.setAttribute("href", to + "?subject=" + encodeURIComponent(d.subject) + "&body=" + encodeURIComponent(d.body));
        out.hidden = false;
      }
      tbusy = true; tgo.disabled = true; out.hidden = true; tmsg.textContent = "Reading Nick's notes";
      if (SAMPLE) {
        setTimeout(function () {
          done({ ok: true, note: "Preview: a sample answer. On the real site Claude writes this from your line.",
            overlap: "You fix bikes for a living and Nick is on a mountain bike whenever the snow is gone. He also builds his own tools for his business, which a shop owner might want to hear about.",
            subject: "Bikes, and the tools you built",
            body: "Hi Nick,\n\nI run a bike shop in Denver and found your site. You ride, and you built the software that runs your business yourself, which I've been wanting to do for the shop.\n\nCoffee or a quick call sometime?\n\n[your name]" });
        }, 900);
      } else call({ action: "talk", line: line }).then(done);
    });
  }
})();
