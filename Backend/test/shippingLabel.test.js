import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { writeShippingLabelPdf } from '../src/modules/order/application/shippingLabel.pdf.js';

const label = {
  platformName: 'TurboCart', reference: 'TC10056789-A1B2', placedAt: new Date('2026-11-27T10:00:00Z'), awb: 'SR0123456789', courierName: 'BlueDart',
  trackingUrl: 'https://shiprocket.co/tracking/SR0123456789', collectPaise: null,
  to: { name: 'Rohit Sharma', line: 'House No. 42, Ward No. 5, Near Hanuman Mandir, Biaora', city: 'Rajgarh', state: 'Madhya Pradesh', pincode: '465674', phone: '+91 98765 43210' },
  seller: { name: 'Bengali Sweets', address: 'Main Road', city: 'Biaora', state: 'Madhya Pradesh', pincode: '465674' },
  items: [{ name: 'Rasgulla - 500 g', quantity: 1 }, { name: 'Kaju Katli - 250 g', quantity: 2 }],
};

const render = async (data) => {
  const stream = new PassThrough();
  const chunks = [];
  stream.on('data', (chunk) => chunks.push(chunk));
  const done = new Promise((resolve) => stream.on('end', resolve));
  await writeShippingLabelPdf(data, stream);
  await done;
  return Buffer.concat(chunks).toString('latin1');
};

test('the shipping label is always a single portrait 2:3 page, however long its contents', async () => {
  const long = 'Very long product or address text '.repeat(20);
  const stuffed = { ...label, collectPaise: 129_900, to: { ...label.to, name: long, line: long }, seller: { ...label.seller, name: long, address: long }, items: Array.from({ length: 25 }, () => ({ name: long, quantity: 3 })) };
  for (const data of [label, stuffed]) {
    const pdf = await render(data);
    assert.ok(pdf.startsWith('%PDF-'));
    assert.equal(pdf.match(/\/Type \/Page\b/g).length, 1);
    assert.match(pdf, /\/MediaBox \[0 0 360 540\]/);
  }
});
