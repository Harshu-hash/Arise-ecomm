import bwipjs from 'bwip-js/node';
import PDFDocument from 'pdfkit';

// The portrait parcel label sellers stick on a package: 5 x 7.5 in on a sheet, and the same 2:3 shape as 4 x 6 in label paper. Everything is drawn on a 1024 x 1536 grid and scaled to the page.
// shortcut: the built-in Helvetica covers Latin text only; embed a Unicode font when names or addresses arrive in Indian scripts.

const PAGE = [360, 540]; // points
const SCALE = PAGE[0] / 1024;
const ORANGE = '#f97316';
const PURPLE = '#3b1a78';
const INK = '#000000';
const GREY = '#444444';
const MAX_ROWS = 3;

const printable = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

/** One line in a box of `width`: shrinks to fit (down to `min`), then cuts with an ellipsis. */
function line(doc, value, x, y, width, { size, min = size, bold = false, color = INK, align = 'left' }) {
  const text = printable(value);
  doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size).fillColor(color);
  const natural = doc.widthOfString(text);
  if (natural > width) doc.fontSize(Math.max(min, (size * width) / natural));
  doc.text(text, x, y, { width, align, height: doc.currentLineHeight(), ellipsis: true });
}

/** Wrapped text that must stay inside `height`: the font shrinks until it fits, so an address is not cut off. */
function block(doc, value, x, y, width, height, size, min) {
  const text = printable(value);
  doc.font('Helvetica').fillColor(INK);
  let fontSize = size;
  while (fontSize > min && doc.fontSize(fontSize).heightOfString(text, { width }) > height) fontSize -= 1;
  doc.fontSize(fontSize).text(text, x, y, { width, height, ellipsis: true });
}

const rule = (doc, x1, y1, x2, y2, width = 2) => doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(width).stroke(INK);

/** The platform name in the logo's two colours ("TurboCart" or "Turbo Cart" is split before the last word), centred on `center`. */
function brandName(doc, name, center, y, size, maxWidth) {
  const text = printable(name);
  const split = text.match(/^(.*(?:[a-z](?=[A-Z])|\s))(\S+)$/)?.[1].length ?? text.length;
  doc.font('Helvetica-BoldOblique').fontSize(size);
  doc.fontSize(Math.min(size, (size * maxWidth) / doc.widthOfString(text)));
  const x = center - doc.widthOfString(text) / 2;
  const head = text.slice(0, split);
  doc.fillColor(INK).text(head, x, y, { lineBreak: false });
  doc.fillColor(ORANGE).text(text.slice(split), x + doc.widthOfString(head), y, { lineBreak: false });
  return x;
}

function cartIcon(doc) {
  doc.save().strokeColor(ORANGE).lineWidth(12).lineCap('round').lineJoin('round');
  doc.moveTo(122, 62).lineTo(145, 64).lineTo(166, 122).lineTo(214, 122).lineTo(228, 78).lineTo(150, 78).stroke();
  [[86, 84, 128], [100, 104, 134], [86, 124, 126]].forEach(([from, y, to]) => doc.moveTo(from, y).lineTo(to, y).stroke());
  doc.circle(163, 142, 11).fill(ORANGE).circle(208, 142, 11).fill(ORANGE);
  doc.restore();
}

function header(doc, platformName) {
  const start = brandName(doc, platformName, 592, 54, 100, 660);
  doc.save().translate(start - 260, 8); // the cart sits just left of the name, however long it is
  cartIcon(doc);
  doc.restore();
  line(doc, 'Multi-Vendor', 54, 198, 420, { size: 34, color: GREY, align: 'center' });
  line(doc, 'Marketplace', 54, 240, 420, { size: 34, color: GREY, align: 'center' });
  rule(doc, 512, 194, 512, 276);
  line(doc, 'Delivered via', 550, 186, 420, { size: 30, color: GREY, align: 'center' });
  line(doc, 'Shiprocket', 550, 226, 420, { size: 54, bold: true, color: PURPLE, align: 'center' });
  rule(doc, 22, 300, 1002, 300);
}

function shipTo(doc, to) {
  doc.save().circle(76, 350, 24).fill(GREY).moveTo(55, 362).lineTo(76, 392).lineTo(97, 362).fill(GREY).circle(76, 350, 9).fill('#ffffff').restore();
  line(doc, 'Ship To', 124, 320, 400, { size: 32, bold: true, color: GREY });
  line(doc, to.name, 124, 364, 850, { size: 52, min: 34, bold: true });
  block(doc, `${to.line}, ${to.city}, ${to.state} - ${to.pincode}`, 124, 432, 850, 140, 40, 22);
  line(doc, `Phone: ${to.phone}`, 124, 582, 850, { size: 40, bold: true });
  rule(doc, 22, 646, 1002, 646);
}

const barcode = (options) => bwipjs.toBuffer({ ...options, paddingwidth: 0, paddingheight: 0 });

function awbPanel(doc, label, image) {
  line(doc, 'AWB (Shiprocket)', 50, 664, 480, { size: 32, bold: true, color: GREY });
  if (label.courierName) line(doc, `Courier: ${label.courierName}`, 540, 668, 434, { size: 28, color: GREY, align: 'right' });
  doc.image(image, 97, 716, { width: 830, height: 150 }); // the margins either side are the scanner's quiet zone
  line(doc, label.awb, 50, 878, 924, { size: 54, min: 28, bold: true, align: 'center' });
  rule(doc, 22, 948, 1002, 948);
}

const dateText = (date) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(date);

function sellerAndOrder(doc, label, qr) {
  doc.save().lineWidth(6).strokeColor(GREY).roundedRect(51, 998, 50, 40, 6).stroke().moveTo(51, 998).lineTo(59, 978).lineTo(93, 978).lineTo(101, 998).stroke().restore();
  const { seller } = label;
  line(doc, 'Sold By', 124, 966, 400, { size: 30, bold: true, color: GREY });
  line(doc, seller.name, 124, 1004, 850, { size: 40, min: 28, bold: true });
  // the full address: it is where the courier returns an undelivered parcel
  block(doc, [seller.address, seller.city, [seller.state, seller.pincode].filter(Boolean).join(' - ')].filter(Boolean).join(', '), 124, 1054, 850, 64, 30, 18);
  rule(doc, 22, 1130, 1002, 1130);

  const payment = label.collectPaise > 0 ? `COD - collect Rs. ${(label.collectPaise / 100).toFixed(2)}` : 'Prepaid';
  [['Order ID:', label.reference, true], ['Order Date:', dateText(label.placedAt)], ['Payment:', payment, true], ['Total Items:', label.items.reduce((sum, item) => sum + item.quantity, 0), true]]
    .forEach(([name, value, bold], index) => {
      const y = 1148 + index * 43;
      line(doc, name, 50, y, 190, { size: 32 });
      line(doc, value, 248, y, 500, { size: 34, min: 22, bold });
    });
  rule(doc, 770, 1142, 770, 1316);
  doc.image(qr, 800, 1141, { width: 176, height: 176 });
}

function itemTable(doc, items) {
  // one label is one page: when the lines do not all fit, the last row says how much is left (the invoice lists everything)
  const shown = items.length > MAX_ROWS ? items.slice(0, MAX_ROWS - 1) : items;
  const rest = items.slice(shown.length);
  const rows = shown.map((item, index) => [index + 1, item.name, item.quantity]);
  if (rest.length) rows.push(['', `+ ${rest.length} more products (see invoice)`, rest.reduce((sum, item) => sum + item.quantity, 0)]);

  const top = 1328;
  const headHeight = 36;
  const rowHeight = rows.length > 2 ? 27 : 40;
  const height = headHeight + rows.length * rowHeight;
  doc.rect(44, top, 936, headHeight).fill('#e5e7eb');
  doc.lineWidth(2).roundedRect(44, top, 936, height, 8).stroke(INK);
  [114, 860].forEach((x) => rule(doc, x, top, x, top + height));
  const cells = ([number, name, quantity], y, style) => {
    line(doc, number, 44, y, 70, { ...style, align: 'center' });
    line(doc, name, 134, y, 712, style);
    line(doc, quantity, 860, y, 120, { ...style, align: 'center' });
  };
  cells(['#', 'Product', 'Qty'], top + 6, { size: 28, bold: true });
  rows.forEach((row, index) => {
    const y = top + headHeight + index * rowHeight;
    rule(doc, 44, y, 980, y, 1);
    const size = rowHeight > 30 ? 28 : 23;
    cells(row, y + (rowHeight - size) / 2, { size, min: 20 });
  });
}

// Each handling icon is drawn around the centre given with it, then scaled into its footer column.
const ICONS = [
  { text: 'FRAGILE', left: 44, center: [121, 928], draw: (doc) => { // glass
    doc.moveTo(94, 888).lineTo(148, 888).lineTo(146, 916).quadraticCurveTo(121, 962, 96, 916).closePath().fill(INK);
    doc.moveTo(121, 938).lineTo(121, 966).moveTo(101, 968).lineTo(141, 968).stroke();
  } },
  { text: 'THIS SIDE UP', left: 240, center: [480, 920], draw: (doc) => { // arrows
    [462, 498].forEach((x) => doc.moveTo(x, 946).lineTo(x, 888).moveTo(x - 13, 902).lineTo(x, 886).lineTo(x + 13, 902).stroke());
    doc.moveTo(440, 953).lineTo(520, 953).stroke();
  } },
  { text: 'KEEP DRY', left: 486, center: [691, 917], draw: (doc) => { // umbrella
    doc.moveTo(652, 920).bezierCurveTo(658, 872, 724, 872, 730, 920).closePath().fill(INK);
    doc.moveTo(691, 920).lineTo(691, 942).quadraticCurveTo(682, 954, 673, 942).stroke();
  } },
  { text: 'HANDLE WITH CARE', left: 702, center: [898, 908], draw: (doc) => { // box held between two hands
    doc.rect(874, 880, 48, 36).stroke().moveTo(898, 880).lineTo(898, 896).stroke();
    doc.moveTo(856, 884).lineTo(856, 912).lineTo(886, 936).moveTo(940, 884).lineTo(940, 912).lineTo(910, 936).stroke();
  } },
];

function footer(doc, platformName) {
  // below the tallest item table: the handling icons in one row, then the thank-you line
  ICONS.forEach(({ text, left, center: [x, y], draw }) => {
    doc.save().translate(left + 28, 1475).scale(0.45).translate(-x, -y).lineWidth(6).strokeColor(INK).lineCap('round').lineJoin('round');
    draw(doc);
    doc.restore();
    line(doc, text, left + 60, 1467, 212, { size: 20, min: 15, bold: true });
  });
  line(doc, `Thank you for shopping on ${printable(platformName)}`, 44, 1499, 936, { size: 21, color: GREY, align: 'center' });
}

/**
 * Draws the label into `stream`. `label` is { platformName, reference, placedAt, awb, courierName, trackingUrl, collectPaise,
 * to: { name, line, city, state, pincode, phone }, seller: { name, address, city, state, pincode }, items: [{ name, quantity }] }.
 * The barcodes are made before anything is written, so a failure leaves `stream` untouched.
 */
export async function writeShippingLabelPdf(label, stream) {
  const [awbImage, qrImage] = await Promise.all([
    barcode({ bcid: 'code128', text: label.awb, scale: 4, height: 14 }),
    barcode({ bcid: 'qrcode', text: label.trackingUrl, scale: 6 }),
  ]);
  const doc = new PDFDocument({ size: PAGE, margin: 0, info: { Title: `Shipping label ${label.reference}` } });
  doc.pipe(stream);
  doc.scale(SCALE);
  doc.lineWidth(4).roundedRect(22, 16, 980, 1512, 32).stroke(INK);
  header(doc, label.platformName);
  shipTo(doc, label.to);
  awbPanel(doc, label, awbImage);
  sellerAndOrder(doc, label, qrImage);
  itemTable(doc, label.items);
  footer(doc, label.platformName);
  doc.end();
}
