// Owner sign-in. Loaded on every page; does nothing visible unless Nick is signed in.
// The key below is the public (publishable) one. No secret lives in this file.
(function () {
  "use strict";
  var SB = "https://ozyruypvzliynmpxqaeq.supabase.co";
  var PUB = "sb_publishable_BylKZVV9mIxJrXrFRfpnoA_1p28oReT";
  var KEY = "ng-admin";
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function write(s) { try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {} }
  function keep(d) { var s = { access: d.access_token, refresh: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000 }; write(s); return s; }

  function auth(path, body, bearer) {
    var headers = { "Content-Type": "application/json", "apikey": PUB };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    return fetch(SB + "/auth/v1/" + path, { method: "POST", headers: headers, body: JSON.stringify(body || {}) })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (d) { d.ok = res.ok; d.status = res.status; return d; }); },
            function () { return { ok: false, status: 0 }; });
  }

  var refreshing = null;
  // A fresh access token, or "" when signed out.
  function token() {
    var s = read();
    if (!s || !s.access) return Promise.resolve("");
    if (s.exp - Date.now() > 60000) return Promise.resolve(s.access);
    if (!refreshing) {
      refreshing = auth("token?grant_type=refresh_token", { refresh_token: s.refresh }).then(function (d) {
        refreshing = null;
        if (d.ok && d.access_token) return keep(d).access;
        if (d.status === 0) return s.access;      // offline: keep the session, the call will fail on its own
        write(null); return "";
      });
    }
    return refreshing;
  }

  function signIn(email, password) {
    return auth("token?grant_type=password", { email: email, password: password }).then(function (d) {
      if (d.ok && d.access_token) { keep(d); return { ok: true }; }
      return { ok: false, error: d.status === 0 ? "Could not reach the sign-in service." : d.status === 429 ? "Too many tries. Wait a bit." : "Wrong email or password." };
    });
  }

  function signOut() {
    var s = read(); write(null);
    if (s && s.access) auth("logout?scope=local", {}, s.access);
  }

  function call(body) {
    return token().then(function (t) {
      body.token = t;
      return fetch(SB + "/functions/v1/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (d) {
            d.ok = res.ok; d.status = res.status;
            if (res.status === 401 && d.signin) write(null);
            if (!res.ok && !d.error) d.error = "The helper did not answer (" + res.status + ").";
            return d;
          });
        }, function () { return { ok: false, status: 0, error: "Could not reach the helper. Check your connection." }; });
    });
  }

  window.ngAdmin = { signedIn: function () { var s = read(); return !!(s && s.access); }, signIn: signIn, signOut: signOut, call: call, token: token };

  // Everything below only shows for the signed-in owner.
  if (!window.ngAdmin.signedIn()) return;
  var root = document.querySelector('.tabs a[href]');
  var base = root ? root.getAttribute("href") : "/";
  var here = location.pathname;

  var tabs = document.querySelector(".tabs");
  if (tabs) {
    var w = document.createElement("a"); w.href = base + "write/"; w.textContent = "Write";
    if (here.indexOf("/write/") !== -1) w.setAttribute("aria-current", "page");
    tabs.appendChild(w);
    var l = document.createElement("a"); l.href = base + "lab/"; l.textContent = "Lab";
    if (here.indexOf("/lab/") !== -1) l.setAttribute("aria-current", "page");
    tabs.appendChild(l);
  }
  var foot = document.getElementById("adm-foot");
  if (foot) {
    foot.textContent = "Sign out"; foot.href = "#";
    foot.addEventListener("click", function (e) { e.preventDefault(); signOut(); location.href = base; });
  }

  function link(text, href) { var a = document.createElement("a"); a.textContent = text; a.href = href; return a; }

  var post = document.querySelector("article.post[data-path]");
  if (post && /^_posts\//.test(post.getAttribute("data-path"))) {
    var path = post.getAttribute("data-path");
    var bar = document.createElement("div"); bar.className = "adm-bar";
    bar.appendChild(link("Edit this post", base + "write/?edit=" + encodeURIComponent(path)));
    var rm = document.createElement("button"); rm.type = "button"; rm.textContent = "Take it down";
    rm.addEventListener("click", function () {
      if (rm.getAttribute("data-sure") !== "1") {
        rm.setAttribute("data-sure", "1"); rm.textContent = "Really take it down?";
        setTimeout(function () { rm.setAttribute("data-sure", ""); rm.textContent = "Take it down"; }, 4000); return;
      }
      rm.disabled = true; rm.textContent = "Taking it down";
      call({ action: "remove", path: path }).then(function (d) {
        if (d.ok) { rm.textContent = "Gone. The page disappears in about a minute."; }
        else { rm.disabled = false; rm.textContent = d.error; }
      });
    });
    bar.appendChild(rm);
    var meta = post.querySelector(".meta");
    post.insertBefore(bar, meta ? meta.nextSibling : post.firstChild);
  }

  var notes = document.getElementById("notes-head");
  if (notes) {
    var nb = document.createElement("div"); nb.className = "adm-bar"; nb.style.paddingLeft = "clamp(8px,1vw,14px)";
    nb.appendChild(link("New post", base + "write/"));
    notes.parentNode.insertBefore(nb, notes.nextSibling);
  }
})();
