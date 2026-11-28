/* CRSA wireframe prototype — shared behaviour (no build step, works via file://) */
(function () {
  "use strict";

  var NAV = [
    { group: "Operations", items: [
      { id: "overview",     href: "overview.html",      ico: "◧", label: "Overview" },
      { id: "collections",  href: "collections.html",   ico: "☰", label: "Collections" },
      { id: "review",       href: "review-queue.html",  ico: "✓", label: "Review queue" },
      { id: "transfers",    href: "transfers.html",     ico: "⇄", label: "Transfers" },
      { id: "reports",      href: "reports.html",       ico: "▤", label: "Reports" }
    ]},
    { group: "Configuration", items: [
      { id: "orgs",         href: "organisations.html", ico: "⌂", label: "Organisations and sites" },
      { id: "materials",    href: "materials.html",     ico: "⬒", label: "Materials and rules" },
      { id: "users",        href: "users.html",         ico: "⚉", label: "Users and access" }
    ]},
    { group: "Governance", items: [
      { id: "audit",        href: "audit-privacy.html", ico: "⚖", label: "Audit and privacy" },
      { id: "settings",     href: "settings.html",      ico: "⚙", label: "Settings" }
    ]}
  ];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderSidebar() {
    var host = document.getElementById("sidebar");
    if (!host) return;
    var active = document.body.getAttribute("data-page") || "";
    var html =
      '<div class="brand">' +
        '<a class="wordmark" href="overview.html">Campus Rewards <span class="accent">SA</span></a>' +
        '<div class="sub">Recycling operations &amp; impact data</div>' +
      "</div>" +
      '<nav class="nav" aria-label="Main">';
    NAV.forEach(function (g) {
      html += '<div class="nav-group-label">' + esc(g.group) + "</div>";
      g.items.forEach(function (i) {
        var cur = i.id === active ? ' aria-current="page"' : "";
        html += '<a href="' + i.href + '"' + cur + '><span class="ico" aria-hidden="true">' +
                i.ico + "</span>" + esc(i.label) + "</a>";
      });
    });
    html += "</nav>" +
      '<div class="sidebar-foot">Phase 0 wireframe · v1<br>Pilot environment · synthetic data</div>';
    host.innerHTML = html;
  }

  function wireMenu() {
    var btn = document.getElementById("menuBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        document.body.classList.remove("nav-open");
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
      }
    });
    var scrim = document.querySelector(".scrim");
    if (scrim) scrim.addEventListener("click", function () {
      document.body.classList.remove("nav-open");
      btn.setAttribute("aria-expanded", "false");
    });
  }

  /* Demo toast for prototype actions */
  function toast(msg, ico) {
    var zone = document.getElementById("toastZone");
    if (!zone) {
      zone = document.createElement("div");
      zone.id = "toastZone";
      zone.className = "toast-zone";
      document.body.appendChild(zone);
    }
    var t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.innerHTML = '<span class="ico" aria-hidden="true">' + (ico || "ℹ") + "</span><span>" + esc(msg) + "</span>";
    zone.appendChild(t);
    setTimeout(function () { t.remove(); }, 3600);
  }
  window.crsaToast = toast;

  /* Prototype buttons: data-toast="message" */
  function wireToasts() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-toast]");
      if (!el) return;
      e.preventDefault();
      toast(el.getAttribute("data-toast"), el.getAttribute("data-toast-ico"));
    });
  }

  /* Inline reason forms: data-reveal="#targetId" */
  function wireReveal() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-reveal]");
      if (!el) return;
      e.preventDefault();
      var target = document.querySelector(el.getAttribute("data-reveal"));
      if (!target) return;
      var show = target.hasAttribute("hidden");
      document.querySelectorAll("[data-reveal-target]").forEach(function (t) { t.setAttribute("hidden", ""); });
      if (show) {
        target.removeAttribute("hidden");
        target.setAttribute("data-reveal-target", "");
        var first = target.querySelector("textarea, input, select, button");
        if (first) first.focus();
      }
    });
  }

  /* Client-side demo filter for tables: input[data-table-filter="#tableId"] */
  function wireTableFilter() {
    document.querySelectorAll("[data-table-filter]").forEach(function (input) {
      var table = document.querySelector(input.getAttribute("data-table-filter"));
      if (!table) return;
      input.addEventListener("input", function () {
        var q = input.value.toLowerCase().trim();
        var rows = table.tBodies[0] ? table.tBodies[0].rows : [];
        var shown = 0;
        for (var i = 0; i < rows.length; i++) {
          var hit = rows[i].textContent.toLowerCase().indexOf(q) !== -1;
          rows[i].style.display = hit ? "" : "none";
          if (hit) shown++;
        }
        var empty = document.getElementById(input.getAttribute("data-table-filter") + "-empty");
        if (empty) empty.toggleAttribute("hidden", shown !== 0);
      });
    });
  }

  /* Status filter pills: button[data-status-filter][data-target] */
  function wireStatusFilter() {
    document.querySelectorAll("[data-status-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var group = btn.closest("[data-filter-group]");
        if (group) {
          group.querySelectorAll("[data-status-filter]").forEach(function (b) {
            b.setAttribute("aria-pressed", b === btn ? "true" : "false");
          });
        }
        var target = document.querySelector(btn.getAttribute("data-target"));
        if (!target) return;
        var want = btn.getAttribute("data-status-filter");
        var rows = target.tBodies[0] ? target.tBodies[0].rows : [];
        var shown = 0;
        for (var i = 0; i < rows.length; i++) {
          var st = rows[i].getAttribute("data-status") || "";
          var hit = want === "all" || st === want;
          rows[i].style.display = hit ? "" : "none";
          if (hit) shown++;
        }
        var empty = document.getElementById(target.id + "-empty");
        if (empty) empty.toggleAttribute("hidden", shown !== 0);
      });
    });
  }

  /* Toggle demo states: button[data-toggle="#id"] */
  function wireToggles() {
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-toggle]");
      if (!el) return;
      e.preventDefault();
      var t = document.querySelector(el.getAttribute("data-toggle"));
      if (t) t.toggleAttribute("hidden");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderSidebar();
    wireMenu();
    wireToasts();
    wireReveal();
    wireTableFilter();
    wireStatusFilter();
    wireToggles();
  });
})();
