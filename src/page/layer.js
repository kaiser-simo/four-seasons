'use strict';
globalThis.FourSeasons ??= {};

// the see-through layer over the page, which everything is drawn on
// it is a page of the extension itself, so it keeps moving while the site is busy
FourSeasons.layer = (() => {
  const { state } = FourSeasons;

  const frame = document.createElement('iframe');
  frame.id = 'four-seasons';
  frame.src = chrome.runtime.getURL('src/layer/layer.html');
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');

  let port = null;
  let onReady = () => {};
  let onDropped = () => {};

  const tell = (message) => port?.postMessage(message);

  function onMessage({ data }) {
    if (data.balls) {
      state.balls = data.balls;
      state.piles = data.piles;
      // the layer waits for this, so nothing queues up while the site is busy
      tell({ gotThings: true });
    }
    if (data.dropped) onDropped();
  }

  // also runs when the site moves the frame, because that loads it again
  frame.addEventListener('load', () => {
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = onMessage;
    const extension = chrome.runtime.getURL('').slice(0, -1);
    frame.contentWindow.postMessage('four-seasons', extension, [channel.port2]);
    onReady();
  });

  function show() {
    if (!frame.isConnected) document.body.appendChild(frame);
    frame.style.visibility = 'visible';
    tell({ isRunning: true });
  }

  // hidden instead of removed, so the balls are still there when it comes back
  function hide() {
    frame.style.visibility = 'hidden';
    tell({ isRunning: false });
  }

  return {
    frame,
    tell,
    show,
    hide,
    listen(handlers) {
      ({ onReady, onDropped } = handlers);
    },
  };
})();
