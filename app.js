(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const screens = {
    loadOne: $("#loading-one"),
    loadTwo: $("#loading-two"),
    age: $("#age-screen"),
    chat: $("#chat-screen")
  };
  const appShell = $("#app");
  const continueButton = $("#continue-button");
  const messages = $("#messages");
  const messageStack = $("#message-stack");
  const quickActions = $("#quick-actions");
  const composer = $("#composer-form");
  const input = $("#composer-input");
  // Contenteditable evita tratar el editor como un campo de formulario de Safari.
  // Se expone una interfaz value/placeholder para conservar el flujo del prototipo.
  Object.defineProperties(input, {
    value: {
      configurable: true,
      get() { return (input.innerText || "").replace(/\\n$/, ""); },
      set(value) { input.textContent = value == null ? "" : String(value); }
    },
    placeholder: {
      configurable: true,
      get() { return input.getAttribute("data-placeholder") || ""; },
      set(value) { input.setAttribute("data-placeholder", String(value)); }
    }
  });
  const sendButton = $("#send-button");

  const accessibilityTrigger = $("#accessibility-trigger");
  const accessibilityPanel = $("#accessibility-panel");
  const accessibilityClose = $("#accessibility-close");
  const sizeStandard = $("#size-standard");
  const sizeLarge = $("#size-large");
  const dictationMessage = $("#mensaje-directo");
  const moreTrigger = $("#more-trigger");
  const moreMenu = $("#more-menu");
  const cameraInput = $("#camera-input");
  const galleryInput = $("#gallery-input");

  const sleep = ms => new Promise(resolve => window.setTimeout(resolve, ms));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const standardAssets = {
    menu: "assets/svg/Boton_Menu.svg",
    more: "assets/svg/Boton_Mas.svg",
    send: "assets/svg/Boton_Enviar.svg",
    maridaje: "assets/svg/Boton_Maridaje.svg",
    presupuesto: "assets/svg/Boton_Presupuesto.svg",
    ocasion: "assets/svg/Boton_Ocasion.svg"
  };
  const largeAssets = {
    menu: "assets/svg/Boton_Menu.svg",
    more: "assets/svg/accesibilidad/Boton_Mas.svg",
    send: "assets/svg/accesibilidad/Boton_Enviar.svg",
    maridaje: "assets/svg/accesibilidad/Boton_Maridaje.svg",
    presupuesto: "assets/svg/accesibilidad/Boton_Presupuesto.svg",
    ocasion: "assets/svg/accesibilidad/Boton_Ocasion.svg"
  };

  function showOnly(screen) {
    Object.values(screens).forEach(item => {
      item.hidden = item !== screen;
      item.classList.remove("is-visible");
    });
    screen.classList.add("is-visible");
  }

  // V12: el filtro de edad se ancla por CSS (bottom + misma retícula que el compositor).
  // Se conserva la función por compatibilidad con las llamadas existentes.
  function syncAgeLayout() {
    screens.age.style.removeProperty("--age-copy-top");
    screens.age.style.removeProperty("--age-button-top");
  }

  async function runIntroSequence() {
    await sleep(1500);
    if (reducedMotion) showOnly(screens.loadTwo);
    else {
      screens.loadOne.style.transition = "opacity 1.2s ease-out";
      screens.loadOne.style.opacity = "0";
      await sleep(1200);
      showOnly(screens.loadTwo);
    }
    await sleep(400);
    await revealAge();
  }

  // V15: el filtro de edad se disuelve sobre el fondo en blanco (sin corte seco).
  // Isotipo, texto y botón entran escalonados con un leve ascenso.
  async function revealAge() {
    const age = screens.age;
    if (reducedMotion) {
      showOnly(age);
      syncAgeLayout();
      return;
    }
    syncAgeLayout();
    age.hidden = false;
    age.classList.add("is-visible", "is-intro");
    void age.offsetWidth;
    requestAnimationFrame(() => age.classList.add("is-intro-in"));
    await sleep(1500);
    showOnly(age);
    age.classList.remove("is-intro", "is-intro-in");
  }

  function showChat() {
    if (reducedMotion) {
      showOnly(screens.chat);
      input.blur();
      return;
    }

    // Cross-fade simultáneo: el chat ya está montado y posicionado debajo de
    // la cabecera antes de que desaparezca el filtro de edad.
    screens.chat.hidden = false;
    screens.chat.classList.add("is-visible", "is-entering-screen");
    screens.chat.style.transition = "opacity .6s ease-in-out";
    screens.chat.style.opacity = "0";
    screens.age.classList.add("is-leaving");
    screens.age.style.transition = "opacity .6s ease-in-out";
    screens.age.style.opacity = "1";

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        screens.age.style.opacity = "0";
        screens.chat.style.opacity = "1";
      });
    });

    window.setTimeout(() => {
      screens.age.hidden = true;
      screens.age.classList.remove("is-visible", "is-leaving");
      screens.age.style.removeProperty("transition");
      screens.age.style.removeProperty("opacity");
      screens.chat.classList.remove("is-entering-screen");
      screens.chat.style.removeProperty("transition");
      screens.chat.style.removeProperty("opacity");
      input.blur();
    }, 620);
  }

  let quickActionsHideTimer = 0;
  function hideQuickActions() {
    if (quickActions.classList.contains("is-hidden")) return;
    window.clearTimeout(quickActionsHideTimer);
    quickActions.classList.add("is-hidden");
    quickActions.setAttribute("aria-hidden", "true");
    quickActions.querySelectorAll("button").forEach(button => button.tabIndex = -1);

    // Mantener el espacio mientras ocurre el fade evita un salto del composer.
    const finishHide = () => screens.chat.style.setProperty("--quick-actions-space", "0px");
    const onFadeEnd = event => {
      if (event.target !== quickActions || event.propertyName !== "opacity") return;
      quickActions.removeEventListener("transitionend", onFadeEnd);
      window.clearTimeout(quickActionsHideTimer);
      finishHide();
    };
    quickActions.addEventListener("transitionend", onFadeEnd);
    quickActionsHideTimer = window.setTimeout(() => {
      quickActions.removeEventListener("transitionend", onFadeEnd);
      finishHide();
    }, reducedMotion ? 20 : 500);
  }

  const composerMeasure = document.createElement("div");
  composerMeasure.setAttribute("aria-hidden", "true");
  composerMeasure.style.cssText = [
    "position:fixed", "left:-10000px", "top:0", "height:auto", "min-height:0",
    "padding:0", "margin:0", "border:0", "visibility:hidden", "pointer-events:none",
    "white-space:pre-wrap", "overflow-wrap:break-word", "word-break:normal",
    "box-sizing:border-box", "text-align:left", "tab-size:4"
  ].join(";");
  document.body.appendChild(composerMeasure);

  function measureTextLines(width, lineHeight, computed) {
    composerMeasure.style.width = `${Math.max(60, width)}px`;
    composerMeasure.style.fontFamily = computed.fontFamily;
    composerMeasure.style.fontSize = computed.fontSize;
    composerMeasure.style.fontWeight = computed.fontWeight;
    composerMeasure.style.fontStyle = computed.fontStyle;
    composerMeasure.style.fontStretch = computed.fontStretch;
    composerMeasure.style.fontVariant = computed.fontVariant;
    composerMeasure.style.fontKerning = computed.fontKerning;
    composerMeasure.style.fontFeatureSettings = computed.fontFeatureSettings;
    composerMeasure.style.lineHeight = `${lineHeight}px`;
    composerMeasure.style.letterSpacing = computed.letterSpacing;
    composerMeasure.style.wordSpacing = computed.wordSpacing;
    composerMeasure.style.textTransform = computed.textTransform;
    composerMeasure.textContent = input.value || " ";
    return Math.max(1, Math.round(composerMeasure.getBoundingClientRect().height / lineHeight));
  }

  function updateComposer() {
    const isLarge = screens.chat.classList.contains("is-large");
    const lineHeight = isLarge ? 26 : 22;
    const compactHeight = isLarge ? 54 : 48;
    const maxComposerHeight = isLarge ? 176 : 153;
    const textTop = isLarge ? 15 : 14;
    const maxTextHeight = lineHeight * 4;
    const hasContent = input.value.length > 0;

    composer.classList.toggle("has-content", hasContent);

    // El ancho de medida corresponde al estado visual de cada variante.
    // Se mide sin alternar clases para evitar el salto de anchura al pasar de 1 a 2 líneas.
    const composerWidth = Math.min(330, window.innerWidth - 48);
    const compactTextWidth = Math.max(80, composerWidth - (isLarge ? 106 : 94));
    const expandedTextWidth = Math.max(80, composerWidth - 30);
    const computed = getComputedStyle(input);
    const compactLines = hasContent ? measureTextLines(compactTextWidth, lineHeight, computed) : 1;
    const needsExpanded = compactLines > 1;
    const measuredLines = hasContent
      ? measureTextLines(needsExpanded ? expandedTextWidth : compactTextWidth, lineHeight, computed)
      : 1;
    const totalLines = Math.max(needsExpanded ? 2 : 1, measuredLines);
    const visibleLines = Math.min(totalLines, 4);

    composer.classList.toggle("is-multiline", needsExpanded);
    composer.classList.toggle("is-compact", !needsExpanded);

    // Cada línea adicional suma exactamente su interlínea al alto del marco.
    // El extra final conserva el espacio inferior reservado para los controles.
    const growth = needsExpanded ? (visibleLines - 1) * lineHeight + (isLarge ? 44 : 39) : 0;
    const composerHeight = Math.min(maxComposerHeight, compactHeight + growth);

    // El textarea crece hasta cuatro líneas; a partir de ese punto conserva
    // su altura máxima y desplaza internamente el contenido excedente.
    const textAvailable = Math.max(lineHeight, composerHeight - textTop - (isLarge ? 57 : 49));
    const textHeight = Math.min(maxTextHeight, textAvailable, visibleLines * lineHeight);
    input.style.setProperty("--composer-text-height", `${textHeight}px`);
    input.style.setProperty("--composer-text-max", `${maxTextHeight}px`);
    input.style.height = `${textHeight}px`;
    input.style.overflowY = totalLines > 4 || totalLines * lineHeight > textHeight ? "auto" : "hidden";
    if (!needsExpanded) input.scrollTop = 0;

    screens.chat.style.setProperty("--composer-height", `${composerHeight}px`);
    composer.style.setProperty("--composer-height", `${composerHeight}px`);
    screens.chat.style.setProperty("--more-menu-left", "var(--chat-gutter)");
    sendButton.disabled = input.value.trim().length === 0;
  }

  function escapeHTML(value) {
    return value.replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function formatWineNames(text) {
    return escapeHTML(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>");
  }

  function addMessage(text, role, animate = true) {
    const article = document.createElement("article");
    article.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
    const paragraph = document.createElement("p");
    if (role === "assistant") paragraph.innerHTML = formatWineNames(text);
    else paragraph.textContent = text;
    article.appendChild(paragraph);
    if (animate && !reducedMotion) article.classList.add("is-entering");
    messageStack.appendChild(article);
    return article;
  }

  function addImageAttachment(file) {
    if (!file || !file.type.startsWith("image/")) return;
    hideQuickActions();
    const shouldFollow = nearBottom(messages, 120);
    const article = document.createElement("article");
    article.className = "message image-attachment is-entering";
    const image = document.createElement("img");
    const objectUrl = URL.createObjectURL(file);
    image.src = objectUrl;
    image.alt = "Imagen adjunta";
    image.decoding = "async";
    image.onload = () => URL.revokeObjectURL(objectUrl);
    article.appendChild(image);
    messageStack.appendChild(article);
    if (shouldFollow) scrollToLatest(true);
  }

  function nearBottom(element, threshold = 90) {
    return element.scrollHeight - element.scrollTop - element.clientHeight < threshold;
  }

  function scrollToLatest(force = false) {
    // El padding superior del contenedor messages reserva el respiro bajo el
    // isotipo también cuando el historial vuelve al inicio. El scroll al final
    // mantiene el comportamiento actual al enviar o recibir mensajes.
    // El scroll manual nunca se modifica por sí solo. Esta función solo se
    // invoca desde acciones que agregan contenido; force=true lleva siempre
    // la conversación al mensaje recién incorporado, aunque el usuario
    // estuviera leyendo mensajes anteriores.
    const shouldFollow = force || nearBottom(messages);
    if (!shouldFollow) return;

    const behavior = reducedMotion ? "auto" : "smooth";
    requestAnimationFrame(() => {
      messages.scrollTo({ top: messages.scrollHeight, behavior });
    });
  }

  function simulatedReply(userText) {
    const lower = userText.toLocaleLowerCase("es");
    if (lower.includes("presupuesto")) return "¡Claro! Podemos encontrar una opción que se ajuste a lo que quieres invertir. Para orientarte mejor, dime aproximadamente cuánto tienes pensado gastar.";
    if (lower.includes("ocasión") || lower.includes("ocasion")) return "¡Qué lindo momento! Para recomendarte un vino adecuado, cuéntame qué ocasión estás celebrando y si será una comida, una reunión o un regalo.";
    if (lower.includes("maridaje") || lower.includes("paella") || lower.includes("comida")) return "Para acompañar una paella, una opción interesante es **Campos de Solana Trivarietal Blanco**. Su perfil fresco puede acompañar bien los sabores del plato. También podemos explorar otras alternativas según tus preferencias.";
    return "¡Con gusto te ayudo! Para recomendarte el vino ideal, cuéntame un poco más sobre la ocasión, la comida que acompañará o el tipo de vino que prefieres.";
  }

  let sending = false;
  async function sendMessage(text = input.value.trim(), dismissKeyboard = false) {
    const value = text.trim();
    if (!value || sending) return;
    sending = true;
    // Cualquier vía de envío (botón o tecla Enter) cierra el teclado nativo
    // retirando el foco. VisualViewport acompaña la animación de cierre.
    input.blur();
    closeMoreMenu();
    hideQuickActions();
    addMessage(value, "user");
    input.value = "";
    updateComposer();
    input.placeholder = "Preguntar a Sol";

    // El envío siempre lleva al mensaje nuevo, incluso si el historial estaba
    // desplazado hacia arriba. No depende de la posición previa del scroll.
    scrollToLatest(true);
    sendButton.disabled = true;
    await sleep(520);

    addMessage(simulatedReply(value), "assistant");
    // Se vuelve a calcular el destino cuando aparece la respuesta de Sol para
    // mantener visible la interacción completa sobre el composer.
    scrollToLatest(true);
    sending = false;
  }

  let accessibilityCloseTimer = 0;

  function openAccessibility() {
    window.clearTimeout(accessibilityCloseTimer);
    closeMoreMenu();
    accessibilityPanel.hidden = false;
    accessibilityPanel.inert = false;
    accessibilityPanel.setAttribute("aria-hidden", "false");
    accessibilityTrigger.setAttribute("aria-expanded", "true");
    accessibilityPanel.classList.remove("is-closing");
    // La dirección RIGHT de Move In en Figma indica desplazamiento hacia la derecha:
    // el panel parte fuera del marco, por la izquierda.
    requestAnimationFrame(() => accessibilityPanel.classList.add("is-open"));
  }

  function closeAccessibility() {
    if (accessibilityPanel.hidden || accessibilityPanel.classList.contains("is-closing")) return;
    accessibilityTrigger.setAttribute("aria-expanded", "false");
    accessibilityPanel.inert = true;
    accessibilityPanel.setAttribute("aria-hidden", "true");
    accessibilityPanel.classList.remove("is-open");
    accessibilityPanel.classList.add("is-closing");

    // Figma define CLOSE sin parámetros de salida. Para cumplir la salida solicitada,
    // se refleja la entrada: 1 s y la misma curva Ease Out Back.
    const finishClose = () => {
      accessibilityPanel.hidden = true;
      accessibilityPanel.classList.remove("is-closing");
      accessibilityPanel.removeEventListener("transitionend", onCloseTransition);
    };
    const onCloseTransition = event => {
      if (event.target === accessibilityPanel && event.propertyName === "transform") finishClose();
    };
    accessibilityPanel.addEventListener("transitionend", onCloseTransition);
    accessibilityCloseTimer = window.setTimeout(finishClose, reducedMotion ? 20 : 1050);
  }

  let textSizeTimer;
  function setTextSize(size) {
    const isLarge = size === "large";
    window.clearTimeout(textSizeTimer);
    screens.chat.classList.add("is-text-transitioning");
    const assets = isLarge ? largeAssets : standardAssets;

    // Change only the typography/layout variant; preserve the current conversation and input value.
    screens.chat.classList.toggle("is-large", isLarge);
    sizeStandard.classList.toggle("is-selected", !isLarge);
    sizeLarge.classList.toggle("is-selected", isLarge);
    sizeStandard.setAttribute("aria-pressed", String(!isLarge));
    sizeLarge.setAttribute("aria-pressed", String(isLarge));

    $(".header-menu img").src = assets.menu;
    $(".composer-more img").src = assets.more;
    $(".send-button img").src = assets.send;
    $(".quick-maridaje img").src = assets.maridaje;
    $(".quick-presupuesto img").src = assets.presupuesto;
    $(".quick-ocasion img").src = assets.ocasion;

    // Wait one frame so scrollHeight reflects the newly applied font metrics.
    requestAnimationFrame(() => {
      updateComposer();
      input.scrollTop = 0;
      textSizeTimer = window.setTimeout(
        () => screens.chat.classList.remove("is-text-transitioning"),
        reducedMotion ? 0 : 400
      );
    });
  }

  let dictationTimer;
  function openDictationMessage() {
    window.clearTimeout(dictationTimer);
    dictationMessage.hidden = false;
    dictationMessage.setAttribute("aria-hidden", "false");
    dictationMessage.classList.remove("is-visible", "is-hiding");
    void dictationMessage.offsetWidth;
    dictationMessage.classList.add("is-visible");

    // Entrada y salida son disoluciones de 0,5 s; el SVG conserva su opacidad original al 100%.
    const beginExit = () => {
      dictationMessage.classList.remove("is-visible");
      dictationMessage.classList.add("is-hiding");
      if (reducedMotion) {
        dictationMessage.hidden = true;
        dictationMessage.classList.remove("is-hiding");
        dictationMessage.setAttribute("aria-hidden", "true");
      }
    };
    const startFigmaTimeout = () => {
      dictationTimer = window.setTimeout(beginExit, 1000);
    };
    if (reducedMotion) {
      dictationMessage.style.opacity = "1";
      startFigmaTimeout();
    } else {
      dictationMessage.addEventListener("animationend", function onDissolve(event) {
        if (event.animationName !== "dictation-dissolve" || dictationMessage.classList.contains("is-hiding")) return;
        dictationMessage.removeEventListener("animationend", onDissolve);
        startFigmaTimeout();
      });
      dictationMessage.addEventListener("animationend", function onExit(event) {
        if (event.animationName !== "dictation-dissolve-out" || !dictationMessage.classList.contains("is-hiding")) return;
        dictationMessage.removeEventListener("animationend", onExit);
        dictationMessage.hidden = true;
        dictationMessage.classList.remove("is-hiding");
        dictationMessage.setAttribute("aria-hidden", "true");
      });
    }
  }

  function openMoreMenu() {
    if (!moreMenu.hidden) {
      closeMoreMenu();
      return;
    }
    closeAccessibility();
    moreMenu.hidden = false;
    moreTrigger.setAttribute("aria-expanded", "true");
  }

  function closeMoreMenu() {
    moreMenu.hidden = true;
    moreTrigger.setAttribute("aria-expanded", "false");
  }

  continueButton.addEventListener("click", () => {
    if (continueButton.disabled) return;
    continueButton.disabled = true;
    showChat();
  });

  input.addEventListener("input", () => {
    if (input.value.length > 1200) {
      input.value = input.value.slice(0, 1200);
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(input);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    if (input.value.length > 0) hideQuickActions();
    updateComposer();
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input.value, true);
    }
  });
  sendButton.addEventListener("click", () => sendMessage());
  quickActions.addEventListener("click", event => {
    const button = event.target.closest("button[data-prompt]");
    if (!button) return;
    hideQuickActions();
    sendMessage(button.dataset.prompt);
  });

  accessibilityTrigger.addEventListener("click", openAccessibility);
  accessibilityClose.addEventListener("click", closeAccessibility);
  accessibilityPanel.addEventListener("click", event => {
    if (event.target === accessibilityPanel) closeAccessibility();
  });
  sizeStandard.addEventListener("click", () => setTextSize("standard"));
  sizeLarge.addEventListener("click", () => setTextSize("large"));
  $("#dictation-off").addEventListener("click", openDictationMessage);
  $("#dictation-on").addEventListener("click", openDictationMessage);

  // Evita que el botón + tome el foco al tocarlo mientras se escribe.
  // Así el contenteditable conserva el foco y el teclado nativo permanece abierto.
  moreTrigger.addEventListener("pointerdown", event => {
    if (document.activeElement === input) event.preventDefault();
  });
  moreTrigger.addEventListener("mousedown", event => {
    if (document.activeElement === input) event.preventDefault();
  });

  moreTrigger.addEventListener("click", openMoreMenu);
  $("#camera-option").addEventListener("click", () => {
    closeMoreMenu();
    cameraInput.click();
  });
  $("#gallery-option").addEventListener("click", () => {
    closeMoreMenu();
    galleryInput.click();
  });
  cameraInput.addEventListener("change", () => {
    addImageAttachment(cameraInput.files?.[0]);
    cameraInput.value = "";
  });
  galleryInput.addEventListener("change", () => {
    addImageAttachment(galleryInput.files?.[0]);
    galleryInput.value = "";
  });

  document.addEventListener("click", event => {
    if (!moreMenu.hidden && !moreMenu.contains(event.target) && !moreTrigger.contains(event.target)) closeMoreMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMoreMenu();
      closeAccessibility();
    }
  });

  // Recalcular el salto de línea y el alto del composer cuando cambia el ancho disponible.
  window.addEventListener("resize", () => requestAnimationFrame(() => {
    syncAgeLayout();
    updateComposer();
  }));
  if (document.fonts?.ready) document.fonts.ready.then(() => syncAgeLayout());

  // V11 — bloqueo del documento y coordinación con el visual viewport.
  // El marco compensa offsetTop únicamente para neutralizar el pan automático
  // que Safari/iOS puede aplicar al editor. Su altura de referencia no se
  // reduce con el teclado: solo se actualiza el bottom del bloque inferior.
  // Diagnóstico opcional: abrir la página con ?debug=1 muestra los valores del viewport.
  const debugBox = /[?&]debug=1/.test(location.search)
    ? Object.assign(document.createElement("pre"), { id: "debug-viewport" })
    : null;
  if (debugBox) document.body.appendChild(debugBox);

  const visualViewport = window.visualViewport;
  let layoutViewportHeight = 0;
  let viewportSyncFrame = 0;

  function readStableLayoutHeight() {
    // clientHeight es la referencia del layout viewport; innerHeight puede
    // reflejar el teclado en algunos navegadores móviles.
    const docHeight = document.documentElement.clientHeight || 0;
    const innerHeight = window.innerHeight || 0;
    return docHeight || innerHeight || appShell.clientHeight || 0;
  }

  function lockDocumentPosition() {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo(0, 0);
    }
    const root = document.documentElement;
    const body = document.body;
    if (root.scrollTop !== 0) root.scrollTop = 0;
    if (body.scrollTop !== 0) body.scrollTop = 0;
  }

  function captureLayoutViewport() {
    if (document.activeElement === input) return;
    const candidate = readStableLayoutHeight();
    if (candidate > 0) {
      layoutViewportHeight = candidate;
      appShell.style.setProperty("--app-layout-height", `${Math.round(candidate)}px`);
    }
  }

  captureLayoutViewport();

  // V16 — contrapeso del "salto" nativo de iOS al abrir el teclado.
  // Medido en video (60 fps): en el primer fotograma en que window.innerHeight
  // cae a (layout − teclado), WebKit desplaza TODA la página hacia abajo esa misma
  // distancia y la devuelve en ~221 ms con una curva ease. visualViewport no lo
  // reporta (offsetTop = 0), por eso no se puede leer: se contrarresta moviendo
  // el marco en sentido opuesto con la misma curva, de modo que el efecto neto
  // en pantalla es cero. Solo se activa en WebKit de iOS/iPadOS; ?jolt=0 lo apaga.
  const isIOSWebKit = /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const joltEnabled = isIOSWebKit && !/[?&]jolt=0/.test(location.search);
  const JOLT_MS = 221;
  const JOLT_BEZIER = [0.4086, 0.209, 0.6422, 1.0338];
  const joltCurve = (() => {
    const [x1, y1, x2, y2] = JOLT_BEZIER;
    const N = 200, xs = new Float32Array(N + 1), ys = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      xs[i] = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t;
      ys[i] = 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
    }
    return x => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0, hi = N;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] <= x) lo = mid; else hi = mid; }
      const f = (x - xs[lo]) / ((xs[hi] - xs[lo]) || 1);
      return ys[lo] + (ys[hi] - ys[lo]) * f;
    };
  })();
  let joltRunning = false;
  let joltFrame = 0;
  let prevInnerHeight = window.innerHeight;
  let lastJolt = 0;

  function setShellShift(px) {
    if (px === 0) appShell.style.removeProperty("translate");
    else appShell.style.setProperty("translate", `0 ${px.toFixed(2)}px`, "important");
  }

  // Física medida en el video (V16): durante el salto, Safari reduce la ventana web a
  // [349 … 775] px y la expande hasta [0 … 775] en ~221 ms. Lo anclado ARRIBA se
  // desplaza con el borde superior de esa ventana (el "salto"). El contrapeso deja
  // quieto lo anclado abajo (compositor, acciones rápidas), pero la franja superior
  // queda fuera de la ventana y Safari no la dibuja hasta que se expande: aparecía de
  // golpe. Por eso, mientras dura, la cabecera y el historial se atenúan a 0 y se
  // reintroducen con un fundido, en vez de deslizarse o aparecer recortados.
  function setJoltFade(on) {
    screens.chat.classList.toggle("is-kb-jolt", on);
  }

  function startJolt(distance) {
    joltRunning = true;
    lastJolt = distance;
    setJoltFade(true);
    const t0 = performance.now() - 8; // el desplazamiento nativo ya lleva ~medio fotograma
    const apply = now => {
      const progress = joltCurve((now - t0) / JOLT_MS);
      setShellShift(-distance * (1 - progress));
    };
    apply(performance.now());
    window.setTimeout(() => { if (!joltRunning) setJoltFade(false); }, JOLT_MS + 600);
    const step = now => {
      if (now - t0 >= JOLT_MS) {
        setShellShift(0);
        joltRunning = false;
        joltFrame = 0;
        // Un fotograma después de que la ventana recupere su tamaño: fundido de entrada.
        requestAnimationFrame(() => setJoltFade(false));
        return;
      }
      apply(now);
      joltFrame = requestAnimationFrame(step);
    };
    joltFrame = requestAnimationFrame(step);
  }

  function detectJolt() {
    const inner = window.innerHeight;
    const reference = layoutViewportHeight || readStableLayoutHeight();
    const shrink = reference - inner;
    const wasFull = prevInnerHeight >= reference - 5;
    prevInnerHeight = inner;
    if (!joltEnabled || joltRunning) return;
    if (document.activeElement !== input) return;
    if (wasFull && shrink > 90 && shrink < reference * 0.8) startJolt(shrink);
  }

  function syncMobileViewport() {
    const visualHeight = visualViewport?.height ?? window.innerHeight;
    // V14: NO se recorta a 0. Al abrir/cerrar el teclado iOS desplaza el visual
    // viewport por ENCIMA del layout viewport (offsetTop negativo, hasta -altura
    // del teclado) y la página entera cae y vuelve a subir. Con el valor real,
    // el marco lo contrarresta con translateY(offsetTop) y no se mueve.
    const rawTop = visualViewport?.offsetTop ?? 0;
    const visualTop = Math.round(rawTop * 2) / 2;
    const editorFocused = document.activeElement === input;

    if (!layoutViewportHeight) {
      layoutViewportHeight = readStableLayoutHeight();
    }

    // Safari desplaza el visual viewport para mantener el caret visible.
    // Compensamos ese offset en el marco raíz para que cabecera/fondo conserven
    // la misma coordenada visual. No se anima ni se altera su altura.
    appShell.style.setProperty(
      "--visual-viewport-top",
      `${Math.round(visualTop)}px`
    );
    // V12: el CSS contrarresta el pan de iOS con esta variable (ver styles.css).
    appShell.style.setProperty("--visual-pan-y", `${visualTop}px`);
    appShell.classList.toggle("is-panned", Math.abs(visualTop) > 1);
    if (debugBox) {
      debugBox.textContent =
        `vv.top ${rawTop.toFixed(1)}  vv.h ${visualHeight.toFixed(1)}\n` +
        `inner ${window.innerHeight}  layout ${layoutViewportHeight}\n` +
        `scrollY ${window.scrollY}  kb ${Math.max(0, layoutViewportHeight - visualHeight).toFixed(1)}\n` +
        `jolt ${joltEnabled ? (joltRunning ? "activo" : "listo") : "off"}  d ${lastJolt.toFixed(0)}`;
    }
    appShell.style.setProperty(
      "--app-layout-height",
      `${Math.round(layoutViewportHeight)}px`
    );

    // Como el marco raíz ya compensa offsetTop para permanecer fijo
    // respecto al borde visible superior, el inset inferior se calcula
    // únicamente con la diferencia entre la altura estable y la visual.
    const keyboardInset = Math.max(
      0,
      layoutViewportHeight - visualHeight
    );
    const keyboardOpen = editorFocused && keyboardInset > 90;
    screens.chat.classList.toggle("keyboard-open", keyboardOpen);

    if (keyboardOpen) {
      // El composer y las acciones rápidas comparten esta variable bottom.
      // El margen de 12 px es la separación visual respecto al teclado.
      screens.chat.style.setProperty(
        "--composer-bottom",
        `${Math.round(keyboardInset + 12)}px`
      );
    } else {
      screens.chat.style.setProperty(
        "--composer-bottom",
        "calc(28px + var(--safe-bottom))"
      );
    }

    lockDocumentPosition();
  }

  function queueViewportSync() {
    lockDocumentPosition();
    if (viewportSyncFrame) cancelAnimationFrame(viewportSyncFrame);
    viewportSyncFrame = requestAnimationFrame(() => {
      viewportSyncFrame = 0;
      syncMobileViewport();
    });
  }

  // V12: iOS anima el pan del visual viewport sin emitir un evento por frame.
  // Durante la animación del teclado se sincroniza en cada frame para que la
  // compensación (cabecera, isotipo, fondo) no quede ni un frame atrasada.
  let trackUntil = 0;
  let trackFrame = 0;
  function trackViewport(ms = 900) {
    trackUntil = performance.now() + ms;
    if (trackFrame) return;
    const step = () => {
      detectJolt();
      syncMobileViewport();
      if (performance.now() < trackUntil) trackFrame = requestAnimationFrame(step);
      else trackFrame = 0;
    };
    trackFrame = requestAnimationFrame(step);
  }

  input.addEventListener("focus", () => {
    trackViewport(1500);
    lockDocumentPosition();
    // Dos pasadas cubren el primer reajuste de Safari tras mostrar el teclado.
    queueViewportSync();
    requestAnimationFrame(queueViewportSync);
  });

  input.addEventListener("blur", () => {
    screens.chat.classList.remove("keyboard-open");
    trackViewport();
    queueViewportSync();
  });

  if (visualViewport) {
    const onVisualChange = () => { detectJolt(); trackViewport(700); queueViewportSync(); };
    visualViewport.addEventListener("resize", onVisualChange, { passive: true });
    visualViewport.addEventListener("scroll", onVisualChange, { passive: true });
  }

  window.addEventListener("scroll", lockDocumentPosition, {
    passive: true,
    capture: true
  });
  document.addEventListener("scroll", lockDocumentPosition, {
    passive: true,
    capture: true
  });

  window.addEventListener("resize", () => {
    detectJolt();
    if (document.activeElement !== input) captureLayoutViewport();
    queueViewportSync();
  }, { passive: true });

  window.addEventListener("orientationchange", () => {
    window.setTimeout(() => {
      if (document.activeElement !== input) captureLayoutViewport();
      lockDocumentPosition();
      queueViewportSync();
    }, 250);
  }, { passive: true });

  queueViewportSync();


  // V13 — foco del editor SIN el scroll/pan nativo de iOS.
  // Safari sube el visual viewport (y todo el marco) cuando enfoca un campo que
  // quedaría tapado por el teclado, y avisa a JS tarde, por lo que no se puede
  // compensar a tiempo. Aquí el toque se captura, y el foco se da por código con
  // preventScroll para que WebKit no desplace la página. La subida del compositor
  // la hace la transición de `bottom` (ver styles.css), no el pan del sistema.
  let tapStart = null;

  function placeCaretAt(x, y) {
    let range = null;
    if (document.caretRangeFromPoint) {
      range = document.caretRangeFromPoint(x, y);
    } else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (pos) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
        range.collapse(true);
      }
    }
    const selection = window.getSelection();
    if (!selection) return;
    if (!range || !input.contains(range.startContainer)) {
      range = document.createRange();
      range.selectNodeContents(input);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function focusEditorWithoutScroll(x, y) {
    input.focus({ preventScroll: true });
    placeCaretAt(x, y);
    lockDocumentPosition();
  }

  input.addEventListener("touchstart", event => {
    if (document.activeElement === input || event.touches.length !== 1) return;
    const touch = event.touches[0];
    tapStart = { x: touch.clientX, y: touch.clientY };
    event.preventDefault(); // evita el foco nativo (el que provoca el pan)
  }, { passive: false });

  input.addEventListener("touchend", event => {
    if (!tapStart) return;
    const touch = event.changedTouches[0];
    const { x, y } = tapStart;
    tapStart = null;
    if (Math.hypot(touch.clientX - x, touch.clientY - y) > 10) return;
    event.preventDefault();
    focusEditorWithoutScroll(touch.clientX, touch.clientY);
  }, { passive: false });

  input.addEventListener("touchcancel", () => { tapStart = null; });

  // El documento no se desplaza: el historial es el único scroll vertical.
  // El editor queda libre para selección de texto, caret y corrección nativa.
  document.addEventListener("touchmove", event => {
    const target = event.target;
    const inMessages = target instanceof Element && target.closest("#messages");
    const inEditor = target instanceof Element && target.closest(".composer-editor");
    if (!inMessages && !inEditor) event.preventDefault();
  }, { passive: false, capture: true });

  syncMobileViewport();

  // Safari iOS: bloquea el gesto de pellizco cuando el usuario pidió una vista fija.
  document.addEventListener("gesturestart", event => event.preventDefault(), { passive: false });
  document.addEventListener("gesturechange", event => event.preventDefault(), { passive: false });
  document.addEventListener("gestureend", event => event.preventDefault(), { passive: false });
  let lastTouchEnd = 0;
  document.addEventListener("touchend", event => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) event.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });

  runIntroSequence();
})();
