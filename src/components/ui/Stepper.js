// Stepper. Usage: Stepper({ steps: [{ label: 'Payment' }, { label: 'Evidence' }], current: 1 })

import { h } from './dom.js';

/**
 * @typedef {Object} StepperProps
 * @property {{ label: string }[]} steps
 * @property {number} [current]  Zero-based index of the current step.
 */

/**
 * @param {StepperProps} props
 * @returns {HTMLOListElement}
 */
export function Stepper({ steps = [], current = 0 } = {}) {
  return h(
    'ol',
    { class: 'stepper' },
    ...steps.map((step, idx) =>
      h(
        'li',
        {
          class: `stepper__step${idx < current ? ' is-done' : ''}${idx === current ? ' is-current' : ''}`,
          'aria-current': idx === current ? 'step' : null,
        },
        h('span', { class: 'stepper__num', 'aria-hidden': 'true' }, idx < current ? '✓' : String(idx + 1)),
        h('span', { class: 'stepper__label' }, step.label)
      )
    )
  );
}

export default Stepper;
