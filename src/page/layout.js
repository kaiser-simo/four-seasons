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
    // claude's box is this low in a chat, but a taller one around it is a better match
    let lowBox = null;
    for (let depth = 0; element && element !== document.body && depth < 12; depth++) {
      const rect = element.getBoundingClientRect();
      const isBoxSized = rect.width > 260 && rect.height > 30 && rect.height < state.height * 0.8;
      if (isBoxSized && cornerRadius(element) >= 10) {
        if (rect.height > 50) return element;
        lowBox ??= element;
      }
      element = element.parentElement;
    }
    return lowBox ?? input;
  }

  // settings and other windows that open on top of the page
  function isDialogOpen() {
    if (/^#settings\b/.test(location.hash)) return true;
    const dialogs = document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"]');
    return [...dialogs].some((dialog) => {
      const { left, right, top, bottom, width } = dialog.getBoundingClientRect();
      const x = innerWidth / 2;
      const y = innerHeight / 2;
      const coversMiddle = left < x && right > x && top < y && bottom > y;
      // small menus use the same role, those can stay
      const isBig = width >= Math.min(400, innerWidth * 0.8);
      return (
        coversMiddle && isBig && dialog.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      );
    });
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

  // the closest element around the text that cuts off what sticks out, like a code block
  function findClipper(element) {
    while (element && element !== document.body) {
      if (getComputedStyle(element).overflow !== 'visible') return element;
      element = element.parentElement;
    }
    return null;
  }

  // text on the screen or at most one screen away, so a long chat stays fast
  function findNearbyText() {
    const { FILTER_ACCEPT, FILTER_REJECT, FILTER_SKIP, SHOW_ELEMENT, SHOW_TEXT } = NodeFilter;
    const visibility = { opacityProperty: true, visibilityProperty: true };
    const walker = document.createTreeWalker(document.body, SHOW_ELEMENT | SHOW_TEXT, (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.parentElement.checkVisibility(visibility) ? FILTER_ACCEPT : FILTER_SKIP;
      }
      const { top, bottom, height } = node.getBoundingClientRect();
      const isFarAway = height > 0 && (bottom < -state.height || top > state.height * 2);
      return isFarAway ? FILTER_REJECT : FILTER_SKIP;
    });

    const texts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      texts.push({ node, clipper: findClipper(node.parentElement) });
    }
    return texts;
  }

  function hasBackground(element) {
    const { backgroundColor, backgroundImage } = getComputedStyle(element);
    return backgroundImage !== 'none' || !/^transparent$|[,/] ?0\)$/.test(backgroundColor);
  }

  // solid things that text can scroll underneath, like the message box or a bar at the top
  // looks in only a few places, because asking what is on top is slow in a long chat
  function findCovers() {
    const box = state.messageBox?.getBoundingClientRect();
    const x = box?.width ? (box.left + box.right) / 2 : (state.sidebarRight + state.width) / 2;
    const covers = new Set();
    for (const y of [20, state.height / 2, box?.top + 12, state.height - 8]) {
      let element = Number.isFinite(y) ? document.elementFromPoint(x, y) : null;
      while (element && element !== document.body) {
        if (hasBackground(element)) covers.add(element);
        element = element.parentElement;
      }
    }
    return [...covers];
  }

  // the boxes around the lines of text you can see
  // only asks where text is, never what it says
  function findTextLines() {
    const lines = [];
    const range = document.createRange();
    const covers = state.covers.map((element) => ({ element, rect: element.getBoundingClientRect() }));
    const isCovered = (node, x, y) =>
      covers.some(({ element, rect }) => {
        const isInside = x > rect.left && x < rect.right && y > rect.top && y < rect.bottom;
        return isInside && !element.contains(node);
      });

    // many texts share a clipper, so each one is measured only once
    const clips = new Map([[null, new DOMRect(0, 0, state.width, state.height)]]);
    for (const { node, clipper } of state.nearbyText) {
      if (!node.isConnected) continue;
      if (!clips.has(clipper)) clips.set(clipper, clipper.getBoundingClientRect());
      const clip = clips.get(clipper);
      if (clip.bottom < 0 || clip.top > state.height) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        const left = Math.max(rect.left, clip.left, state.sidebarRight);
        const right = Math.min(rect.right, clip.right, state.width);
        const top = Math.max(rect.top, clip.top, 0);
        const bottom = Math.min(rect.bottom, clip.bottom, state.height);
        // text meant only for screen readers is squeezed into a single pixel
        if (right - left < 2 || bottom - top < 2) continue;
        if (isCovered(node, (left + right) / 2, (top + bottom) / 2)) continue;
        lines.push({ left, top, width: right - left, height: bottom - top });
      }
    }
    return lines;
  }

  function scanPage() {
    state.messageBox = findMessageBox();
    state.isDark = isPageDark();
    state.sidebarRight = findSidebarRight();
    state.messageBoxInset = findMessageBoxInset(state.messageBox);
    state.nearbyText = findNearbyText();
    state.covers = findCovers();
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

  return {
    cornerRadius,
    isDialogOpen,
    scanPage,
    findTextLines,
    resetTransform,
    resizeCanvas,
    openWidth,
    randomX,
    wrapAcross,
  };
})();
