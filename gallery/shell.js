(() => {
  const d = document,
    html = d.documentElement;
  const root = new URL("../", d.currentScript.src),
    rootPath = root.pathname;
  const rel = location.pathname.slice(rootPath.length);
  const hasBase = Boolean(d.querySelector("base[href]"));
  const isCase = !hasBase && rel.startsWith("cases/");
  const local = isCase ? "../" : "./";
  const header = d.getElementById("site-header"),
    footer = d.getElementById("site-footer");
  // A horizontal swipe belongs to the interactive surface. Otherwise a browser
  // can consume the next button tap to stop a fling that never scrolled.
  for (const surface of d.querySelectorAll(".portal, #p-canvas")) {
    let start;
    surface.addEventListener("touchstart", (event) => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    surface.addEventListener("touchmove", (event) => {
      if (!start || !event.cancelable || event.touches.length !== 1) return;
      const finger = event.touches[0];
      if (Math.abs(finger.clientX - start.clientX) > Math.abs(finger.clientY - start.clientY) * 1.5)
        event.preventDefault();
    }, { passive: false });
  }
  const logo =
    '<a class="f-logo" href="' +
    local +
    'index.html" aria-label="FRAME home" data-ru-aria-label="FRAME, главная"><svg aria-hidden="true" viewBox="0 0 42 38"><path d="M0 37 9.5 9.3 18.5 1h8.7l-9 8.3L8.7 37zm12 0 9.5-27.7L30.5 1h8.7l-9 8.3L20.7 37zm12 0 9.5-27.7H42L32.7 37z"/></svg>FRAME</a>';
  const arrow =
    '<svg aria-hidden="true" class="f-arr" viewBox="0 0 24 24"><path d="M4 20 20 4M5 4h15v15"/></svg>';
  const home = rel === "" || rel === "index.html";
  const links = [
    [home ? "#work" : local + "index.html#work", "Work", "Проекты"],
    [local + "services.html", "Services", "Услуги"],
    [local + "about.html", "About", "Обо мне"],
  ];
  function row([path, en, ru]) {
    const active =
      path === local + rel || (isCase && en === "Work");
    return (
      '<a href="' +
      path +
      '" data-ru="' +
      ru +
      '"' +
      (active ? ' aria-current="page"' : "") +
      ">" +
      en +
      "</a>"
    );
  }
  const skip = d.createElement("a");
  skip.href = "#main";
  skip.className = "f-skip";
  skip.dataset.ru = "К содержанию";
  skip.textContent = "Skip to content";
  if (header) {
    header.before(skip);
    header.innerHTML =
      logo +
      '<nav id="f-nav" class="f-nav" aria-label="Main" data-ru-aria-label="Главное меню">' +
      links.map(row).join("") +
      '</nav><div class="f-act"><div class="f-langs" role="group" aria-label="Language" data-ru-aria-label="Язык"><button lang="en" data-lang="en" aria-label="EN — English">EN</button><span aria-hidden="true">/</span><button lang="ru" data-lang="ru" aria-label="RU — Русский">RU</button></div>' +
      '<button class="f-burger" aria-controls="f-nav" aria-expanded="false" aria-label="Menu" data-ru-aria-label="Меню"><span></span><span></span></button></div>';
    const button = header.querySelector(".f-burger"),
      nav = header.querySelector(".f-nav");
    function open(value) {
      nav.classList.toggle("f-open", value);
      button.setAttribute("aria-expanded", value);
      if (value) nav.querySelector("a").focus({ preventScroll: true });
    }
    button.addEventListener("click", () =>
      open(button.getAttribute("aria-expanded") !== "true"),
    );
    d.addEventListener("click", (ev) => {
      if (!button.contains(ev.target)) open(false);
    });
    d.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && nav.classList.contains("f-open")) {
        open(false);
        button.focus();
      }
    });
    header.addEventListener("focusout", (ev) => {
      if (ev.relatedTarget && !header.contains(ev.relatedTarget)) open(false);
    });
    matchMedia("(max-width:840px)").addEventListener("change", () =>
      open(false),
    );
  }
  if (footer) {
    footer.innerHTML =
      '<div class="f-contacts"></div><div class="f-end">' +
      logo +
      '<nav class="f-group" aria-label="Footer" data-ru-aria-label="Навигация в подвале">' +
      links
        .concat([
          [local + "about.html#process", "Process", "Процесс"],
          [local + "services.html#faq", "FAQ", "Вопросы"],
        ])
        .map(row)
        .join("") +
      '</nav><a href="#site-header" class="f-top"><span data-ru="Наверх">Back to top</span>' +
      arrow +
      "</a></div>";
    const profile = window.FRAME_PROFILE || {};
    const contact = (label, url) => {
      const link = d.createElement("a");
      link.textContent = label;
      link.href = url;
      footer.querySelector(".f-contacts").append(link);
    };
    if (/^[^\s?@]+@[^\s?@]+\.[^\s?@]+$/.test(profile.email || ""))
      contact(profile.email, "mailto:" + profile.email);
    const handle = String(profile.telegram || "")
      .trim()
      .replace(/^@|^https:\/\/t\.me\//, "");
    if (/^[a-zA-Z0-9_]{5,32}$/.test(handle))
      contact("@" + handle, "https://t.me/" + handle);
  }
  const attrs = [
    "alt",
    "aria-label",
    "title",
    "placeholder",
    "content",
    "aria-description",
    "aria-valuetext",
  ];
  const choices = () =>
    d.querySelectorAll(
      "[data-ru]," + attrs.map((n) => "[data-ru-" + n + "]").join(","),
    );
  const defaults = new WeakMap();
  function translate(lang, change) {
    if (!["en", "ru"].includes(lang)) lang = "en";
    html.lang = lang;
    choices().forEach((el) => {
      if (!defaults.has(el)) {
        const original = { text: el.textContent };
        attrs.forEach((a) => {
          if (el.hasAttribute("data-ru-" + a))
            original[a] = el.getAttribute(a) || "";
        });
        defaults.set(el, original);
      }
      const orig = defaults.get(el);
      if (el.hasAttribute("data-ru"))
        el.textContent = lang === "ru" ? el.dataset.ru : orig.text;
      for (const a of attrs)
        if (el.hasAttribute("data-ru-" + a))
          el.setAttribute(
            a,
            lang === "ru" ? el.getAttribute("data-ru-" + a) : orig[a],
          );
    });
    if (header)
      header
        .querySelectorAll("[data-lang]")
        .forEach((el) =>
          el.setAttribute("aria-pressed", el.dataset.lang === lang),
        );
    if (change || new URLSearchParams(location.search).has("lang")) {
      try {
        localStorage.setItem("frame.language", lang);
      } catch {}
    }
    if (change) {
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(history.state, "", url);
    }
    // On a nested 404 the base URL points at the site root. Keep in-page
    // links on the current document, including the selected language.
    if (hasBase) {
      skip.href = new URL("#main", location.href).href;
      const top = footer?.querySelector(".f-top");
      if (top) top.href = new URL("#site-header", location.href).href;
    }
    window.dispatchEvent(
      new CustomEvent("frame:language", { detail: { lang } }),
    );
  }
  let preferred = "en";
  try {
    preferred = localStorage.getItem("frame.language") || "en";
  } catch {}
  translate(
    new URLSearchParams(location.search).get("lang") || preferred,
    false,
  );
  if (header)
    header
      .querySelectorAll("[data-lang]")
      .forEach((el) =>
        el.addEventListener("click", () => translate(el.dataset.lang, true)),
      );
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let busy = false;
  window.enterFrame = function (
    href,
    slug,
    x = innerWidth * 0.5,
    y = innerHeight * 0.5,
  ) {
    if (busy) return;
    if (reduced.matches || !Element.prototype.animate) {
      location.assign(href);
      return;
    }
    busy = true;
    const overlay = d.createElement("div"),
      image = new Image();
    overlay.className = "f-transit";
    image.alt = "";
    const ratio = innerWidth / innerHeight;
    image.src = new URL(
      "gallery/previews/" +
        slug +
        (ratio < 0.87 ? (innerWidth < 600 ? "-mobile" : "-tablet") : "") +
        ".webp",
      root,
    );
    overlay.append(image);
    d.body.append(overlay);
    const cx = Math.min(innerWidth, Math.max(0, x)),
      cy = Math.min(innerHeight, Math.max(0, y));
    const rect = {
      clipPath:
        "inset(" +
        cy +
        "px " +
        (innerWidth - cx) +
        "px " +
        (innerHeight - cy) +
        "px " +
        cx +
        "px round 8px)",
    };
    image.animate([{ transform: "scale(1.19)" }, { transform: "scale(1)" }], {
      duration: 760,
      easing: "cubic-bezier(.15,.7,.2,1)",
    });
    overlay
      .animate([rect, { clipPath: "inset(0 0 0 0 round 0px)" }], {
        duration: 665,
        easing: "cubic-bezier(.7,0,.14,1)",
        fill: "forwards",
      })
      .finished.then(() => location.assign(href));
  };
  d.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-launch]");
    if (
      !a ||
      ev.defaultPrevented ||
      ev.altKey ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.shiftKey ||
      ev.button !== 0 ||
      a.target === "_blank"
    )
      return;
    ev.preventDefault();
    window.enterFrame(
      a.href,
      a.dataset.launch,
      ev.clientX || undefined,
      ev.clientY || undefined,
    );
  });
  window.addEventListener("pageshow", (e) => {
    busy = false;
    d.querySelector(".f-transit")?.remove();
    if (e.persisted && !location.search.includes("lang=")) {
      try {
        const lang = localStorage.getItem("frame.language");
        if (lang && lang !== html.lang) translate(lang, false);
      } catch {}
    }
  });
})();
