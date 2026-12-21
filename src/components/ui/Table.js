// Table. Usage: Table({ columns: [{ key: 'ref', label: 'Order' }], rows: [{ ref: 'V-1001' }] })

import { h } from './dom.js';

/**
 * @typedef {Object} TableColumn
 * @property {string} key
 * @property {string} label
 * @property {'left'|'right'|'center'} [align]
 * @property {(row: any) => Node|string} [render]
 *
 * @typedef {Object} TableProps
 * @property {TableColumn[]} columns
 * @property {Record<string, any>[]} rows
 * @property {string} [caption]       Visible caption or screen-reader label.
 * @property {boolean} [dense]
 * @property {string} [emptyText]
 */

/**
 * @param {TableProps} props
 * @returns {HTMLDivElement}
 */
export function Table({ columns = [], rows = [], caption, dense = false, emptyText = 'Nothing here yet.' } = {}) {
  const table = h('table', { class: `table${dense ? ' table--dense' : ''}` });
  if (caption) table.append(h('caption', { class: 'table__caption' }, caption));
  table.append(
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        ...columns.map((col) =>
          h('th', { scope: 'col', style: col.align ? { textAlign: col.align } : null }, col.label)
        )
      )
    )
  );
  const tbody = h('tbody', {});
  if (!rows.length) {
    tbody.append(
      h(
        'tr',
        {},
        h('td', { class: 'table__empty', colspan: String(Math.max(1, columns.length)) }, emptyText)
      )
    );
  } else {
    for (const row of rows) {
      tbody.append(
        h(
          'tr',
          {},
          ...columns.map((col) =>
            h(
              'td',
              { style: col.align ? { textAlign: col.align } : null },
              col.render ? col.render(row) : row[col.key] == null ? '—' : String(row[col.key])
            )
          )
        )
      );
    }
  }
  table.append(tbody);
  return h('div', { class: 'table-wrap' }, table);
}

export default Table;
