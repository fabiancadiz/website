/* OneSPIN site: hero photo rotation, mobile menu, folding older news, photo viewer. No libraries. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- menu: built from the sections (each <section data-nav> with an <h2>) if empty ----
  var nav = document.getElementById("site-nav");
  if (nav && !nav.children.length) {
    document.querySelectorAll("section[data-nav][id]").forEach(function (s) {
      var h = s.querySelector("h2");
      if (!h) return;
      var a = document.createElement("a");
      a.href = "#" + s.id; a.textContent = h.textContent.trim();
      nav.appendChild(a);
    });
  }
  var toggle = document.querySelector(".nav-toggle");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }
  // highlight the section being read
  if (nav && "IntersectionObserver" in window) {
    var links = {};
    nav.querySelectorAll("a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && links[en.target.id]) {
          nav.querySelectorAll("a").forEach(function (a) { a.classList.remove("is-current"); });
          links[en.target.id].classList.add("is-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("section[data-nav][id]").forEach(function (s) { io.observe(s); });
  }

  // the spin mark stands still for people who turned animations off
  var mark = document.querySelector(".spin-mark");
  if (mark && reduce && mark.pauseAnimations) mark.pauseAnimations();

  // ---- hero photos: cross-fade every 8 s ----
  var slides = document.querySelector(".hero-slides");
  if (slides) {
    var imgs = slides.querySelectorAll("img");
    if (imgs.length > 1 && !reduce) {
      var i = 0;
      slides.classList.add("is-live");
      imgs[0].classList.add("is-active");
      setInterval(function () {
        imgs[i].classList.remove("is-active");
        i = (i + 1) % imgs.length;
        imgs[i].classList.add("is-active");
      }, 8000);
    }
  }

  // ---- news: show the 10 most recent items, fold the rest ----
  var news = document.querySelector(".news");
  if (news) {
    var SHOW = 10, n = 0, folded = 0;
    Array.prototype.forEach.call(news.children, function (li) {
      if (li.classList.contains("news-item")) { n++; if (n > SHOW) { li.classList.add("is-old"); folded++; } }
      else if (n >= SHOW) li.classList.add("is-old"); // year titles after the cut
    });
    if (folded) {
      news.classList.add("is-folded");
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn btn-ghost news-more";
      b.textContent = "Show earlier news (" + folded + ")";
      b.addEventListener("click", function () {
        var f = news.classList.toggle("is-folded");
        b.textContent = f ? "Show earlier news (" + folded + ")" : "Show fewer news";
      });
      news.after(b);
    }
  }

  // ---- photo viewer: gallery pictures and links to pictures/videos in the news ----
  var box = document.createElement("div");
  box.className = "lightbox";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.innerHTML = '<button class="lb-close" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous">‹</button><button class="lb-next" aria-label="Next">›</button><div class="lb-media"></div><p></p>';
  document.body.appendChild(box);
  var media = box.querySelector(".lb-media"), cap = box.querySelector("p"), set = [], at = 0, opener = null;

  function show(k) {
    at = (k + set.length) % set.length;
    var it = set[at];
    media.innerHTML = "";
    var el = document.createElement(/\.(mp4|webm|mov|m4v)$/i.test(it.src) ? "video" : "img");
    el.src = it.src;
    if (el.tagName === "VIDEO") { el.controls = true; el.autoplay = true; } else el.alt = it.cap || "";
    media.appendChild(el);
    cap.textContent = it.cap || "";
    box.querySelector(".lb-prev").style.display = box.querySelector(".lb-next").style.display = set.length > 1 ? "" : "none";
  }
  function open(list, k, from) { set = list; opener = from; show(k); box.classList.add("is-open"); box.querySelector(".lb-close").focus(); }
  function close() { box.classList.remove("is-open"); media.innerHTML = ""; if (opener) opener.focus(); }
  box.querySelector(".lb-close").onclick = close;
  box.querySelector(".lb-prev").onclick = function () { show(at - 1); };
  box.querySelector(".lb-next").onclick = function () { show(at + 1); };
  box.addEventListener("click", function (e) { if (e.target === box) close(); });
  document.addEventListener("keydown", function (e) {
    if (!box.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });

  document.querySelectorAll(".gallery").forEach(function (g) {
    var figs = Array.prototype.filter.call(g.querySelectorAll("figure"), function (f) { return f.querySelector("img"); });
    var list = figs.map(function (f) {
      var c = f.querySelector("figcaption");
      return { src: f.querySelector("img").getAttribute("src"), cap: c ? c.textContent.trim() : "" };
    });
    figs.forEach(function (f, k) {
      var img = f.querySelector("img");
      img.tabIndex = 0;
      img.addEventListener("click", function () { open(list, k, img); });
      img.addEventListener("keydown", function (e) { if (e.key === "Enter") open(list, k, img); });
    });
  });
  document.querySelectorAll(".news-text a, .wide a").forEach(function (a) {
    var href = a.getAttribute("href") || "";
    if (!/\.(jpe?g|png|gif|webp|mp4|webm|mov)$/i.test(href) || /^https?:/i.test(href)) return;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var item = a.closest(".news-item"), t = item ? item.querySelector(".news-text") : null;
      open([{ src: href, cap: t ? t.textContent.trim() : "" }], 0, a);
    });
  });
})();
