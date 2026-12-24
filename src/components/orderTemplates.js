import {
  escapeHtml,
  formatDate,
  formatPrice,
  getNoteText,
  getOrderTypeLabel,
  getStatusLabel,
} from './utils';

export function buildOrderReceiptHtml(order, storeName = 'Bakmie Sa Wan') {
  const orderNote = getNoteText(order);
  const items = order.items || [];

  return `
    <html>
      <head>
        <title>Struk Pesanan ${escapeHtml(order.order_number)}</title>
        <style>
          body { font-family: monospace; padding: 20px; width: 300px; margin: 0 auto; color: #000; }
          .header { text-align: center; margin-bottom: 20px; }
          .header h2 { margin: 0 0 5px 0; font-size: 20px; }
          .header p { margin: 2px 0; font-size: 12px; }
          .item-row { margin-bottom: 6px; font-size: 12px; }
          .item { display: flex; justify-content: space-between; }
          .item-note { font-size: 11px; font-style: italic; padding-left: 12px; margin-top: 2px; }
          .order-note { border: 1px dashed #000; padding: 6px 8px; margin-top: 10px; font-size: 11px; }
          .total { display: flex; justify-content: space-between; margin-top: 15px; font-weight: bold; border-top: 1px dashed #000; padding-top: 10px; font-size: 14px; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>${escapeHtml(storeName)}</h2>
          <p>ID: ${escapeHtml(order.order_number)}</p>
          <p>${escapeHtml(formatDate(order.created_at))}</p>
          <p>${escapeHtml(getOrderTypeLabel(order.order_type))}${order.table_number ? ` - Meja ${escapeHtml(order.table_number)}` : ''}</p>
          ${order.customer_name ? `<p>Pemesan: ${escapeHtml(order.customer_name)}</p>` : ''}
        </div>
        <div class="items">
          ${items.map(i => {
            const itemNote = getNoteText(i);
            return `
              <div class="item-row">
                <div class="item">
                  <span>${i.quantity}x ${escapeHtml(i.menu_item?.name || 'Item Terhapus')}</span>
                  <span>${escapeHtml(formatPrice(i.price * i.quantity))}</span>
                </div>
                ${itemNote ? `<div class="item-note">Catatan: ${escapeHtml(itemNote)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
        ${orderNote ? `
          <div class="order-note">
            <strong>Catatan Pesanan:</strong><br />
            ${escapeHtml(orderNote)}
          </div>
        ` : ''}
        <div class="item" style="margin-top: 10px;">
          <span>Subtotal</span>
          <span>${escapeHtml(formatPrice(order.subtotal_amount || order.total_amount))}</span>
        </div>
        <div class="item">
          <span>Pajak (${escapeHtml(order.tax_rate ?? 10)}%)</span>
          <span>${escapeHtml(formatPrice(order.tax_amount || 0))}</span>
        </div>
        <div class="total">
          <span>Total Bayar</span>
          <span>${escapeHtml(formatPrice(order.total_amount))}</span>
        </div>
        <div class="footer">
          <p>Terima Kasih</p>
        </div>
        <script>
          window.onload = function() { window.print(); window.close(); }
        </script>
      </body>
    </html>
  `;
}

export function buildOrderDetailHtml(order) {
  const orderNote = getNoteText(order);
  const items = order.items || [];

  return `
    <div class="space-y-4">
      <div class="flex justify-between border-b border-border pb-4">
        <div>
          <p class="text-sm text-text-muted">ID Pesanan</p>
          <p class="font-bold">${escapeHtml(order.order_number || `#${order.id}`)}</p>
        </div>
        <div class="text-right">
          <p class="text-sm text-text-muted">Waktu</p>
          <p class="font-bold">${escapeHtml(formatDate(order.created_at))}</p>
        </div>
      </div>

      <div class="flex flex-wrap gap-6 border-b border-border pb-4">
        <div>
          <p class="text-sm text-text-muted">Tipe</p>
          <p class="font-bold">${escapeHtml(getOrderTypeLabel(order.order_type))}</p>
        </div>
        ${order.table_number ? `<div><p class="text-sm text-text-muted">Meja</p><p class="font-bold">${escapeHtml(order.table_number)}</p></div>` : ''}
        ${order.customer_name ? `<div><p class="text-sm text-text-muted">Pemesan</p><p class="font-bold">${escapeHtml(order.customer_name)}</p></div>` : ''}
        ${order.customer_phone ? `<div><p class="text-sm text-text-muted">No. HP</p><p class="font-bold">${escapeHtml(order.customer_phone)}</p></div>` : ''}
        <div>
          <p class="text-sm text-text-muted">Status</p>
          <p class="font-bold">${escapeHtml(getStatusLabel(order.status))}</p>
        </div>
      </div>

      ${orderNote ? `
        <div class="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 flex items-start gap-2.5 text-amber-800">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 mt-0.5 text-amber-600"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
          <div class="text-sm">
            <p class="font-bold text-amber-700">Catatan Pesanan</p>
            <p class="mt-0.5 whitespace-pre-wrap">${escapeHtml(orderNote)}</p>
          </div>
        </div>
      ` : ''}

      <div>
        <p class="font-bold mb-2">Item:</p>
        <div class="bg-surface border border-border rounded-lg divide-y divide-border">
          ${items.map(i => {
            const itemNote = getNoteText(i);
            return `
              <div class="p-3 flex justify-between items-start gap-4">
                <div class="flex gap-3">
                  <span class="font-bold shrink-0">${i.quantity}x</span>
                  <div>
                    <p class="font-medium text-text">${escapeHtml(i.menu_item?.name || 'Item Terhapus')}</p>
                    ${itemNote ? `<p class="text-xs text-amber-600 font-medium mt-1 italic">Catatan: ${escapeHtml(itemNote)}</p>` : ''}
                  </div>
                </div>
                <span class="font-semibold shrink-0">${escapeHtml(formatPrice(i.price * i.quantity))}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <div class="pt-4 border-t border-border space-y-2">
        <div class="flex justify-between text-text-muted text-sm">
          <span>Subtotal</span>
          <span>${escapeHtml(formatPrice(order.subtotal_amount || order.total_amount))}</span>
        </div>
        <div class="flex justify-between text-text-muted text-sm">
          <span>Pajak (${escapeHtml(order.tax_rate ?? 10)}%)</span>
          <span>${escapeHtml(formatPrice(order.tax_amount || 0))}</span>
        </div>
        <div class="flex justify-between items-center text-xl font-bold pt-2 border-t border-border">
          <span>Total Bayar</span>
          <span class="text-primary">${escapeHtml(formatPrice(order.total_amount))}</span>
        </div>
      </div>
    </div>
  `;
}
