'use strict';
globalThis.FourSeasons ??= {};

// finds out where things are on the page
FourSeasons.layout = (() => {
  const { state, canvas, ctx } = FourSeasons;

  const cornerRadius = (element) => parseFloat(getComputedStyle(element).borderTopLeftRadius);

  function findMessageInput() {
    const claudeInput = document.querySelector('[aria-label="Write your prompt to Claude"]');
    if (claudeInput) return claudeInput;

    // on other sites take the lowest text field, in a chat that is the message box
    let lowest = null;
    let lowestBottom = -1;
    for (const field of document.querySelectorAll('[contenteditable="true"], textarea')) {
      const rect = field.getBoundingClientRect();
      const isVisible = rect.width > 200 && rect.height > 0 && rect.top < state.height;
      if (isVisible && rect.bottom > lowestBottom) {
        lowest = field;
        lowestBottom = rect.bottom;
      }
    }
    return lowest;
  }

  // the rounded box around the text field, or the field itself if there is none
  function findMessageBox() {
    const input = findMessageInput();
    let element = input;
    for (let depth = 0; element && element !== document.body && depth < 12; depth++) {
      const rect = element.getBoundingClientRect();
      const isBoxSized = rect.width > 260 && rect.height > 50 && rect.height < state.height * 0.8;
      if (isBoxSized && cornerRadius(element) >= 10) return element;
      element = element.parentElement;
    }
    return input;
  }

  function isPageDark() {
    const background = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    if (background && background.length >= 3) {
      const [red, green, blue, alpha = 1] = background.map(Number);
      if (alpha > 0) return (red + green + blue) / 3 < 128;
    }

    // some sites paint no background of their own
    const colorScheme = getComputedStyle(document.documentElement).colorScheme;
    if (/^(only )?dark/.test(colorScheme)) return true;
    if (/^(only )?light$/.test(colorScheme)) return false;
    return matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function findSidebarRight() {
    const claudeHandle = document.querySelector('[aria-label="Resize sidebar"]')?.getBoundingClientRect();
    const isOpen = claudeHandle && claudeHandle.height > 0 && claudeHandle.right > 0;
    if (isOpen && claudeHandle.right < state.width * 0.6) return claudeHandle.right;

    // on other sites a sidebar is anything tall and narrow that is stuck to the left edge
    let right = 0;
    for (const y of [state.height / 2, state.height - 60]) {
      let element = document.elementFromPoint(3, y);
      while (element && element !== document.body) {
        const rect = element.getBoundingClientRect();
        const isTall = rect.height >= state.height * 0.85;
        if (rect.left <= 2 && isTall && rect.width < state.width * 0.45) right = Math.max(right, rect.right);
        element = element.parentElement;
      }
    }
    return right;
  }

  // keeps the pile off the curved ends of a pill-shaped box
  function findMessageBoxInset(box) {
    if (!box) return 1;
    const curve = Math.min(cornerRadius(box) || 0, box.offsetHeight / 2);
    return Math.max(1, curve * 0.55 - 8);
  }

  function scanPage() {
    state.messageBox = findMessageBox();
    state.isDark = isPageDark();
    state.sidebarRight = findSidebarRight();
    state.messageBoxInset = findMessageBoxInset(state.messageBox);
  }

  // undoes any moving, turning or scaling
  function resetTransform() {
    ctx.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
  }

  function resizeCanvas() {
    state.width = innerWidth;
    state.height = innerHeight;
    // more than 2 costs a lot of drawing for no visible gain
    state.pixelRatio = Math.min(2, devicePixelRatio || 1);
    canvas.width = state.width * state.pixelRatio;
    canvas.height = state.height * state.pixelRatio;
    resetTransform();
    state.nextScanAt = 0;
  }

  // the part of the page to the right of the sidebar
  const openWidth = () => state.width - state.floor.left;
  const randomX = () => state.floor.left + Math.random() * openWidth();

  // brings something that left on one side back in on the other
  // `extra` is how much further than the page width it jumps, so it comes back just out of sight
  function wrapAcross(thing, margin, extra) {
    const jump = openWidth() + extra;
    if (thing.x < state.floor.left - margin) thing.x += jump;
    else if (thing.x > state.width + margin) thing.x -= jump;
  }

  return { scanPage, resetTransform, resizeCanvas, openWidth, randomX, wrapAcross };
})();
