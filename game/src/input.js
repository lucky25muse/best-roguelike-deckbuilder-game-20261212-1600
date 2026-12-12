// Keyboard and pointer input, queued so a click or press between two frames is never lost and
// never counted twice. The main loop drains the queue each frame. Clicks are kept in client
// coordinates; the renderer turns them into stage coordinates with toField().

export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;
export const ACTION_TOGGLE_DECK = 4;
export const ACTION_BACK = 8;

export function createInput(canvas) {
  const clicks = [];
  let actions = 0;
  let digit = null;

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push({ clientX: event.clientX, clientY: event.clientY });
    event.preventDefault();
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_END_TURN;
    } else if (event.code === 'KeyD') {
      if (!event.repeat) actions |= ACTION_TOGGLE_DECK;
    } else if (event.code === 'Escape' || event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_BACK;
    } else if (/^Digit[1-9]$/.test(event.code)) {
      digit = Number(event.code.slice(5));
    } else {
      return;
    }
    event.preventDefault();
  });

  return {
    /** The next click since the last drain, in client coordinates, or null. */
    takeClick() {
      return clicks.length ? clicks.shift() : null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeDigit() {
      const taken = digit;
      digit = null;
      return taken;
    },
  };
}
