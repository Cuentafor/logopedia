/* ==========================================================================
   Logopedia Práctica · Capítulo 01
   Interacciones: menú móvil, soluciones desplegables y temporizador de 15 min.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Utilidades
     ------------------------------------------------------------------------ */

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  /* ------------------------------------------------------------------------
     Cabecera: sombra al hacer scroll y enlace activo
     ------------------------------------------------------------------------ */

  const header = $("#site-header");
  const navLinks = $$(".primary-nav a[href^='#']");
  const sections = $$("main section[id]");
  const linksById = new Map(
    navLinks.map((link) => [link.getAttribute("href").slice(1), link])
  );

  function updateActiveNav() {
    if (!navLinks.length) return;

    const probe = window.scrollY + Math.min(window.innerHeight * 0.35, 320);
    let currentId = "";

    sections.forEach((section) => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= probe) currentId = section.id;
    });

    navLinks.forEach((link) => {
      const isActive = link === linksById.get(currentId);
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  let scrollTicking = false;

  function handleScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
      updateActiveNav();
      scrollTicking = false;
    });
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleScroll);
  handleScroll();

  /* ------------------------------------------------------------------------
     Menú de navegación móvil
     ------------------------------------------------------------------------ */

  const navToggle = $(".nav-toggle");
  const mobileNav = $("#mobile-nav");

  function isMenuOpen() {
    return navToggle && navToggle.getAttribute("aria-expanded") === "true";
  }

  function setMenu(open) {
    if (!navToggle || !mobileNav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Cerrar menú de navegación" : "Abrir menú de navegación");
    mobileNav.hidden = !open;
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", () => {
      setMenu(!isMenuOpen());
    });

    $$("a", mobileNav).forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMenuOpen()) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!isMenuOpen()) return;
      if (header && !header.contains(event.target)) setMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980 && isMenuOpen()) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     Ejercicios: botón «Mostrar solución»
     ------------------------------------------------------------------------ */

  $$(".solution-toggle").forEach((button) => {
    const panelId = button.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;

    const card = button.closest(".exercise-card");
    const label = $(".toggle-text", button);

    button.addEventListener("click", () => {
      const willExpand = button.getAttribute("aria-expanded") !== "true";

      button.setAttribute("aria-expanded", String(willExpand));
      panel.hidden = !willExpand;
      if (card) card.classList.toggle("is-open", willExpand);

      const grid = button.closest(".exercise-grid");
      if (grid) grid.classList.toggle("has-open", Boolean($(".exercise-card.is-open", grid)));

      if (label) {
        label.textContent = willExpand
          ? button.dataset.labelOpen || "Ocultar solución"
          : button.dataset.labelClosed || "Mostrar solución";
      }
    });
  });

  /* ------------------------------------------------------------------------
     Temporizador de práctica
     ------------------------------------------------------------------------ */

  const timerCard = $("#timer-card");
  const timerDisplay = $("#timer-display");
  const timerStatus = $("#timer-status");
  const timerCaption = $("#timer-caption");
  const timerMessage = $("#timer-message");
  const timerToggle = $("#timer-toggle");
  const timerReset = $("#timer-reset");
  const progressCircle = $("#timer-progress");
  const presetButtons = $$(".preset-btn");

  if (timerCard && timerDisplay && timerStatus && timerMessage && timerToggle && timerReset && progressCircle) {
    const DEFAULT_MINUTES = 15;
    const RADIUS = progressCircle.r.baseVal.value || 104;
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

    let totalSeconds = DEFAULT_MINUTES * 60;
    let remainingSeconds = totalSeconds;
    let isRunning = false;
    let endTimestamp = 0;
    let intervalId = null;

    progressCircle.style.strokeDasharray = String(CIRCUMFERENCE);

    function formatTime(seconds) {
      const safeSeconds = Math.max(0, Math.floor(seconds));
      const minutes = Math.floor(safeSeconds / 60);
      const secs = safeSeconds % 60;
      return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function describeTime(seconds) {
      const safeSeconds = Math.max(0, Math.floor(seconds));
      const minutes = Math.floor(safeSeconds / 60);
      const secs = safeSeconds % 60;
      const minuteLabel = `${minutes} minuto${minutes === 1 ? "" : "s"}`;
      const secondLabel = `${secs} segundo${secs === 1 ? "" : "s"}`;

      if (minutes === 0) return secondLabel;
      if (secs === 0) return minuteLabel;
      return `${minuteLabel} y ${secondLabel}`;
    }

    function renderTimer() {
      timerDisplay.textContent = formatTime(remainingSeconds);
      timerDisplay.setAttribute("aria-label", `Tiempo restante: ${describeTime(remainingSeconds)}`);

      const ratio = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
      const clampedRatio = Math.min(1, Math.max(0, ratio));
      progressCircle.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - clampedRatio));
    }

    function setToggleButton(label, iconId) {
      const labelElement = $(".btn-label", timerToggle);
      const useElement = $("use", timerToggle);

      if (labelElement) labelElement.textContent = label;
      if (useElement) useElement.setAttribute("href", `#${iconId}`);
    }

    function startTimer() {
      if (isRunning) return;

      if (remainingSeconds <= 0) remainingSeconds = totalSeconds;

      isRunning = true;
      endTimestamp = Date.now() + remainingSeconds * 1000;
      window.clearInterval(intervalId);
      intervalId = window.setInterval(tick, 250);

      timerCard.classList.remove("is-complete");
      timerCard.classList.add("is-running");
      timerStatus.textContent = "En práctica";
      timerMessage.textContent = "Respira, articula despacio y escucha cómo suena. Si te bloqueas, baja la velocidad.";
      setToggleButton("Pausar", "i-pause");
      renderTimer();
    }

    function pauseTimer() {
      if (!isRunning) return;

      remainingSeconds = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
      window.clearInterval(intervalId);
      intervalId = null;
      isRunning = false;
      timerCard.classList.remove("is-running");

      if (remainingSeconds <= 0) {
        finishTimer();
        return;
      }

      renderTimer();
      timerStatus.textContent = "En pausa";
      timerMessage.textContent = "Pausa activa. Suelta los hombros, respira y continúa cuando quieras.";
      setToggleButton("Continuar", "i-play");
    }

    function finishTimer() {
      window.clearInterval(intervalId);
      intervalId = null;
      isRunning = false;
      remainingSeconds = 0;

      timerCard.classList.remove("is-running");
      timerCard.classList.add("is-complete");
      timerStatus.textContent = "Sesión completada";
      timerMessage.textContent = "¡Buen trabajo! Has completado tu práctica de hoy. Vuelve mañana y repite.";
      setToggleButton("Repetir sesión", "i-play");
      renderTimer();
    }

    function resetTimer() {
      window.clearInterval(intervalId);
      intervalId = null;
      isRunning = false;
      remainingSeconds = totalSeconds;

      timerCard.classList.remove("is-running", "is-complete");
      timerStatus.textContent = "Listo para empezar";
      const minutes = Math.round(totalSeconds / 60);
      timerMessage.textContent = `Tienes ${minutes} ${minutes === 1 ? "minuto" : "minutos"} por delante. Pulsa «Iniciar práctica» cuando quieras.`;
      setToggleButton("Iniciar práctica", "i-play");
      renderTimer();
    }

    function tick() {
      if (!isRunning) return;

      const nextRemaining = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
      if (nextRemaining !== remainingSeconds) {
        remainingSeconds = nextRemaining;
        renderTimer();
      }

      if (remainingSeconds <= 0) finishTimer();
    }

    timerToggle.addEventListener("click", () => {
      if (isRunning) {
        pauseTimer();
      } else {
        startTimer();
      }
    });

    timerReset.addEventListener("click", resetTimer);

    presetButtons.forEach((preset) => {
      preset.addEventListener("click", () => {
        const minutes = Number(preset.dataset.minutes);
        if (!Number.isFinite(minutes) || minutes <= 0) return;

        totalSeconds = minutes * 60;

        presetButtons.forEach((btn) => {
          const isActive = btn === preset;
          btn.classList.toggle("is-active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
        });

        resetTimer();
      });
    });

    if (timerCaption) {
      timerCaption.textContent = "minutos de práctica";
    }

    resetTimer();
  }

  /* ------------------------------------------------------------------------
     Año del pie de página
     ------------------------------------------------------------------------ */

  const yearElement = $("#year");
  if (yearElement) {
    yearElement.textContent = String(new Date().getFullYear());
  }
})();
