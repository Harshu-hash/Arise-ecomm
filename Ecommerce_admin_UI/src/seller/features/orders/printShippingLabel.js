import { downloadBlob } from '@core/utils/misc';
import { ordersApi } from './api/orders.api';

const FRAME_ID = 'shipping-label-print';

/** Fetches the parcel's label and opens the print dialog on it; browsers without a built-in PDF viewer (phones) download it. */
export async function printShippingLabel(id) {
  const blob = await ordersApi.shippingLabel(id);
  if (navigator.pdfViewerEnabled === false) return downloadBlob(blob, 'shipping-label.pdf');
  // the previous frame stays until now: removing it right after print() can cancel the open dialog
  const old = document.getElementById(FRAME_ID);
  if (old) {
    URL.revokeObjectURL(old.src);
    old.remove();
  }
  const frame = document.createElement('iframe');
  frame.id = FRAME_ID;
  frame.title = 'Shipping label';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.src = URL.createObjectURL(blob);
  frame.onload = () => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  document.body.appendChild(frame);
  return undefined;
}
