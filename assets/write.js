// The private writing page. Talks to a small helper that holds the keys;
// nothing secret lives in this file or anywhere on the site.
(function () {
  "use strict";
  var HELPER = "https://ozyruypvzliynmpxqaeq.supabase.co/functions/v1/write";
  var K = { token: "ng-write-token", title: "ng-write-title", text: "ng-write-text", chat: "ng-write-chat" };
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }

  var lock = $("w-lock"), app = $("w-app"), meter = $("w-meter");
  if (!lock || !app) return;
  var token = get(K.token), turns = [], busy = false, armed = false, armT = 0, saveT = 0;
  try { turns = JSON.parse(get(K.chat) || "[]"); if (!Array.isArray(turns)) turns = []; } catch (e) { turns = []; }

  function say(el, text, kind) { el.textContent = text || ""; el.className = "mono w-msg" + (el.id === "w-setup" ? " w-setup" : "") + (kind ? " " + kind : ""); }

  function call(body) {
    if (body.action !== "login") body.token = token;
    return fetch(HELPER, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.status === 401 && data.signin) { signOut("Sign in again."); }
          data.ok = res.ok; data.status = res.status;
          if (!res.ok && !data.error) data.error = "The helper did not answer (" + res.status + ").";
          return data;
        });
      }, function () { return { ok: false, status: 0, error: "Could not reach the helper. Check your connection." }; });
  }

  function showMeter(d) {
    if (typeof d.spent !== "number" || typeof d.cap !== "number") return;
    meter.hidden = false;
    meter.textContent = "$" + d.spent.toFixed(2) + " of $" + d.cap.toFixed(0) + " used this month";
  }

  function signOut(msg) {
    token = ""; set(K.token, "");
    app.hidden = true; lock.hidden = false; meter.hidden = true;
    say($("w-lock-msg"), msg || "", msg ? "bad" : "");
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
        row.appendChild(name); row.appendChild(rm); box.appendChild(row);
      });
    });
  }

  function open() {
    lock.hidden = true; app.hidden = false;
    $("w-title").value = get(K.title); $("w-text").value = get(K.text);
    count(); drawChat();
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
    call({ action: "login", password: pass.value }).then(function (d) {
      pass.value = "";
      if (!d.ok) { say(msg, d.error, "bad"); return; }
      token = d.token; set(K.token, token); say(msg, ""); open();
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
  $("w-signout").addEventListener("click", function () { signOut(""); });

  ["w-title", "w-text"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      count(); $("w-saved").textContent = ""; clearTimeout(saveT); saveT = setTimeout(saveDraft, 600);
    });
  });

  function publish(replace) {
    var btn = $("w-publish"), msg = $("w-pub-msg");
    btn.disabled = true; btn.textContent = "Publishing";
    call({ action: "publish", title: $("w-title").value, text: $("w-text").value, replace: replace === true }).then(function (d) {
      btn.disabled = false; btn.textContent = "Publish"; armed = false;
      if (d.status === 409 && d.exists) {
        say(msg, d.error + " Press Publish twice more to replace it.", "bad");
        btn.dataset.replace = "1"; return;
      }
      btn.dataset.replace = "";
      if (!d.ok) { say(msg, d.error, "bad"); return; }
      msg.className = "mono w-msg good"; msg.textContent = "It's up. Live in about a minute at ";
      var a = document.createElement("a"); a.href = d.url; a.textContent = d.url.replace("https://", ""); msg.appendChild(a);
      if (d.note) msg.appendChild(document.createTextNode(" " + d.note));
      $("w-title").value = ""; $("w-text").value = ""; saveDraft(); $("w-saved").textContent = ""; count();
      showMeter(d); loadPosts();
    });
  }

  $("w-publish").addEventListener("click", function () {
    var btn = $("w-publish");
    if (!armed) {
      armed = true; btn.textContent = "Really publish?";
      clearTimeout(armT); armT = setTimeout(function () { armed = false; btn.textContent = "Publish"; }, 4000);
      return;
    }
    clearTimeout(armT); publish(btn.dataset.replace === "1");
  });

  if (token) open();
})();
