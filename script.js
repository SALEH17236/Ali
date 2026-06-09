(function () {
  "use strict";
 
  /* =========================================================
     ✏️ الإعدادات — عدّلها أنت
     - kickSlug: اسم قناتك في Kick (نفس اللي في الرابط kick.com/الاسم)
     - followersEndpoint: رابط الوسيط اللي يجيب عدد المتابعين.
         اتركه فاضي "" = يبقى الرقم اليدوي اللي في الـ HTML.
         حطّ رابط الـ Worker = يصير عدد المتابعين حقيقي وتلقائي.
         مثال: "https://kick-followers.YOURNAME.workers.dev"
     ========================================================= */
  const CONFIG = {
    kickSlug: "ii3li",
    followersEndpoint: "https://white-hill-1492.mosakroe100.workers.dev"
  };
 
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 
  /* ----- سنة الفوتر ----- */
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
 
  /* ----- شاشة الدخول ----- */
  const intro = document.getElementById("intro");
  function endIntro() {
    if (!intro) return;
    intro.classList.add("is-done");
    document.body.style.overflow = "";
    setTimeout(() => intro.remove(), 1100);
  }
  if (intro) {
    document.body.style.overflow = "hidden";
    const wait = reduceMotion ? 200 : 1900;
    window.addEventListener("load", () => setTimeout(endIntro, wait));
    // أمان: لو ما اشتغل load
    setTimeout(endIntro, wait + 1500);
  }
 
  /* ----- ثبات الشريط العلوي عند السكرول ----- */
  const nav = document.getElementById("nav");
  function onScroll() {
    if (!nav) return;
    nav.classList.toggle("is-stuck", window.scrollY > 40);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
 
  /* ----- ريفيل عند السكرول ----- */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = parseInt(entry.target.dataset.delay || "0", 10) * 90;
            setTimeout(() => entry.target.classList.add("is-in"), delay);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }
 
  /* ----- عدّاد الأرقام في النبذة ----- */
  const counters = Array.from(document.querySelectorAll(".stat__num"));
  function animateCount(el) {
    if (el.dataset.locked === "1") return; // رقم حقيقي وصل، لا تعيد كتابته
    const target = parseInt(el.dataset.count || "0", 10);
    if (reduceMotion) { el.textContent = target; return; }
    const dur = 1400;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.floor(eased * target);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target;
    }
    requestAnimationFrame(tick);
  }
  if ("IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            cio.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => cio.observe(el));
  } else {
    counters.forEach((el) => (el.textContent = el.dataset.count));
  }
 
  /* ----- أزرار مغناطيسية (هوفر) ----- */
  if (!reduceMotion && window.matchMedia("(pointer:fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.18}px, ${y * 0.28}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "";
      });
    });
  }
 
  /* ----- سكرول ناعم لروابط القائمة ----- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  });
 
  /* ----- إحصائيات حقيقية من Kick (متابعين + ساعات بث، عبر الوسيط) ----- */
  function formatCount(n) {
    if (n >= 1e6) return { num: (n / 1e6).toFixed(1).replace(/\.0$/, ""), suf: "M" };
    if (n >= 1e3) return { num: (n / 1e3).toFixed(1).replace(/\.0$/, ""), suf: "K" };
    return { num: String(n), suf: "" };
  }
  function setStat(name, num, suf) {
    const stat = document.querySelector('[data-stat="' + name + '"]');
    if (!stat) return;
    const numEl = stat.querySelector(".stat__num");
    const plusEl = stat.querySelector(".stat__plus");
    if (numEl) { numEl.dataset.locked = "1"; numEl.textContent = num; }
    if (plusEl && suf != null) plusEl.textContent = suf;
  }
  async function loadStats() {
    if (!CONFIG.followersEndpoint) return; // ما فيه وسيط = تبقى الأرقام اليدوية
    try {
      const url = CONFIG.followersEndpoint + "?slug=" + encodeURIComponent(CONFIG.kickSlug);
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
 
      // المتابعون — الرقم الدقيق (مثلاً 2,047)
      if (typeof data.followers === "number") {
        setStat("followers", data.followers.toLocaleString("en-US"), "");
        const hf = document.getElementById("heroFollowers");
        if (hf) hf.textContent = data.followers.toLocaleString("en-US");
      }
      // ساعات البث (نبقي علامة + كما هي)
      if (typeof data.hours === "number") {
        const h = data.hours >= 1000
          ? { num: (data.hours / 1000).toFixed(1).replace(/\.0$/, ""), suf: "K+" }
          : { num: String(data.hours), suf: "+" };
        setStat("hours", h.num, h.suf);
      }
    } catch (err) {
      /* فشل الجلب = تبقى الأرقام اليدوية بدون ما ينكسر شي */
      console.warn("تعذّر جلب الإحصائيات:", err);
    }
  }
  loadStats();
 
  /* ----- تبديل اللغة (عربي/إنجليزي) مع أنيميشن تحوّل ----- */
  const langToggle = document.getElementById("langToggle");
  const wipe = document.getElementById("langWipe");
  const i18nEls = Array.from(document.querySelectorAll("[data-ar],[data-en]"));
  const year = new Date().getFullYear();
  let currentLang = document.documentElement.lang === "en" ? "en" : "ar";
  let switching = false;
 
  function applyLang(lang) {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    i18nEls.forEach((el) => {
      const val = el.dataset[lang];
      if (val == null) return;
      el.textContent = val.indexOf("{y}") !== -1 ? val.replace("{y}", year) : val;
    });
    if (langToggle) {
      langToggle.textContent = lang === "ar" ? "EN" : "ع";
      langToggle.setAttribute("aria-label", lang === "ar" ? "Switch to English" : "التبديل إلى العربية");
    }
    currentLang = lang;
  }
 
  // ضبط أولي (يدمج السنة في نص الحقوق)
  applyLang(currentLang);
 
  function switchLang() {
    if (switching) return;
    switching = true;
    const next = currentLang === "ar" ? "en" : "ar";
 
    if (reduceMotion || !wipe) {
      applyLang(next);
      switching = false;
      return;
    }
 
    // شغّل موجة التحوّل
    wipe.classList.remove("run");
    void wipe.offsetWidth; // إعادة تشغيل الأنيميشن
    wipe.classList.add("run");
    document.body.classList.add("lang-switching");
    setTimeout(() => document.body.classList.add("dim"), 20);
 
    // بدّل النصوص عند تغطية الشاشة (منتصف الموجة)
    setTimeout(() => {
      applyLang(next);
      document.body.classList.remove("dim");
    }, 340);
 
    // نظّف بعد انتهاء الموجة
    setTimeout(() => {
      document.body.classList.remove("lang-switching");
      switching = false;
    }, 820);
  }
 
  if (langToggle) langToggle.addEventListener("click", switchLang);
})();