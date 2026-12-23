(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Kaydırınca menü okunur kalır */
  var top = document.querySelector(".top"), kay = function () { top.classList.toggle("kay", scrollY > 40); };
  addEventListener("scroll", kay, { passive: true }); kay();

  /* Görsel büyütme */
  var links = $$(".ph");
  if (links.length) {
    var lb = document.createElement("div");
    lb.className = "lb" + (document.querySelector(".models") ? " models-lb" : ""); lb.hidden = true;
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Büyük görsel");
    lb.innerHTML = '<button class="x" aria-label="Kapat">×</button><button class="p" aria-label="Önceki">‹</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure><button class="n" aria-label="Sonraki">›</button>';
    document.body.appendChild(lb);
    var im = lb.querySelector("img"), cap = lb.querySelector("figcaption"), cur = [], i = 0, from = null, sx = null;
    var show = function () {
      var t = cur[i].querySelector("img").alt;
      im.src = cur[i].href; im.alt = t;
      cap.textContent = t + (cur.length > 1 ? " (" + (i + 1) + " / " + cur.length + ")" : "");
    };
    var close = function () { lb.hidden = true; im.removeAttribute("src"); document.body.style.overflow = ""; if (from) from.focus(); };
    var step = function (d) { i = (i + d + cur.length) % cur.length; show(); };
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        cur = links.filter(function (l) { return !l.hidden; });
        i = cur.indexOf(a); from = a; show();
        lb.hidden = false; document.body.style.overflow = "hidden"; lb.querySelector(".x").focus();
      });
    });
    lb.querySelector(".x").onclick = close;
    lb.querySelector(".p").onclick = function () { step(-1); };
    lb.querySelector(".n").onclick = function () { step(1); };
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    lb.addEventListener("touchstart", function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var d = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(d) > 45) step(d < 0 ? 1 : -1);
    });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "Tab") {
        var b = $$("button", lb), k = b.indexOf(document.activeElement);
        e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    });
  }

  var press = function (all, on) { all.forEach(function (b) { b.setAttribute("aria-pressed", b === on ? "true" : "false"); }); };

  /* Model listesi filtresi */
  $$(".filter").forEach(function (f) {
    var items = $$(".ph", document.getElementById(f.dataset.for)), btns = $$("button", f);
    btns.forEach(function (b) {
      b.onclick = function () {
        press(btns, b);
        items.forEach(function (a) { a.hidden = !!b.dataset.k && a.dataset.k !== b.dataset.k; });
      };
    });
  });

  /* Döndürülebilir model: tek görselde 24 kare */
  $$(".spin").forEach(function (s) {
    var N = 24, COLS = 6, cv = s.querySelector("canvas"), cx = cv.getContext("2d"), btns = $$("button", s),
      cache = {}, img = null, pos = 0, x0 = null, p0 = 0, raf = 0, touched = false, want = "";
    var draw = function () {
      if (!img) return;
      var f = ((Math.round(pos) % N) + N) % N, w = img.naturalWidth / COLS, h = img.naturalHeight / (N / COLS);
      cx.clearRect(0, 0, cv.width, cv.height);
      cx.drawImage(img, (f % COLS) * w, Math.floor(f / COLS) * h, w, h, 0, 0, cv.width, cv.height);
    };
    var stop = function () { touched = true; cancelAnimationFrame(raf); s.classList.add("used"); };
    var turn = function () { /* ilk görünüşte tek, yavaş bir tur */
      if (calm || touched) return;
      var t0 = null;
      raf = requestAnimationFrame(function go(t) {
        if (t0 === null) t0 = t;
        var k = Math.min((t - t0) / 5000, 1);
        pos = N * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); draw();
        if (k < 1) raf = requestAnimationFrame(go); else pos = 0;
      });
    };
    var load = function (b, first) {
      var src = b.dataset.src; want = src;
      press(btns, b); cv.setAttribute("aria-label", b.textContent + ": sürükleyerek ya da ok tuşlarıyla döndürün");
      var ready = function () { if (want !== src) return; img = cache[src]; pos = 0; s.classList.remove("wait"); cv.style.background = "none"; draw(); if (first) turn(); };
      if (cache[src] && cache[src].complete) return ready();
      if (!first) s.classList.add("wait");
      var n = cache[src] = new Image();
      n.onload = ready;
      n.onerror = function () { delete cache[src]; };
      n.src = src;
    };
    btns.forEach(function (b) { b.onclick = function () { stop(); load(b); }; });
    cv.addEventListener("pointerdown", function (e) { stop(); x0 = e.clientX; p0 = pos; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", function (e) { if (x0 === null) return; pos = p0 + (e.clientX - x0) / cv.clientWidth * N * 1.2; draw(); });
    ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { x0 = null; }); });
    cv.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
      if (d) { e.preventDefault(); stop(); pos = Math.round(pos) + d; draw(); }
    });
    new IntersectionObserver(function (en, o) {
      if (en[0].isIntersecting) { o.disconnect(); if (!want) load(btns[0], true); }
    }, { rootMargin: "200px" }).observe(s);
  });

  /* Eski / yeni arayüz sürgüsü */
  $$(".cmp").forEach(function (c) {
    var box = c.querySelector(".cmp-box"), r = c.querySelector("input"), im2 = $$("img", box), btns = $$("button", c), on = false;
    var set = function (v) { v = Math.max(0, Math.min(100, v)); r.value = v; box.style.setProperty("--p", v + "%"); };
    var at = function (e) { var b = box.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100); };
    r.addEventListener("input", function () { set(+r.value); });
    box.addEventListener("pointerdown", function (e) { on = true; box.setPointerCapture(e.pointerId); at(e); });
    box.addEventListener("pointermove", function (e) { if (on) at(e); });
    ["pointerup", "pointercancel"].forEach(function (n) { box.addEventListener(n, function () { on = false; }); });
    btns.forEach(function (b) {
      b.onclick = function () {
        press(btns, b); im2[0].src = b.dataset.yeni; im2[1].src = b.dataset.eski;
        im2[0].alt = b.textContent + ", yeni tasarım"; im2[1].alt = b.textContent + ", eski arayüz"; set(50);
      };
    });
  });

  /* Teaser bölümleri */
  $$(".chap").forEach(function (c) {
    var v = document.getElementById(c.dataset.for), btns = $$("button", c);
    btns.forEach(function (b) { b.onclick = function () {
      var go = function () { v.currentTime = +b.dataset.t; };
      if (v.readyState) go(); else { v.addEventListener("loadedmetadata", go, { once: true }); if (v.preload !== "auto") { v.preload = "auto"; v.load(); } }
      v.play().catch(function () {});
    }; });
    v.addEventListener("timeupdate", function () {
      var on = null;
      btns.forEach(function (b) { if (v.currentTime >= +b.dataset.t - .1) on = b; });
      press(btns, on);
    });
    var h = /^#(\w+)=([\d.]+)$/.exec(location.hash); /* ana sayfadaki karelerden gelince o bölümden başlar */
    if (h && v.id === (h[1] === "t" ? "gk" : "v-" + h[1])) { var gb = btns.filter(function (b) { return b.dataset.t === h[2]; })[0]; if (gb) {
      var kay = function () { v.scrollIntoView({ block: "center", behavior: "instant" }); };
      kay(); addEventListener("load", kay, { once: true }); gb.click();
    } }
  });

  /* Girişteki karakterler fareye, telefonda dokunulan yere bakar */
  var dizi = document.querySelector(".dizi");
  if (dizi && !calm) addEventListener("load", function () {
    var ag = navigator.connection || {}, yavas = /2g|3g/.test(ag.effectiveType || ""), basla = false;
    var dik = matchMedia("(max-width:640px)"), sahne = dizi.closest(".sahne"), raf = 0, son = 0, gorunur = true, ms = [];
    var ciz = function (m) {
      var f = Math.round((m.pos + 1) / 2 * (m.N - 1));
      if (f === m.f) return;
      m.f = f; m.x.clearRect(0, 0, m.w, m.h);
      m.x.drawImage(m.n, (f % m.C) * m.w, Math.floor(f / m.C) * m.h, m.w, m.h, 0, 0, m.w, m.h);
    };
    var tick = function () {
      raf = 0; var moving = false;
      ms.forEach(function (m) {
        if (!m.hazir) return;
        var d = m.want - m.pos; m.pos += d * (.07 + .014 * m.k);
        if (Math.abs(d) > .012) moving = true; else m.pos = m.want;
        ciz(m);
      });
      if (moving) wake();
    };
    var wake = function () { if (!raf) raf = requestAnimationFrame(tick); };
    var hedef = function (m, x) {
      var r = m.a.getBoundingClientRect();
      m.want = Math.max(-1, Math.min(1, (x - r.left - r.width / 2) / (innerWidth * .42)));
    };
    var kur = function () {
      var e = dik.matches ? 1 : 0, sec = function (a, n) { return +a.dataset[n].split(",")[e]; };
      ms.forEach(function (m) { m.eski = true; m.a.classList.remove("hazir"); if (m.hazir) m.a.removeChild(m.c); });
      ms = $$("a", dizi).map(function (a, k) {
        var m = { a: a, k: k, pos: 0, want: 0, f: -1, hazir: false, N: sec(a, "n"), C: sec(a, "c"), n: new Image(), c: document.createElement("canvas") };
        m.n.onload = function () {
          (m.n.decode ? m.n.decode() : Promise.resolve()).catch(function () {}).then(function () {
            if (m.eski) return;
            m.w = m.n.naturalWidth / m.C; m.h = m.n.naturalHeight / Math.ceil(m.N / m.C);
            m.c.width = m.w; m.c.height = m.h; m.x = m.c.getContext("2d");
            ciz(m); a.appendChild(m.c); a.classList.add("hazir"); m.hazir = true; wake();
          });
        };
        m.src = a.dataset.s.split(",")[e];
        m.n.onerror = function () { m.n.onerror = null; m.n.src = m.src.split(".avif")[0] + ".webp"; }; /* AVIF bilmeyen tarayıcı */
        return m;
      });
      sira();
    };
    /* Hareket kareleri ilk ekran açıldıktan sonra, sırayla iner */
    var sira = function () {
      var m = basla && ms.filter(function (m) { return !m.istendi; })[0];
      if (!m) return;
      m.istendi = true; m.n.fetchPriority = "low";
      m.n.addEventListener("load", sira); m.n.src = m.src;
    };
    var ac = function () { if (!basla) { basla = true; sira(); } };
    var bak = function (e) { ac(); son = Date.now(); ms.forEach(function (m) { hedef(m, e.clientX); }); wake(); };
    sahne.addEventListener("pointermove", bak);
    sahne.addEventListener("pointerdown", bak);
    dik.addEventListener("change", kur);
    kur();
    if (!ag.saveData) setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(ac, { timeout: 1500 }); else ac(); }, yavas ? 5000 : 900);
    new IntersectionObserver(function (e) { gorunur = e[0].isIntersecting; }).observe(sahne);
    /* Kimse kıpırdamıyorsa ara sıra etrafa göz atarlar */
    setInterval(function () {
      if (!gorunur || document.hidden || Date.now() - son < 3200) return;
      var x = Math.random() < .4 ? innerWidth / 2 : Math.random() * innerWidth, hep = Math.random() < .45, tek = Math.floor(Math.random() * ms.length);
      ms.forEach(function (m, i) { if (hep || i === tek) hedef(m, x); });
      wake();
    }, 2300);
  });

  /* 3D projeleri: üzerine gelinen projenin sahnesi açılır */
  $$(".worlds").forEach(function (w) {
    var as = $$("a", w);
    as.forEach(function (a) {
      ["pointerenter", "focus"].forEach(function (n) {
        a.addEventListener(n, function () { as.forEach(function (b) { b.classList.toggle("on", b === a); }); });
      });
    });
    $$("img[loading]", w).forEach(function (m) { new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); $$("img", w).forEach(function (x) { x.loading = "eager"; }); } }, { rootMargin: "300px" }).observe(w); });
  });

  /* Aşağıdaki videoların kapağı yaklaşınca iner */
  $$("video[data-poster]").forEach(function (v) {
    new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); v.poster = v.dataset.poster; } }, { rootMargin: "700px" }).observe(v);
  });

  /* Sessiz oyun görüntüsü yalnızca ekrandayken oynar */
  if (!calm) $$("video[data-dongu]").forEach(function (v) {
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) v.play().catch(function () {}); else v.pause(); }, { threshold: .25 }).observe(v);
  });

  /* E-postayı kopyala */
  $$("[data-copy]").forEach(function (b) {
    var t = b.textContent;
    b.onclick = function () {
      navigator.clipboard.writeText(b.dataset.copy).then(function () { b.textContent = "Kopyalandı"; },
        function () { b.textContent = "Kopyalanamadı"; }).then(function () { setTimeout(function () { b.textContent = t; }, 1800); });
    };
  });
})();
