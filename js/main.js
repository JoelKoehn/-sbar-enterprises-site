(function () {
  "use strict";

  // ---- Footer year ----
  var yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---- GA4 mid-funnel signal: someone engaged with the quote form ----
  // Fires once per page load, the first time the "name" field is touched.
  // Also called directly by moveshed.js when the quiz completes, since
  // that's an earlier and stronger qualification signal on that page.
  var qualifyLeadSent = false;
  window.sbarFireQualifyLead = function () {
    if (qualifyLeadSent) return;
    qualifyLeadSent = true;
    if (typeof gtag === "function") gtag("event", "qualify_lead");
  };

  var nameField = document.getElementById("name");
  if (nameField) {
    nameField.addEventListener("focus", window.sbarFireQualifyLead, { once: true });
  }

  // ---- Mobile nav ----
  var navToggle = document.querySelector("[data-nav-toggle]");
  var navClose = document.querySelector("[data-nav-close]");
  var nav = document.querySelector("[data-nav]");
  var backdrop = document.querySelector("[data-nav-backdrop]");

  function openNav() {
    nav.setAttribute("data-open", "true");
    backdrop.setAttribute("data-open", "true");
    navToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    navClose.focus();
  }

  function closeNav() {
    nav.setAttribute("data-open", "false");
    backdrop.setAttribute("data-open", "false");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    navToggle.focus();
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", openNav);
    navClose.addEventListener("click", closeNav);
    backdrop.addEventListener("click", closeNav);
    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.matchMedia("(max-width: 899px)").matches) closeNav();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.getAttribute("data-open") === "true") closeNav();
    });
  }

  // ---- FAQ accordion ----
  document.querySelectorAll("[data-faq-trigger]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var expanded = btn.getAttribute("aria-expanded") === "true";
      var answer = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", String(!expanded));
      if (answer) answer.setAttribute("data-open", String(!expanded));
    });
  });

  // ---- Gallery lightbox ----
  var galleryItems = Array.prototype.slice.call(document.querySelectorAll("[data-gallery-trigger]"));
  var lightbox = document.querySelector("[data-lightbox]");
  var lightboxImg = document.querySelector("[data-lightbox-image]");
  var lightboxCaption = document.querySelector("[data-lightbox-caption]");
  var lightboxClose = document.querySelector("[data-lightbox-close]");
  var lightboxPrev = document.querySelector("[data-lightbox-prev]");
  var lightboxNext = document.querySelector("[data-lightbox-next]");
  var currentIndex = 0;
  var lastFocused = null;

  function showImage(index) {
    if (!galleryItems.length) return;
    currentIndex = (index + galleryItems.length) % galleryItems.length;
    var item = galleryItems[currentIndex];
    var img = item.querySelector("img");
    lightboxImg.src = img.getAttribute("src");
    lightboxImg.alt = img.getAttribute("alt");
    lightboxCaption.textContent = item.getAttribute("data-caption") || "";
  }

  function openLightbox(index) {
    lastFocused = document.activeElement;
    showImage(index);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
  }

  galleryItems.forEach(function (item, index) {
    item.addEventListener("click", function () {
      openLightbox(index);
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
    lightboxPrev.addEventListener("click", function () { showImage(currentIndex - 1); });
    lightboxNext.addEventListener("click", function () { showImage(currentIndex + 1); });

    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showImage(currentIndex - 1);
      if (e.key === "ArrowRight") showImage(currentIndex + 1);
    });
  }

  // ---- Sticky mobile call/quote bar ----
  var stickyCta = document.querySelector("[data-sticky-cta]");
  var heroSection = document.querySelector(".hero, [data-sticky-hero]");
  var quoteSection = document.getElementById("quote");

  if (stickyCta && heroSection && "IntersectionObserver" in window) {
    var heroVisible = true;
    var quoteVisible = false;

    var updateStickyCta = function () {
      stickyCta.hidden = heroVisible || quoteVisible;
    };

    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      updateStickyCta();
    }).observe(heroSection);

    if (quoteSection) {
      new IntersectionObserver(function (entries) {
        quoteVisible = entries[0].isIntersecting;
        updateStickyCta();
      }, { threshold: 0.2 }).observe(quoteSection);
    }
  }
  // ---- Phone taps -> KSS Growth Portal ----
  // Counts taps on the phone number so calls can be compared with form and
  // Messenger leads. Sends only the page address and where the visitor came
  // from (campaign tags), never the number dialed or anything about the person.
  // Uses sendBeacon so it never delays the call, and can never break the page.
  (function () {
    var ENDPOINT = "https://growthportal.koehnsocialstrategies.com/api/call-tap?org=02dfb993-38d0-4495-949b-a44b550c0aa3";
    var KEYS = ["utm_source", "utm_campaign", "utm_content", "fbclid"];
    try {
      var q = new URLSearchParams(location.search);
      KEYS.forEach(function (k) { if (q.get(k)) sessionStorage.setItem("kss_" + k, q.get(k)); });
    } catch (e) { /* storage blocked: fine */ }
    document.addEventListener("click", function (ev) {
      try {
        var a = ev.target && ev.target.closest ? ev.target.closest('a[href^="tel:"]') : null;
        if (!a || !navigator.sendBeacon) return;
        var body = { page: location.href };
        KEYS.forEach(function (k) { var v = sessionStorage.getItem("kss_" + k); if (v) body[k] = v; });
        navigator.sendBeacon(ENDPOINT, new Blob([JSON.stringify(body)], { type: "text/plain" }));
        if (typeof gtag === "function") gtag("event", "phone_tap");
      } catch (e) { /* never block the call */ }
    }, true);
  })();

})();
