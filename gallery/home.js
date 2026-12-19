(() => {
  const $ = (s) => document.querySelector(s),
    hero = $(".hero"),
    canvas = $(".scene canvas"),
    portal = $(".portal"),
    screen = $(".backup"),
    title = $(".active-title");
  const cards = Array.from(document.querySelectorAll(".project"));
  const clips = cards.map((a) => "gallery/films/" + a.dataset.slug + ".mp4");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)"),
    economical = navigator.connection?.saveData;
  const mobile = matchMedia("(hover:none)"),
    player = document.createElement("video");
  let waiting = true;
  let active = 0,
    scene,
    near = true,
    playing = false,
    blocked = false,
    auto = !reduce.matches && !economical,
    exiting = false;
  let preview = null,
    manual = false,
    source = -1,
    drag = null,
    stopClick = false;
  player.setAttribute("muted", "");
  player.setAttribute("playsinline", "");
  player.loop = true;
  player.muted = true;
  player.preload = "none";
  player.setAttribute("aria-hidden", "true");
  const ru = () => document.documentElement.lang === "ru";
  const icon = (button, on) => {
    button.setAttribute("aria-pressed", String(on));
    button
      .querySelector("use")
      .setAttribute("href", on ? "#i-pause" : "#i-play");
  };
  function controls() {
    const item = cards[active],
      name = item.querySelector("h3").textContent;
    title.querySelector("b").textContent = name;
    title.querySelector("span").textContent =
      item.querySelector(".entry-text p").textContent;
    title.href = item.querySelector(".movie").href;
    portal.href = item.querySelector(".try").href;
    portal.setAttribute(
      "aria-label",
      (ru() ? "На сайт " : "Visit site of ") + name,
    );
    $(".index-count").textContent = "0" + (active + 1) + " / 08";
    const on = auto && !blocked;
    icon($("#pause"), on);
    $("#pause").setAttribute(
      "aria-label",
      on
        ? ru()
          ? "Приостановить ролик"
          : "Pause clip"
        : ru()
          ? "Воспроизвести ролик"
          : "Play clip",
    );
  }
  function suspend(freeze = false) {
    player.pause();
    playing = false;
    scene?.setPlaying(
      false,
      freeze && active === source && player.readyState >= 2,
    );
  }
  function start() {
    if (waiting && !preview) return;
    if (
      (!near && !preview) ||
      document.hidden ||
      exiting ||
      (!preview && !auto)
    ) {
      if (playing && (!near || document.hidden)) suspend();
      return;
    }
    const index = preview ? cards.indexOf(preview) : active;
    if (index !== source) {
      suspend();
      source = index;
      player.classList.remove("show");
      player.src = clips[index];
      player.poster = cards[index].querySelector("img").src;
    }
    const dest = preview?.querySelector(".movie") || screen;
    if (player.parentNode !== dest) dest.append(player);
    if (!player.paused) return;
    player.play().catch((e) => {
      if (index !== source || e.name === "AbortError") return;
      if (!preview) {
        blocked = true;
        controls();
      } else {
        icon(preview.querySelector("button"), false);
      }
      player.classList.remove("show");
    });
  }
  player.addEventListener("playing", () => {
    if (!preview && (!near || !auto)) {
      suspend();
      return;
    }
    player.classList.add("show");
    playing = true;
    scene?.setPlaying(!preview);
    blocked = false;
    controls();
  });
  player.addEventListener("timeupdate", () => {
    if (!preview)
      $(".scrub b").style.transform =
        "scaleX(" + (player.currentTime / player.duration || 0) + ")";
  });
  function refresh() {
    const visible = near && !document.hidden;
    scene?.setVisible(visible);
    if (document.hidden || (!visible && !preview)) suspend();
    else start();
  }
  player.addEventListener("pause", () => {
    if (!player.paused || !playing) return;
    playing = false;
    scene?.setPlaying(false, !preview && near);
  });
  function sample(card, sticky = false) {
    if (preview) icon(preview.querySelector("button"), false);
    preview = card;
    manual = sticky;
    if (card) {
      icon(card.querySelector("button"), true);
      start();
    } else {
      player.classList.remove("show");
      suspend();
      player.remove();
      refresh();
    }
  }
  const cardObserver = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.target === preview && !e.isIntersecting) sample(null);
  });
  cards.forEach((card, i) => {
    const movie = card.querySelector(".movie"),
      btn = card.querySelector(".play-clip");
    const hover = () => {
      if (
        !mobile.matches &&
        !manual &&
        !reduce.matches &&
        !economical &&
        preview !== card
      )
        sample(card);
    };
    movie.addEventListener("pointerenter", hover);
    movie.onfocus = hover;
    card.onpointerleave = movie.onblur = () => {
      if (preview === card && !manual) sample(null);
    };
    btn.onclick = () => {
      if (preview === card) {
        sample(null);
      } else sample(card, true);
    };
    cardObserver.observe(card);
  });
  function select(delta) {
    if (exiting) return;
    waiting = false;
    if (preview) sample(null);
    active = (active + cards.length + delta) % cards.length;
    suspend();
    player.remove();
    screen.querySelector("img").src = cards[active].querySelector("img").src;
    $(".scrub b").style.transform = "scaleX(0)";
    blocked = false;
    scene?.select(active, delta);
    controls();
    start();
  }
  $("#pause").onclick = () => {
    waiting = false;
    if (preview) sample(null);
    auto = blocked || !auto;
    blocked = false;
    if (auto) start();
    else suspend(true);
    controls();
  };
  $("#prev").onclick = () => select(-1);
  $("#next").onclick = () => select(1);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && preview) sample(null);
    if (
      !near ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.repeat ||
      !(e.target === document.body || hero.contains(e.target))
    )
      return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      select(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  portal.onpointerdown = (e) => {
    stopClick = false;
    if (!e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    portal.setPointerCapture(e.pointerId);
  };
  portal.onpointercancel = () => {
    drag = null;
  };
  portal.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag = null;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.24) {
      stopClick = true;
      select(dx < 0 ? 1 : -1);
    }
  };
  portal.onclick = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (stopClick && e.detail) {
      stopClick = false;
      return;
    }
    if (exiting) return;
    exiting = true;
    const href = portal.href;
    if (
      scene &&
      !reduce.matches &&
      canvas.parentElement.classList.contains("webgl")
    ) {
      hero.classList.add("flying");
      scene.fly(() => location.assign(href));
    } else
      window.enterFrame(
        href,
        cards[active].dataset.slug,
        e.clientX || undefined,
        e.clientY || undefined,
      );
  };
  hero.addEventListener("pointermove", (ev) => {
    if (reduce.matches || exiting || ev.pointerType === "touch") return;
    const r = hero.getBoundingClientRect();
    scene?.pointer(
      (ev.clientX / r.width - 0.5) * 2,
      (0.5 - (ev.clientY - r.top) / r.height) * 2,
    );
  });
  hero.onpointerleave = () => scene?.pointer(0, 0);
  const observer = new IntersectionObserver((entries) => {
    near = entries[entries.length - 1].isIntersecting;
    refresh();
  });
  observer.observe(canvas);
  const projects = $(".projects");
  function mode(list) {
    if (preview) sample(null);
    projects.classList.toggle("list", list);
    $("#index").setAttribute("aria-pressed", String(list));
    $("#gallery").setAttribute("aria-pressed", String(!list));
    if (!reduce.matches)
      gsap.fromTo(
        cards,
        { opacity: 0.2, y: list ? 12 : 22 },
        {
          opacity: 1,
          y: 0,
          duration: 0.48,
          stagger: 0.042,
          ease: "power2.out",
          overwrite: true,
          clearProps: "opacity,transform",
        },
      );
  }
  $("#gallery").onclick = () => mode(false);
  $("#index").onclick = () => mode(true);
  document.addEventListener("visibilitychange", refresh);
  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      auto = false;
      scene?.pointer(0, 0);
      sample(null);
    }
    controls();
  });
  window.addEventListener("frame:language", controls);
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) {
      exiting = false;
      hero.classList.remove("flying");
      scene?.reset();
      refresh();
    }
  });
  window.addEventListener("pagehide", () => suspend());
  controls();
  setTimeout(() => {
    if (waiting) {
      waiting = false;
      refresh();
    }
  }, 1650);
  if (!economical && window.WebGL2RenderingContext)
    import("./installation.js")
      .then(({ mount }) => {
        scene = mount(canvas, cards, player, reduce, active);
        if (scene) {
          scene.setPlaying(playing && !preview);
          scene.setVisible(near && !document.hidden);
        }
      })
      .catch(() => canvas.parentElement.classList.remove("webgl"));
})();
