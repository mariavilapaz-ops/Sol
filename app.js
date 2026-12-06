(() => {
  "use strict";

  // El Worker mantiene la API Key fuera del frontend.
  const GEMINI_WORKER_URL = "https://sol-gemini-api.mariavilapaz.workers.dev/chat";
  let conversationContents = [];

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

  async function addImageAttachment(file) {
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      addMessage("Por ahora puedo analizar imágenes JPG, PNG o WEBP. ¿Puedes compartirla en uno de esos formatos?", "assistant");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      addMessage("La imagen es demasiado pesada. Prueba con una fotografía más pequeña.", "assistant");
      return;
    }
    hideQuickActions();
    if (sending) return;
    sending = true;
    input.blur();
    closeMoreMenu();
    // Mostrar la fotografía real en el chat, conservando el cuadro cuadrado
    // definido en styles.css (.message.image-attachment). La imagen se procesa
    // visualmente en el navegador y se envía a Gemini como antes.
    const imageMessage = document.createElement("article");
    imageMessage.className = "message image-attachment user-message";
    const imagePreview = document.createElement("img");
    imagePreview.alt = "Fotografía adjunta";
    imagePreview.src = URL.createObjectURL(file);
    imagePreview.addEventListener("load", () => URL.revokeObjectURL(imagePreview.src), { once: true });
    imageMessage.appendChild(imagePreview);
    if (!reducedMotion) imageMessage.classList.add("is-entering");
    messageStack.appendChild(imageMessage);
    sendButton.disabled = true;
    scrollToLatest(true);
    try {
      const bitmap = await createImageBitmap(file);
      const maxSide = 1280;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.78));
      if (!blob) throw new Error("No pude preparar la fotografía. Inténtalo nuevamente.");
      if (blob.size > 1200 * 1024) throw new Error("La fotografía sigue siendo demasiado pesada. Prueba con otra imagen.");
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(new Error("No pude leer la fotografía."));
        reader.readAsDataURL(blob);
      });
      const userTurn = { role: "user", parts: [
        { text: "Analiza esta fotografía únicamente para identificar o leer información relacionada con vinos de Campos de Solana. Si no está relacionada con esos productos, indícalo amablemente y no hagas un análisis general." },
        { inlineData: { mimeType: "image/jpeg", data: base64 } }
      ] };
      conversationContents.push(userTurn);
      trimConversation();
      const reply = await requestGemini(conversationContents);
      conversationContents.push({ role: "model", parts: [{ text: reply }] });
      trimConversation();
      addMessage(reply, "assistant");
      scrollToLatest(true);
    } catch (error) {
      const last = conversationContents[conversationContents.length - 1];
      if (last?.role === "user" && last.parts?.some(part => part.inlineData)) conversationContents.pop();
      addMessage(error?.message || "No pude analizar la fotografía. Inténtalo nuevamente.", "assistant");
    } finally {
      sending = false;
      updateComposer();
      sendButton.disabled = input.value.trim().length === 0;
    }
  }
  function nearBottom(element, threshold = 90) {
    return element.scrollHeight - element.scrollTop - element.clientHeight < threshold;
  }

  function scrollToLatest(force = false) {
    const shouldFollow = force || nearBottom(messages);
    if (!shouldFollow) return;
    const behavior = reducedMotion ? "auto" : "smooth";
    requestAnimationFrame(() => {
      messages.scrollTo({ top: messages.scrollHeight, behavior });
    });
  }

  function trimConversation() {
    if (conversationContents.length > 12) {
      conversationContents = conversationContents.slice(-12);
      // El servicio espera que el historial empiece por un mensaje del usuario.
      while (conversationContents.length && conversationContents[0].role !== "user") {
        conversationContents.shift();
      }
    }
  }

  async function requestGemini(contents) {
    let response;
    try {
      response = await fetch(GEMINI_WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents })
      });
    } catch (_) {
      throw new Error("No pude conectar con Sol. Revisa tu conexión e inténtalo nuevamente.");
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `No pude completar la solicitud (HTTP ${response.status}).`);
    }
    if (typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("No pude generar una respuesta. Inténtalo nuevamente.");
    }
    return data.reply.trim();
  }

  let sending = false;
  async function sendMessage(text = input.value.trim(), dismissKeyboard = false) {
    const value = String(text || "").trim();
    if (!value || sending) return;
    sending = true;

    input.blur();
    closeMoreMenu();
    hideQuickActions();
    addMessage(value, "user");
    input.value = "";
    input.placeholder = "Preguntar a Sol";
    updateComposer();
    sendButton.disabled = true;
    scrollToLatest(true);

    try {
      conversationContents.push({ role: "user", parts: [{ text: value }] });
      trimConversation();
      const reply = await requestGemini(conversationContents);
      conversationContents.push({ role: "model", parts: [{ text: reply }] });
      trimConversation();
      addMessage(reply, "assistant");
      scrollToLatest(true);
    } catch (error) {
      const last = conversationContents[conversationContents.length - 1];
      if (last?.role === "user" && last.parts?.[0]?.text === value) {
        conversationContents.pop();
      }
      addMessage(error?.message || "Ocurrió un error al enviar tu mensaje.", "assistant");
    } finally {
      sending = false;
      updateComposer();
      sendButton.disabled = input.value.trim().length === 0;
    }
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

  // V15: iOS desplaza toda la página (salto de ~altura del teclado) cuando enfoca un
  // campo que quedaría TAPADO por el teclado. Si el compositor ya está elevado a
  // la altura esperada del teclado antes de enfocar, el campo queda visible y
  // WebKit no necesita revelarlo. La altura se aprende de la medición real
  // (por tamaño de pantalla) y se adapta a cualquier dispositivo u orientación.
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  let preliftUntil = 0;
  let preliftInset = 0;

  function kbKey() { return `sol-kb:${Math.round(layoutViewportHeight)}x${Math.round(window.innerWidth)}`; }
  function rememberKeyboard(px) {
    try { window.localStorage.setItem(kbKey(), String(Math.round(px))); } catch (_) {}
  }
  function guessKeyboard() {
    let stored = 0;
    try { stored = Number(window.localStorage.getItem(kbKey())) || 0; } catch (_) {}
    if (stored > 90) return stored;
    const h = layoutViewportHeight || readStableLayoutHeight();
    const w = window.innerWidth;
    const landscape = w > h;
    // Estimación: teclado ≈ 45 % del alto en vertical, ≈ 52 % en horizontal.
    return Math.round(Math.min(Math.max(h * (landscape ? 0.52 : 0.45), 220), 460));
  }
  function startPrelift() {
    if (!coarsePointer.matches || !visualViewport) return;
    preliftInset = guessKeyboard();
    preliftUntil = performance.now() + 900;
    screens.chat.classList.add("keyboard-open");
    screens.chat.style.setProperty("--composer-bottom", `${preliftInset + 12}px`);
    window.setTimeout(queueViewportSync, 950);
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
        `prelift ${performance.now() < preliftUntil ? preliftInset : "-"}  guess ${guessKeyboard()}`;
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
    const holdPrelift = editorFocused && !keyboardOpen && performance.now() < preliftUntil;

    screens.chat.classList.toggle("keyboard-open", keyboardOpen || holdPrelift);

    if (keyboardOpen) {
      // El composer y las acciones rápidas comparten esta variable bottom.
      // El margen de 12 px es la separación visual respecto al teclado.
      screens.chat.style.setProperty(
        "--composer-bottom",
        `${Math.round(keyboardInset + 12)}px`
      );
      if (keyboardInset > 150) rememberKeyboard(keyboardInset);
    } else if (holdPrelift) {
      screens.chat.style.setProperty("--composer-bottom", `${preliftInset + 12}px`);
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
      syncMobileViewport();
      if (performance.now() < trackUntil) trackFrame = requestAnimationFrame(step);
      else trackFrame = 0;
    };
    trackFrame = requestAnimationFrame(step);
  }

  input.addEventListener("focus", () => {
    trackViewport();
    lockDocumentPosition();
    // Dos pasadas cubren el primer reajuste de Safari tras mostrar el teclado.
    queueViewportSync();
    requestAnimationFrame(queueViewportSync);
  });

  input.addEventListener("blur", () => {
    preliftUntil = 0;
    screens.chat.classList.remove("keyboard-open");
    trackViewport();
    queueViewportSync();
  });

  if (visualViewport) {
    const onVisualChange = () => { trackViewport(700); queueViewportSync(); };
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
    startPrelift();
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
