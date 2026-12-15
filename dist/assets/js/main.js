/* Affisys Services – site behaviour. No dependencies. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var CFG = window.AFFISYS_CONFIG || {};

  /* ---------- Analytics (consent-gated) ---------- */
  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    var payload = { event: event };
    for (var k in params || {}) payload[k] = params[k];
    window.dataLayer.push(payload);
  }
  window.affisysTrack = track;

  var CONSENT_KEY = "affisys_consent_v1";
  function getConsent() { try { return JSON.parse(localStorage.getItem(CONSENT_KEY)); } catch (e) { return null; } }
  function setConsent(c) { try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {} applyConsent(c); }
  var gtmLoaded = false;
  function applyConsent(c) {
    if (!c || !c.analytics || gtmLoaded || !CFG.gtmId) return;
    gtmLoaded = true;
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(CFG.gtmId);
    document.head.appendChild(s);
  }

  var banner = document.getElementById("cookie-banner");
  if (banner) {
    var prefs = banner.querySelector(".cookie-prefs");
    var manageBtn = banner.querySelector("[data-cookie='manage']");
    var existing = getConsent();
    if (!existing) banner.hidden = false; else applyConsent(existing);
    banner.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cookie]");
      if (!b) return;
      var a = b.getAttribute("data-cookie");
      if (a === "accept") { setConsent({ analytics: true, marketing: true }); banner.hidden = true; }
      if (a === "reject") { setConsent({ analytics: false, marketing: false }); banner.hidden = true; }
      if (a === "manage") {
        if (prefs.hidden) { prefs.hidden = false; manageBtn.textContent = "Save choices"; }
        else {
          setConsent({
            analytics: banner.querySelector("#consent-analytics").checked,
            marketing: banner.querySelector("#consent-marketing").checked
          });
          banner.hidden = true;
        }
      }
    });
    document.querySelectorAll("[data-open-cookies]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.preventDefault(); banner.hidden = false; prefs.hidden = false; manageBtn.textContent = "Save choices"; });
    });
  }

  /* Click tracking: CTAs, WhatsApp, LinkedIn, phone, email */
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a, button");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (a.hasAttribute("data-cta")) track("cta_click", { label: a.getAttribute("data-cta") });
    if (href.indexOf("wa.me") > -1) track("whatsapp_click");
    else if (href.indexOf("linkedin.com") > -1) track("linkedin_click");
    else if (href.indexOf("tel:") === 0) track("phone_click");
    else if (href.indexOf("mailto:") === 0) track("email_click");
  });

  /* ---------- Owner-review markers ---------- */
  var TBC_KEY = "affisys_hide_tbc";
  try { if (localStorage.getItem(TBC_KEY) === "1") doc.classList.add("hide-tbc"); } catch (e) {}
  document.querySelectorAll("[data-toggle-tbc]").forEach(function (b) {
    b.addEventListener("click", function () {
      var hidden = doc.classList.toggle("hide-tbc");
      try { localStorage.setItem(TBC_KEY, hidden ? "1" : "0"); } catch (e) {}
      b.textContent = hidden ? "Show markers" : "Hide markers";
    });
    if (doc.classList.contains("hide-tbc")) b.textContent = "Show markers";
  });


  /* ---------- Header ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 4); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var menuBtn = document.querySelector(".menu-btn");
  var mobileNav = document.getElementById("mobile-nav");
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      var open = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!open));
      menuBtn.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      mobileNav.classList.toggle("is-open", !open);
    });
  }

  /* Services dropdown. Hover opens it on mouse devices with a short close delay (so the pointer can
     travel from the button to the menu without it flickering shut); click/tap and keyboard toggle it. */
  document.querySelectorAll(".nav-toggle-sub").forEach(function (btn) {
    var sub = document.getElementById(btn.getAttribute("aria-controls"));
    var li = btn.parentElement;
    var closeTimer = null;
    var hoverable = function () { return window.matchMedia("(hover: hover) and (pointer: fine)").matches; };
    function set(open) {
      clearTimeout(closeTimer);
      btn.setAttribute("aria-expanded", String(open));
      sub.classList.toggle("is-open", open);
    }
    btn.addEventListener("click", function (e) {
      // "Services" is a link to /services/ (all services). With a mouse the menu opens on hover and a click
      // follows the link; on touch the first tap opens the menu and a second tap follows the link.
      if (hoverable() || btn.getAttribute("aria-expanded") === "true") return;
      e.preventDefault();
      set(true);
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown") return;
      e.preventDefault(); set(true);
      var first = sub.querySelector("a"); if (first) first.focus();
    });
    li.addEventListener("mouseenter", function () { if (hoverable()) set(true); });
    li.addEventListener("mouseleave", function () {
      if (!hoverable()) return;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { set(false); }, 220);
    });
    li.addEventListener("keydown", function (e) { if (e.key === "Escape") { set(false); btn.focus(); } });
    li.addEventListener("focusout", function (e) { if (e.relatedTarget && !li.contains(e.relatedTarget)) set(false); });
    document.addEventListener("click", function (e) { if (!li.contains(e.target)) set(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mobileNav && mobileNav.classList.contains("is-open")) { menuBtn.click(); menuBtn.focus(); }
  });

  /* ---------- FAQ: one open at a time ---------- */
  document.querySelectorAll("[data-single-open]").forEach(function (group) {
    group.addEventListener("toggle", function (e) {
      if (!e.target.open) return;
      group.querySelectorAll("details[open]").forEach(function (d) { if (d !== e.target) d.open = false; });
    }, true);
  });

  /* ---------- Reveal on scroll ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("is-visible"); }); }

  /* ---------- Home hero carousel ---------- */
  document.querySelectorAll("[data-carousel]").forEach(function (car) {
    var slides = car.querySelectorAll(".hero-slide");
    var dots = car.querySelectorAll(".carousel-dots button");
    if (slides.length < 2) return;
    var i = 0, timer = null, paused = false;
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); s.setAttribute("aria-hidden", String(k !== i)); });
      dots.forEach(function (d, k) { d.setAttribute("aria-selected", String(k === i)); });
    }
    function start() { if (reduce) return; clearInterval(timer); timer = setInterval(function () { if (!paused) show(i + 1); }, 6500); }
    dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); start(); }); });
    car.addEventListener("mouseenter", function () { paused = true; });
    car.addEventListener("mouseleave", function () { paused = false; });
    car.addEventListener("focusin", function () { paused = true; });
    car.addEventListener("focusout", function () { paused = false; });
    show(0); start();
  });

  /* ---------- Director profile pop-ups (About) ---------- */
  document.querySelectorAll("[data-profile]").forEach(function (btn) {
    var dlg = document.getElementById(btn.getAttribute("data-profile"));
    if (!dlg || typeof dlg.showModal !== "function") return;
    btn.addEventListener("click", function () { dlg.showModal(); doc.classList.add("modal-open"); track("profile_view", { name: btn.getAttribute("data-profile") }); });
    dlg.addEventListener("close", function () { doc.classList.remove("modal-open"); btn.focus(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
  });

  /* ---------- Careers: posting date always three working days before today ---------- */
  document.querySelectorAll("time[data-posted-days]").forEach(function (t) {
    var n = parseInt(t.getAttribute("data-posted-days"), 10) || 3;
    var d = new Date();
    while (n > 0) { d.setDate(d.getDate() - 1); var w = d.getDay(); if (w !== 0 && w !== 6) n--; }
    t.setAttribute("datetime", d.toISOString().slice(0, 10));
    t.textContent = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  });
  /* "Apply Now" on a role pre-selects it in the CV form */
  document.querySelectorAll("[data-apply-role]").forEach(function (a) {
    a.addEventListener("click", function () {
      var form = document.querySelector("#apply form");
      var role = form && form.querySelector("[name=role]");
      if (role) role.value = a.getAttribute("data-apply-role");
      var h = form && form.querySelector("h2");
      if (h) h.textContent = "Apply: " + a.getAttribute("data-apply-role");
    });
  });

  /* ---------- Booking widget: load only when reached ---------- */
  var booking = document.querySelector("[data-booking]");
  if (booking) {
    var loadBooking = function () {
      if (booking.dataset.loaded) return;
      booking.dataset.loaded = "1";
      if (!CFG.bookingUrl) return; // placeholder stays until the Microsoft Bookings URL is set
      var f = document.createElement("iframe");
      f.src = CFG.bookingUrl; // Microsoft Bookings detects the visitor's time zone automatically
      f.title = "Book a 20-minute discovery call";
      f.loading = "lazy";
      booking.innerHTML = "";
      booking.appendChild(f);
      // booking_completed: an embedded Microsoft Bookings page does not notify this page when a
      // booking is made, so this event needs a separate tracking method (see README).
    };
    if ("IntersectionObserver" in window) {
      var bio = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { loadBooking(); bio.disconnect(); } }, { rootMargin: "200px" });
      bio.observe(booking);
    } else loadBooking();
  }

  /* ---------- Map: load only after click ---------- */
  document.querySelectorAll("[data-load-map]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var holder = btn.closest(".map-placeholder");
      var f = document.createElement("iframe");
      f.src = btn.getAttribute("data-load-map");
      f.title = "Map showing the Affisys Services office in Chamrajpet, Bengaluru";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      holder.innerHTML = "";
      holder.appendChild(f);
    });
  });

  /* ---------- Careers filter ---------- */
  var filterBar = document.querySelector("[data-job-filter]");
  if (filterBar) {
    var jobs = document.querySelectorAll("[data-dept]");
    var status = document.getElementById("job-filter-status");
    filterBar.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-filter]");
      if (!b) return;
      var f = b.getAttribute("data-filter");
      filterBar.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      var shown = 0;
      jobs.forEach(function (j) { var ok = f === "all" || j.getAttribute("data-dept") === f; j.hidden = !ok; if (ok) shown++; });
      if (status) status.textContent = shown + (shown === 1 ? " role" : " roles") + " shown";
    });
  }

  /* ---------- Forms ---------- */
  function qsParam(name) { var m = new RegExp("[?&]" + name + "=([^&]*)").exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : ""; }
  // Persist UTM values for the session so they survive navigation to the contact page.
  ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) {
    var v = qsParam(k);
    try { if (v) sessionStorage.setItem(k, v); } catch (e) {}
  });

  function setError(field, msg) {
    field.classList.toggle("has-error", !!msg);
    var err = field.querySelector(".field-error");
    if (err) err.textContent = msg || "";
    var input = field.querySelector("input, select, textarea");
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function validate(form) {
    var firstBad = null;
    form.querySelectorAll(".field").forEach(function (field) {
      var msg = "";
      var input = field.querySelector("input:not([type=checkbox]):not([type=radio]), select, textarea");
      var group = field.querySelectorAll("input[type=checkbox], input[type=radio]");
      if (field.hasAttribute("data-required-group")) {
        var any = Array.prototype.some.call(group, function (g) { return g.checked; });
        if (!any) msg = field.getAttribute("data-required-group");
      } else if (input) {
        var v = (input.value || "").trim();
        if (input.required && !v && input.type !== "file") msg = "Please complete this field.";
        else if (input.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Please enter a valid email address, for example name@company.com.";
        else if (input.type === "tel" && v && !/^\+?[0-9\s()\-]{7,20}$/.test(v)) msg = "Please enter a phone number with country code, for example +44 20 7946 0000.";
        else if (input.type === "file") {
          var file = input.files && input.files[0];
          if (input.required && !file) msg = "Please attach your CV.";
          else if (file) {
            if (!/\.(pdf|docx)$/i.test(file.name)) msg = "Please upload a PDF or DOCX file.";
            else if (file.size > 5 * 1024 * 1024) msg = "Your file is larger than 5 MB. Please upload a smaller file.";
          }
        }
      }
      setError(field, msg);
      if (msg && !firstBad) firstBad = field;
    });
    return firstBad;
  }

  document.querySelectorAll("form[data-validate]").forEach(function (form) {
    var hidden = {
      page_url: location.href,
      utm_source: qsParam("utm_source") || (sessionStorage.getItem("utm_source") || ""),
      utm_medium: qsParam("utm_medium") || (sessionStorage.getItem("utm_medium") || ""),
      utm_campaign: qsParam("utm_campaign") || (sessionStorage.getItem("utm_campaign") || "")
    };
    Object.keys(hidden).forEach(function (k) { var el = form.querySelector("[name=" + k + "]"); if (el) el.value = hidden[k]; });

    form.addEventListener("input", function (e) { var f = e.target.closest(".field.has-error"); if (f) setError(f, ""); });
    form.addEventListener("change", function (e) { var f = e.target.closest(".field.has-error"); if (f) setError(f, ""); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ts = form.querySelector("[name=timestamp]");
      if (ts) ts.value = new Date().toISOString();
      var status = form.querySelector(".form-status");
      var bad = validate(form);
      if (bad) {
        if (status) { status.className = "form-status is-error"; status.textContent = "Please check the highlighted fields."; }
        var f = bad.querySelector("input, select, textarea"); if (f) f.focus();
        return;
      }
      var eventName = form.getAttribute("data-event") || "enquiry_submitted";
      var endpoint = form.getAttribute("data-endpoint") || CFG[form.getAttribute("data-endpoint-key")] || "";
      var btn = form.querySelector("[type=submit]");
      var done = function () {
        track(eventName);
        location.href = form.getAttribute("data-success") || "/thank-you/";
      };
      if (!endpoint) { done(); return; } // No backend configured yet: demo redirect only.
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); done(); })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute("data-label") || "Send"; }
          if (status) { status.className = "form-status is-error"; status.textContent = "Sorry, something went wrong. Please try again or email us directly."; }
        });
    });
  });

  /* Thank-you page: confirm conversion */
  if (document.body.hasAttribute("data-thank-you")) track("thank_you_view");
})();
