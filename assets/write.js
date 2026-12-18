// The private writing page. Talks to a small helper that holds the keys;
// nothing secret lives in this file or anywhere on the site.
(function () {
  "use strict";
  var A = window.ngAdmin;
  var K = { title: "ng-write-title", text: "ng-write-text", chat: "ng-write-chat", edit: "ng-write-edit" };
  var PALS = [["", "Pine", "#2FE083"], ["midnight", "Midnight", "#6EB4FF"], ["alpine", "Alpine", "#6FE3F0"], ["ember", "Ember", "#FF9248"], ["dusk", "Dusk", "#FF7AB8"]];
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }

  var lock = $("w-lock"), app = $("w-app"), meter = $("w-meter");
  if (!lock || !app || !A) return;
  var editing = get(K.edit), turns = [], busy = false, armed = false, armT = 0, saveT = 0;
  try { turns = JSON.parse(get(K.chat) || "[]"); if (!Array.isArray(turns)) turns = []; } catch (e) { turns = []; }

  function say(el, text, kind) { el.textContent = text || ""; el.className = "mono w-msg" + (el.id === "w-setup" ? " w-setup" : "") + (kind ? " " + kind : ""); }

  function call(body) {
    return A.call(body).then(function (d) {
      if (d.status === 401 && d.signin) signedOut(d.error === "Sign in again." && !A.signedIn() ? "Sign in again." : d.error);
      return d;
    });
  }

  function showMeter(d) {
    if (typeof d.spent !== "number" || typeof d.cap !== "number") return;
    meter.hidden = false;
    meter.textContent = "$" + d.spent.toFixed(2) + " of $" + d.cap.toFixed(0) + " used this month";
  }

  function signedOut(msg) {
    app.hidden = true; lock.hidden = false; meter.hidden = true; $("w-h1").textContent = "Sign in";
    say($("w-lock-msg"), msg || "", msg ? "bad" : "");
  }

  function setMode() {
    $("w-mode").textContent = editing ? "Editing " + editing.replace(/^_posts\/|\.md$/g, "") : "New post";
    $("w-cancel").hidden = !editing;
    $("w-publish").textContent = editing ? "Save changes" : "Publish";
  }

  function startEdit(path) {
    say($("w-pub-msg"), "Loading the post");
    call({ action: "get", path: path }).then(function (d) {
      if (!d.ok) { say($("w-pub-msg"), d.error, "bad"); return; }
      editing = d.path; set(K.edit, editing);
      $("w-title").value = d.title; $("w-text").value = d.text; saveDraft(); count(); setMode(); say($("w-pub-msg"), "");
      $("w-text").focus();
    });
  }

  function stopEdit() {
    editing = ""; set(K.edit, ""); $("w-title").value = ""; $("w-text").value = ""; saveDraft(); $("w-saved").textContent = ""; count(); setMode();
  }

  function drawPals() {
    var box = $("w-pals"), cur = document.documentElement.getAttribute("data-pal") || "";
    box.textContent = "";
    PALS.forEach(function (p) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-pressed", String(p[0] === cur));
      var dot = document.createElement("i"); dot.style.background = p[2];
      b.appendChild(dot); b.appendChild(document.createTextNode(p[1]));
      b.addEventListener("click", function () {
        if (p[0]) document.documentElement.setAttribute("data-pal", p[0]); else document.documentElement.removeAttribute("data-pal");
        drawPals(); $("w-pal-msg").textContent = "Saving";
        call({ action: "palette", palette: p[0] }).then(function (d) {
          $("w-pal-msg").textContent = d.ok ? (d.same ? "Already the site's colors" : "Saved. Everyone sees it in about a minute.") : d.error;
        });
      });
      box.appendChild(b);
    });
  }

  function bubble(role, text, wait) {
    var p = document.createElement("p");
    p.className = (role === "user" ? "me" : "ai") + (wait ? " wait" : "");
    p.textContent = text;
    var log = $("w-log"); log.appendChild(p); log.scrollTop = log.scrollHeight;
    return p;
  }

  function drawChat() {
    var log = $("w-log"); log.textContent = "";
    turns.forEach(function (t) { bubble(t.role, t.content); });
  }

  function count() {
    var words = ($("w-text").value.trim().match(/\S+/g) || []).length;
    $("w-count").textContent = words + (words === 1 ? " word" : " words");
  }

  function saveDraft() {
    set(K.title, $("w-title").value); set(K.text, $("w-text").value);
    $("w-saved").textContent = "Saved on this device";
  }

  function loadPosts() {
    var box = $("w-posts");
    call({ action: "posts" }).then(function (d) {
      box.textContent = "";
      if (!d.ok) { box.textContent = d.error; return; }
      if (!d.posts.length) { box.textContent = "Nothing yet."; return; }
      d.posts.forEach(function (post) {
        var row = document.createElement("div"); row.className = "it";
        var name = document.createElement("span"); name.textContent = post.name.replace(/\.md$/, "");
        var rm = document.createElement("button"); rm.type = "button"; rm.className = "w-link"; rm.textContent = "Take down";
        rm.addEventListener("click", function () {
          if (rm.dataset.sure !== "1") { rm.dataset.sure = "1"; rm.textContent = "Really take it down?"; setTimeout(function () { rm.dataset.sure = ""; rm.textContent = "Take down"; }, 4000); return; }
          rm.disabled = true; rm.textContent = "Taking it down";
          call({ action: "remove", path: post.path }).then(function (r) { if (r.ok) row.remove(); else { rm.disabled = false; rm.textContent = r.error; } });
        });
        var ed = document.createElement("button"); ed.type = "button"; ed.className = "w-link"; ed.textContent = "Edit";
        ed.addEventListener("click", function () { startEdit(post.path); window.scrollTo(0, 0); });
        var acts = document.createElement("span"); acts.className = "acts"; acts.appendChild(ed); acts.appendChild(rm);
        row.appendChild(name); row.appendChild(acts); box.appendChild(row);
      });
    });
  }

  function open() {
    lock.hidden = true; app.hidden = false; $("w-h1").textContent = "Write";
    setMode(); drawPals();
    var want = "";
    try { want = new URLSearchParams(location.search).get("edit") || ""; } catch (e) {}
    if (want) { try { history.replaceState(null, "", location.pathname); } catch (e) {} }
    $("w-title").value = get(K.title); $("w-text").value = get(K.text);
    count(); drawChat();
    if (want && want !== editing) startEdit(want);
    call({ action: "status" }).then(function (d) {
      if (!d.ok) return;
      showMeter(d);
      var missing = [];
      if (!d.claude) missing.push("the Claude API key");
      if (!d.github) missing.push("the GitHub token");
      var setup = $("w-setup");
      setup.hidden = !missing.length;
      if (missing.length) say(setup, "Still to set up: " + missing.join(" and ") + ".", "bad");
      if (d.github) loadPosts(); else $("w-posts").textContent = "Shows up once the GitHub token is set.";
    });
  }

  $("w-login").addEventListener("submit", function (e) {
    e.preventDefault();
    var pass = $("w-pass"), msg = $("w-lock-msg");
    say(msg, "Checking");
    A.signIn($("w-email").value.trim(), pass.value).then(function (d) {
      pass.value = "";
      if (!d.ok) { say(msg, d.error, "bad"); return; }
      // Reload so the signed-in controls appear everywhere on the page.
      location.reload();
    });
  });

  $("w-ask").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("w-q"), text = q.value.trim();
    if (!text || busy) return;
    busy = true; $("w-send").disabled = true;
    turns.push({ role: "user", content: text }); bubble("user", text); q.value = "";
    var wait = bubble("assistant", "Thinking", true);
    var body = { action: "chat", messages: turns.slice(-30) };
    if ($("w-share").checked) { body.draft = $("w-text").value; body.title = $("w-title").value; }
    call(body).then(function (d) {
      busy = false; $("w-send").disabled = false;
      if (!d.ok) { wait.textContent = d.error; turns.pop(); q.value = text; if (d.spent) showMeter(d); return; }
      wait.className = "ai"; wait.textContent = d.text;
      turns.push({ role: "assistant", content: d.text }); set(K.chat, JSON.stringify(turns.slice(-40)));
      showMeter(d); $("w-share").checked = false;
    });
  });
  $("w-q").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $("w-send").click(); }
  });

  $("w-newchat").addEventListener("click", function () { turns = []; set(K.chat, ""); drawChat(); });
  $("w-cancel").addEventListener("click", stopEdit);

  ["w-title", "w-text"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      count(); $("w-saved").textContent = ""; clearTimeout(saveT); saveT = setTimeout(saveDraft, 600);
    });
  });

  function publish(replace) {
    var btn = $("w-publish"), msg = $("w-pub-msg");
    btn.disabled = true; btn.textContent = editing ? "Saving" : "Publishing";
    call({ action: "publish", title: $("w-title").value, text: $("w-text").value, replace: replace === true, path: editing }).then(function (d) {
      btn.disabled = false; armed = false; setMode();
      if (d.status === 409 && d.exists) {
        say(msg, d.error + " Press Publish twice more to replace it.", "bad");
        btn.dataset.replace = "1"; return;
      }
      btn.dataset.replace = "";
      if (!d.ok) { say(msg, d.error, "bad"); return; }
      msg.className = "mono w-msg good"; msg.textContent = (d.edited ? "Saved." : "It's up.") + " Live in about a minute at ";
      var a = document.createElement("a"); a.href = d.url; a.textContent = d.url.replace("https://", ""); msg.appendChild(a);
      if (d.note) msg.appendChild(document.createTextNode(" " + d.note));
      stopEdit();
      showMeter(d); loadPosts();
    });
  }

  $("w-publish").addEventListener("click", function () {
    var btn = $("w-publish");
    if (!armed) {
      armed = true; btn.textContent = editing ? "Really save?" : "Really publish?";
      clearTimeout(armT); armT = setTimeout(function () { armed = false; setMode(); }, 4000);
      return;
    }
    clearTimeout(armT); publish(btn.dataset.replace === "1");
  });

  if (A.signedIn()) open();
})();
