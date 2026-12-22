// Countdown. Usage: Countdown({ dueAt: isoString })
// Shows a live time left to a deadline (for example the 72-hour seller reply window).
// Adds .is-urgent under 12 hours and .is-closed when the window has ended.

import { h } from '../ui/dom.js';

/**
 * @param {{ dueAt: string, className?: string }} props
 * @returns {HTMLSpanElement & { stop: () => void }}
 */
export function Countdown({ dueAt, className = '' }) {
  const el = h('span', { class: `countdown${className ? ` ${className}` : ''}`, role: 'timer' });
  const target = new Date(dueAt).getTime();
  let timer = null;

  function paint() {
    const left = target - Date.now();
    el.classList.toggle('is-urgent', left > 0 && left < 12 * 3600 * 1000);
    el.classList.toggle('is-closed', left <= 0);
    if (Number.isNaN(left) || left <= 0) {
      el.textContent = 'Window closed';
    } else {
      const totalMins = Math.floor(left / 60000);
      const days = Math.floor(totalMins / 1440);
      const hours = Math.floor((totalMins % 1440) / 60);
      const mins = totalMins % 60;
      if (days > 0) el.textContent = `${days}d ${hours}h left`;
      else if (hours > 0) el.textContent = `${hours}h ${mins}m left`;
      else el.textContent = `${Math.max(1, mins)}m left`;
    }
  }

  paint();
  timer = setInterval(() => {
    if (!el.isConnected) {
      clearInterval(timer);
      timer = null;
      return;
    }
    paint();
  }, 15000);

  el.stop = () => {
    if (timer) clearInterval(timer);
    timer = null;
  };
  return el;
}

export default Countdown;
