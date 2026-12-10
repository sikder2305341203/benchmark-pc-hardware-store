const fs = require('fs');
const path = require('path');

const DATA_DIR = __dirname;
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

const PROMO_CODES = {
  WELCOME10: {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    minSubtotal: 0,
    description: '10% off your order'
  },
  KOVA20: {
    code: 'KOVA20',
    type: 'percent',
    value: 20,
    minSubtotal: 150,
    description: '20% off orders of $150+'
  },
  FREESHIP: {
    code: 'FREESHIP',
    type: 'freeship',
    value: 0,
    minSubtotal: 0,
    description: 'Free express shipping on any order'
  }
};

function readProducts() {
  const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeProducts(products) {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
}

function readOrders() {
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');
    return [];
  }
  const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeOrders(orders) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

function validatePromo(codeInput, subtotal) {
  if (!codeInput) {
    return { valid: false, error: 'Please enter a promo code.' };
  }
  const normalized = String(codeInput).trim().toUpperCase();
  const promo = PROMO_CODES[normalized];
  if (!promo) {
    return { valid: false, error: `Promo code "${normalized}" is not recognized.` };
  }
  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      error: `${promo.code} requires a minimum subtotal of $${promo.minSubtotal}.`
    };
  }
  return { valid: true, promo };
}

function calculateTotals(subtotal, promoCode) {
  const roundedSubtotal = Math.round(subtotal * 100) / 100;
  let discount = 0;
  let freeShippingOverride = false;
  let appliedPromo = null;

  if (promoCode) {
    const check = validatePromo(promoCode, roundedSubtotal);
    if (check.valid) {
      appliedPromo = check.promo;
      if (check.promo.type === 'percent') {
        discount = Math.round(roundedSubtotal * (check.promo.value / 100) * 100) / 100;
      } else if (check.promo.type === 'freeship') {
        freeShippingOverride = true;
      }
    }
  }

  const discountedSubtotal = Math.max(0, roundedSubtotal - discount);
  const qualifiesFreeShipping = roundedSubtotal >= 100 || freeShippingOverride;
  const shipping = roundedSubtotal === 0 || qualifiesFreeShipping ? 0 : 12;
  const tax = Math.round(discountedSubtotal * 0.08 * 100) / 100;
  const total = Math.round((discountedSubtotal + shipping + tax) * 100) / 100;

  return {
    subtotal: roundedSubtotal,
    discount,
    shipping,
    tax,
    total,
    appliedPromo
  };
}

module.exports = {
  readProducts,
  writeProducts,
  readOrders,
  writeOrders,
  validatePromo,
  calculateTotals,
  PROMO_CODES
};
