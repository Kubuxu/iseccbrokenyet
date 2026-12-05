export function elapsed(since, now) {
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  const pair = (n) => String(n).padStart(2, '0');
  return `${Math.floor(seconds / 86400)}d ${pair(Math.floor(seconds / 3600) % 24)}:${pair(Math.floor(seconds / 60) % 60)}:${pair(seconds % 60)}`;
}

if (typeof document !== 'undefined') {
  const clocks = Array.from(document.querySelectorAll('.clock .elapsed'), (display) => {
    const since = Date.parse(display.parentElement.querySelector('time').dateTime);
    return { display, since };
  });
  const toggle = document.querySelector('.clock-toggle');
  if (toggle && clocks.length) {
    let timeout;
    const tick = () => {
      const now = Date.now();
      for (const { display, since } of clocks) display.textContent = elapsed(since, now);
      timeout = setTimeout(tick, 1000 - now % 1000);
    };
    toggle.addEventListener('click', () => {
      if (timeout === undefined) {
        tick();
        toggle.textContent = 'Pause';
      } else {
        clearTimeout(timeout);
        timeout = undefined;
        toggle.textContent = 'Resume';
      }
    });
    tick();
    for (const { display } of clocks) display.hidden = false;
    toggle.hidden = false;
  }
}
