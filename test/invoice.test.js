const { test } = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function assertFigures(order, expectedInvoice, expectedBilled) {
  const actual = invoice.computeInvoiceFigures(order);
  const billed = pricing.computeTotals(order.items, order.coupon);
  const { subtotal, discount, tax, cgst, sgst, total } = billed;

  assert.deepStrictEqual(actual, expectedInvoice);
  assert.deepStrictEqual({ subtotal, discount, tax, cgst, sgst, total }, expectedBilled);
}

test('invoice matches checkout GST and the capped SAVE10 discount', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [{ name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }]
  };
  const expectedBilled = {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5
  };

  assertFigures(order, {
    ...expectedBilled,
    rows: [
      { name: 'Groundnut Oil', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
    ]
  }, expectedBilled);

  // A reprint keeps the billed amounts if the current pricing rules differ.
  const savedOrder = { ...order, subtotal: 2240, discount: 0, tax: 112, total: 2352 };
  const reprint = invoice.computeInvoiceFigures(savedOrder);
  assert.deepStrictEqual({
    subtotal: reprint.subtotal, discount: reprint.discount, tax: reprint.tax,
    cgst: reprint.cgst, sgst: reprint.sgst, total: reprint.total
  }, {
    subtotal: 2240, discount: 0, tax: 112, cgst: 56, sgst: 56, total: 2352
  });
  assert.match(invoice.render(savedOrder), /Line GST uses current pricing rules/);
});

test('CURRENT BEHAVIOUR: #1001 invoice uses HSN slabs for missing gstRate', () => {
  // Saved order lines can carry an HSN without an explicit rate.
  const order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', hsn: '1006', price: 250, qty: 2 },
      { name: 'Ghee', hsn: '0405', price: 600, qty: 1 }
    ]
  };

  assertFigures(order, {
    subtotal: 1100, discount: 0, tax: 97, cgst: 48.5, sgst: 48.5, total: 1197,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 2, price: 250, gstPercent: 5, line: 500, lineTax: 25 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 600, gstPercent: 12, line: 600, lineTax: 72 }
    ]
  }, {
    subtotal: 1100, discount: 0, tax: 97, cgst: 48.5, sgst: 48.5, total: 1197
  });
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', () => {
  // Explicit rates isolate the coupon calculation from the rate fallback.
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', hsn: '1006', price: 250, qty: 2, gstRate: 5 },
      { name: 'Ghee', hsn: '0405', price: 500, qty: 1, gstRate: 12 }
    ]
  };

  assertFigures(order, {
    subtotal: 1000, discount: 100, tax: 76.5, cgst: 38.25, sgst: 38.25, total: 976.5,
    rows: [
      { name: 'Rice', sku: '-', hsn: '1006', qty: 2, price: 250, gstPercent: 5, line: 500, lineTax: 22.5 },
      { name: 'Ghee', sku: '-', hsn: '0405', qty: 1, price: 500, gstPercent: 12, line: 500, lineTax: 54 }
    ]
  }, {
    subtotal: 1000, discount: 100, tax: 76.5, cgst: 38.25, sgst: 38.25, total: 976.5
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice respects the SAVE10 cap', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [{ name: 'Tea', hsn: '0902', price: 560, qty: 4, gstRate: 18 }]
  };

  assertFigures(order, {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2,
    rows: [
      { name: 'Tea', sku: '-', hsn: '0902', qty: 4, price: 560, gstPercent: 18, line: 2240, lineTax: 376.2 }
    ]
  }, {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
});

test('CURRENT BEHAVIOUR: #1008 invoice matches billing at 18% without a coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', hsn: '0902', price: 200, qty: 2, gstRate: 18 },
      { name: 'Coffee', hsn: '0901', price: 200, qty: 1 }
    ]
  };

  assertFigures(order, {
    subtotal: 600, discount: 0, tax: 108, cgst: 54, sgst: 54, total: 708,
    rows: [
      { name: 'Tea', sku: '-', hsn: '0902', qty: 2, price: 200, gstPercent: 18, line: 400, lineTax: 72 },
      { name: 'Coffee', sku: '-', hsn: '0901', qty: 1, price: 200, gstPercent: 18, line: 200, lineTax: 36 }
    ]
  }, {
    subtotal: 600, discount: 0, tax: 108, cgst: 54, sgst: 54, total: 708
  });
});
