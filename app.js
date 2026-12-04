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
  const customKeyboard = $("#custom-keyboard");
  let keyboardMode = "upper";
  let keyboardOpen = false;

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
    menu: "assets/svg/accesibilidad/Boton_Menu.png",
    more: "assets/svg/accesibilidad/Boton_Mas.svg",
    send: "assets/svg/accesibilidad/Boton_Enviar.svg",
    maridaje: "assets/svg/accesibilidad/Boton_Maridaje.svg",
    presupuesto: "assets/svg/accesibilidad/Boton_Presupuesto.svg",
    ocasion: "assets/svg/accesibilidad/Boton_Ocasion.svg"
  };


  const keyboardRows = {
    top: customKeyboard.querySelector('[data-keyboard-row="top"]'),
    middle: customKeyboard.querySelector('[data-keyboard-row="middle"]'),
    third: customKeyboard.querySelector('[data-keyboard-row="third"]'),
    bottom: customKeyboard.querySelector('[data-keyboard-row="bottom"]')
  };

  function makeKeyboardKey(label, action, className = "", ariaLabel = label, iconSrc = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `keyboard-key ${className}`.trim();
    button.dataset.action = action;
    button.setAttribute("aria-label", ariaLabel || action);
    if (iconSrc) {
      const icon = document.createElement("img");
      icon.src = iconSrc;
      icon.alt = "";
      button.appendChild(icon);
    } else {
      button.textContent = label;
    }
    if (action === "letter") button.dataset.value = label;
    return button;
  }

  function renderKeyboard() {
    const numeric = keyboardMode === "numeric";
    const upper = keyboardMode === "upper";
    const top = numeric ? "1234567890".split("") : (upper ? "QWERTYUIOP" : "qwertyuiop").split("");
    const middle = numeric
      ? ["-", "/", ":", ";", "(", ")", "$", "&", "@", "“"]
      : (upper ? "ASDFGHJKLÑ" : "asdfghjklñ").split("");

    keyboardRows.top.replaceChildren(...top.map(char => makeKeyboardKey(char, "letter")));
    keyboardRows.middle.replaceChildren(...middle.map(char => makeKeyboardKey(char, "letter")));

    const third = keyboardRows.third;
    third.replaceChildren();

    if (numeric) {
      const blank = document.createElement("span");
      blank.className = "keyboard-key is-modifier is-blank";
      blank.setAttribute("aria-hidden", "true");
      third.appendChild(blank);
    } else {
      third.appendChild(makeKeyboardKey(
        "",
        "shift",
        "is-modifier is-shift",
        upper ? "Cambiar a minúsculas" : "Cambiar a mayúsculas",
        upper ? "assets/svg/keyboard-Shift-Active.svg" : "assets/svg/keyboard-Shift-Inactive.svg"
      ));
    }

    const letters = document.createElement("div");
    letters.className = `keyboard-row-letters${numeric ? " is-symbols" : ""}`;
    const thirdLetters = numeric
      ? [".", ",", "?", "!", "‘"]
      : (upper ? "ZXCVBNM" : "zxcvbnm").split("");
    thirdLetters.forEach(char => letters.appendChild(makeKeyboardKey(char, "letter")));
    third.appendChild(letters);

    third.appendChild(makeKeyboardKey(
      "",
      "delete",
      "is-modifier is-delete",
      "Borrar",
      "assets/svg/keyboard-Delete.svg"
    ));

    keyboardRows.bottom.replaceChildren(
      makeKeyboardKey(numeric ? "ABC" : "123", numeric ? "abc" : "numbers", "is-modifier", numeric ? "Volver a letras" : "Números y símbolos"),
      makeKeyboardKey("espacio", "space", "is-space", "Espacio"),
      makeKeyboardKey("intro", "enter", "is-modifier", "Salto de línea")
    );
  }

  function setKeyboardMode(mode) {
    if (keyboardMode === mode) return;
    const previousMode = keyboardMode;
    keyboardMode = mode;

    // Mayúsculas/minúsculas solo actualizan los textos existentes: no se
    // reconstruyen botones ni se interrumpe el ritmo de pulsación.
    if ((previousMode === "upper" && mode === "lower") ||
        (previousMode === "lower" && mode === "upper")) {
      customKeyboard.querySelectorAll('.keyboard-key[data-action="letter"]').forEach(key => {
        const current = key.dataset.value || key.textContent;
        const next = mode === "upper" ? current.toLocaleUpperCase("es") : current.toLocaleLowerCase("es");
        key.dataset.value = next;
        key.textContent = next;
      });
      const shift = customKeyboard.querySelector('.keyboard-key[data-action="shift"]');
      if (shift) {
        const upper = mode === "upper";
        shift.setAttribute("aria-label", upper ? "Cambiar a minúsculas" : "Cambiar a mayúsculas");
        const icon = shift.querySelector("img");
        if (icon) icon.src = upper
          ? "assets/svg/keyboard-Shift-Active.svg"
          : "assets/svg/keyboard-Shift-Inactive.svg";
      }
      return;
    }

    // El cambio letras/números sí altera la distribución y requiere renderizar filas.
    renderKeyboard();
  }

  function showCustomKeyboard() {
    if (!keyboardOpen) {
      keyboardOpen = true;
      if (input.value.length === 0) setKeyboardMode("upper");
      else setKeyboardMode("lower");
      screens.chat.classList.add("keyboard-open");
      customKeyboard.classList.add("is-open");
      customKeyboard.inert = false;
      customKeyboard.setAttribute("aria-hidden", "false");
    }
    if (document.activeElement !== input) {
      input.focus({ preventScroll: true });
    }
  }

  function hideCustomKeyboard(blur = true) {
    if (!keyboardOpen) {
      if (blur && document.activeElement === input) input.blur();
      return;
    }
    keyboardOpen = false;
    screens.chat.classList.remove("keyboard-open");
    customKeyboard.classList.remove("is-open");
    customKeyboard.inert = true;
    customKeyboard.setAttribute("aria-hidden", "true");
    if (blur && document.activeElement === input) input.blur();
  }

  function replaceInputValue(nextValue, caretPosition) {
    input.value = nextValue.slice(0, 1200);
    const position = Math.min(caretPosition, input.value.length);
    input.setSelectionRange(position, position);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (document.activeElement !== input) input.focus({ preventScroll: true });
  }

  function insertKeyboardText(text) {
    const value = input.value;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    if (value.length - (end - start) + text.length > 1200) return;
    replaceInputValue(value.slice(0, start) + text + value.slice(end), start + text.length);

    if (keyboardMode === "upper" && /^[A-ZÑ]$/.test(text)) {
      setKeyboardMode("lower");
    }
  }

  function deleteKeyboardText() {
    const value = input.value;
    let start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    if (start === end && start > 0) {
      const previousCharacter = Array.from(value.slice(0, start)).pop() || "";
      start -= previousCharacter.length || 1;
    }
    if (start === end) return;
    replaceInputValue(value.slice(0, start) + value.slice(end), start);
  }

  function handleKeyboardAction(action, value = "") {
    switch (action) {
      case "letter":
        insertKeyboardText(value);
        break;
      case "space":
        insertKeyboardText(" ");
        break;
      case "enter":
        insertKeyboardText("\n");
        break;
      case "delete":
        deleteKeyboardText();
        break;
      case "shift":
        setKeyboardMode(keyboardMode === "upper" ? "lower" : "upper");
        break;
      case "numbers":
        setKeyboardMode("numeric");
        break;
      case "abc":
        setKeyboardMode(input.value.length === 0 ? "upper" : "lower");
        break;
    }
  }

  function showOnly(screen) {
    Object.values(screens).forEach(item => {
      item.hidden = item !== screen;
      item.classList.remove("is-visible");
    });
    screen.classList.add("is-visible");
  }

  async function runIntroSequence() {
    await sleep(2000);
    if (reducedMotion) showOnly(screens.loadTwo);
    else {
      screens.loadOne.style.transition = "opacity 1.2s ease-out";
      screens.loadOne.style.opacity = "0";
      await sleep(1200);
      showOnly(screens.loadTwo);
    }
    await sleep(400);
    if (reducedMotion) showOnly(screens.age);
    else {
      screens.loadTwo.style.transition = "opacity .6s ease-out";
      screens.loadTwo.style.opacity = "0";
      await sleep(600);
      showOnly(screens.age);
    }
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
    const composerWidth = Math.min(isLarge ? 354 : 354, window.innerWidth - 36);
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
    screens.chat.style.setProperty(
      "--more-menu-left",
      hasContent ? "max(18px, calc((100% - 354px) / 2))" : "max(24px, calc((100% - 330px) / 2))"
    );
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
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    const caption = document.createElement("figcaption");
    const objectUrl = URL.createObjectURL(file);
    image.src = objectUrl;
    image.alt = `Imagen adjunta: ${file.name || "fotografía"}`;
    image.onload = () => URL.revokeObjectURL(objectUrl);
    caption.textContent = file.name || "Imagen adjunta";
    figure.append(image, caption);
    article.appendChild(figure);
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
  async function sendMessage(text = input.value.trim()) {
    const value = text.trim();
    if (!value || sending) return;
    sending = true;
    hideCustomKeyboard();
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
    hideCustomKeyboard();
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
    hideCustomKeyboard();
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

  customKeyboard.addEventListener("pointerdown", event => {
    // Mantiene el foco del textarea y evita que el navegador trate la tecla
    // como un control que debe robar el foco.
    event.preventDefault();
    const key = event.target.closest("button[data-action]");
    if (key) {
      key.classList.add("is-pressed");
      // La vibración es opcional: iOS y algunos navegadores no implementan vibrate().
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try { navigator.vibrate(8); } catch (_) { /* API no disponible o bloqueada */ }
      }
    }
  });
  const releaseKeyboardKey = event => {
    const key = event.target.closest?.("button[data-action]");
    if (key) key.classList.remove("is-pressed");
  };
  customKeyboard.addEventListener("pointerup", releaseKeyboardKey);
  customKeyboard.addEventListener("pointercancel", releaseKeyboardKey);
  customKeyboard.addEventListener("pointerleave", releaseKeyboardKey);
  customKeyboard.addEventListener("click", event => {
    // Importante: renderKeyboard() puede retirar el botón pulsado del DOM
    // al pasar de mayúsculas a minúsculas. Detener el bubbling evita que el
    // listener global interprete ese click como un toque fuera del teclado.
    event.stopPropagation();
    const key = event.target.closest("button[data-action]");
    if (!key) return;
    handleKeyboardAction(key.dataset.action, key.dataset.value || "");
  });

  continueButton.addEventListener("click", () => {
    if (continueButton.disabled) return;
    continueButton.disabled = true;
    showChat();
  });

  input.addEventListener("beforeinput", event => {
    // La entrada de texto se realiza exclusivamente desde el teclado de la interfaz.
    // inputmode="none" suprime el teclado del sistema; este guard cubre también
    // inserciones nativas o de dictado que intenten modificar el textarea.
    event.preventDefault();
  });
  let composerUpdateFrame = 0;
  function queueComposerUpdate() {
    if (composerUpdateFrame) return;
    composerUpdateFrame = requestAnimationFrame(() => {
      composerUpdateFrame = 0;
      updateComposer();
      // Keep the caret in view after a multi-line resize, without forcing a
      // synchronous scrollHeight read on every key event.
      if (document.activeElement === input && composer.classList.contains("is-multiline")) {
        input.scrollTop = input.scrollHeight;
      }
    });
  }

  input.addEventListener("input", () => {
    if (input.value.length > 0) hideQuickActions();
    queueComposerUpdate();
  });
  input.addEventListener("focus", showCustomKeyboard);
  input.addEventListener("click", showCustomKeyboard);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) insertKeyboardText("\n");
      else sendMessage();
      return;
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      deleteKeyboardText();
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      insertKeyboardText(event.key);
    }
  });
  composer.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage();
  });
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
    if (keyboardOpen && !composer.contains(event.target) && !customKeyboard.contains(event.target)) {
      hideCustomKeyboard();
    }
    if (!moreMenu.hidden && !moreMenu.contains(event.target) && !moreTrigger.contains(event.target)) closeMoreMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMoreMenu();
      closeAccessibility();
    }
  });

  // Recalcular el salto de línea y el alto del composer cuando cambia el ancho disponible.
  window.addEventListener("resize", () => requestAnimationFrame(updateComposer));

  // Teclado móvil: sincroniza el marco de la app con el Visual Viewport.
  // Esto funciona tanto si el navegador redimensiona el layout viewport como si
  // solo desplaza/reduce el visual viewport (Safari iOS y Chrome Android).
  if (window.visualViewport) {
    const viewport = window.visualViewport;
    let lastViewportHeight = 0;
    let lastViewportTop = 0;
    let keyboardScrollFrame = 0;

    const syncVisualViewport = (eventType = "resize") => {
      const currentHeight = viewport.height;
      const currentTop = viewport.offsetTop;
      const heightChanged = Math.abs(currentHeight - lastViewportHeight) > 1;
      const topChanged = Math.abs(currentTop - lastViewportTop) > 1;

      appShell.style.setProperty("--visual-viewport-height", `${currentHeight}px`);
      appShell.style.setProperty("--visual-viewport-top", `${currentTop}px`);

      lastViewportHeight = currentHeight;
      lastViewportTop = currentTop;

      if (!screens.chat.hidden && document.activeElement === input &&
          (heightChanged || (eventType === "focus" && topChanged))) {
        cancelAnimationFrame(keyboardScrollFrame);
        keyboardScrollFrame = requestAnimationFrame(() => scrollToLatest(true));
      }
    };

    syncVisualViewport("init");
    viewport.addEventListener("resize", () => syncVisualViewport("resize"), { passive: true });
    viewport.addEventListener("scroll", () => syncVisualViewport("scroll"), { passive: true });
    input.addEventListener("focus", () => {
      requestAnimationFrame(() => syncVisualViewport("focus"));
    });
  }

  // Safari iOS: bloquea el gesto de pellizco cuando el usuario pidió una vista fija.
  document.addEventListener("gesturestart", event => event.preventDefault(), { passive: false });

  renderKeyboard();
  runIntroSequence();
})();
