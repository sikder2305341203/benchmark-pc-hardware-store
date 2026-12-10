const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Administrator Credentials
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'BM2026';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'benchmark-hw-admin-session-token';

// Persistent JSON Storage Paths
const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

app.use(cors());
app.use(express.json());

// Ensure data directory and JSON files exist
function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRODUCTS_FILE)) {
    fs.writeFileSync(PRODUCTS_FILE, '[]', 'utf8');
  }
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, '[]', 'utf8');
  }
}

function readProducts() {
  ensureDataFiles();
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeProducts(products) {
  ensureDataFiles();
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf8');
}

function readOrders() {
  ensureDataFiles();
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  ensureDataFiles();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf8');
}

// Admin Auth Middleware
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = req.headers['x-admin-token'] || bearerToken;

  if (headerToken !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized administrator session.' });
  }
  next();
}

// ==================== PUBLIC STOREFRONT ROUTES ====================

// 1. Get Filtered & Sorted Hardware Catalog
app.get('/api/products', (req, res) => {
  const { category, brand, search, sort, inStock } = req.query;
  let items = readProducts();

  if (category && category !== 'All') {
    items = items.filter((p) => p.category.toLowerCase() === String(category).toLowerCase());
  }

  if (brand && brand !== 'All') {
    items = items.filter((p) => (p.brand || '').toLowerCase() === String(brand).toLowerCase());
  }

  if (inStock === 'true') {
    items = items.filter((p) => Number(p.stock) > 0);
  }

  if (search && String(search).trim()) {
    const q = String(search).trim().toLowerCase();
    items = items.filter((p) => {
      const specValues = Object.values(p.specs || {}).join(' ').toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        specValues.includes(q)
      );
    });
  }

  switch (sort) {
    case 'price-asc':
      items.sort((a, b) => Number(a.price) - Number(b.price));
      break;
    case 'price-desc':
      items.sort((a, b) => Number(b.price) - Number(a.price));
      break;
    case 'rating':
      items.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
      break;
    case 'newest':
      items.reverse();
      break;
    default:
      break;
  }

  res.json({ products: items });
});

// 2. Get Single Product Details
app.get('/api/products/:id', (req, res) => {
  const products = readProducts();
  const product = products.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Hardware component not found.' });
  }
  res.json({ product });
});

// 3. Submit Verified Customer Review
app.post('/api/products/:id/reviews', (req, res) => {
  const { author, rating, comment } = req.body || {};
  if (!author || !comment) {
    return res.status(400).json({ error: 'Reviewer name and comment are required.' });
  }

  const products = readProducts();
  const index = products.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const product = products[index];
  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const reviews = Array.isArray(product.reviews) ? product.reviews : [];

  reviews.unshift({
    id: `rev-${Date.now()}`,
    author: String(author).trim(),
    rating: numericRating,
    comment: String(comment).trim(),
    date: new Date().toISOString().split('T')[0]
  });

  const avgRating =
    reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length;

  product.reviews = reviews;
  product.reviewCount = reviews.length;
  product.rating = Number(avgRating.toFixed(1));

  products[index] = product;
  writeProducts(products);

  res.status(201).json({ product });
});

// 4. Category Counts
app.get('/api/categories', (_req, res) => {
  const products = readProducts();
  const counts = {};
  for (const p of products) {
    counts[p.category] = (counts[p.category] || 0) + 1;
  }
  const categories = [
    { name: 'All', count: products.length },
    ...Object.entries(counts).map(([name, count]) => ({ name, count }))
  ];
  res.json({ categories });
});

// 5. Partner Brand Counts
app.get('/api/brands', (_req, res) => {
  const products = readProducts();
  const counts = {};
  for (const p of products) {
    if (p.brand) {
      counts[p.brand] = (counts[p.brand] || 0) + 1;
    }
  }
  const brands = [
    { name: 'All', count: products.length },
    ...Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }))
  ];
  res.json({ brands });
});

// 6. Promo Code Validation
function validatePromoHandler(req, res) {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal) || 0;

  const PROMOS = {
    WELCOME10: { type: 'percent', value: 10, label: '10% off hardware order' },
    KOVA20: { type: 'percent', value: 20, label: '20% VIP hardware discount' },
    BENCHMARK15: { type: 'percent', value: 15, label: '15% custom rig discount' },
    FREESHIP: { type: 'shipping', value: 0, label: 'Free global express shipping' }
  };

  const promo = PROMOS[code];
  if (!promo) {
    return res.status(400).json({ error: 'Invalid or expired promo code.' });
  }

  const discount =
    promo.type === 'percent' ? Number(((subtotal * promo.value) / 100).toFixed(2)) : 0;

  res.json({
    valid: true,
    code,
    discount,
    freeShipping: promo.type === 'shipping',
    message: promo.label
  });
}

app.post('/api/promo/validate', validatePromoHandler);
app.post('/api/promos/validate', validatePromoHandler);

// 7. Place Customer Order (with Address, Phone & International Payment Method)
app.post('/api/orders', (req, res) => {
  const { customer, items, promoCode, paymentMethod } = req.body || {};

  if (!customer?.name || !customer?.email || !customer?.address) {
    return res
      .status(400)
      .json({ error: 'Full name, email address, and shipping address are required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your build cart is empty.' });
  }

  const products = readProducts();
  const resolvedItems = [];
  let subtotal = 0;

  for (const entry of items) {
    const pid = entry.productId || entry.id;
    const product = products.find((p) => p.id === pid);
    if (!product) {
      return res.status(404).json({ error: `Component ${pid} is no longer available.` });
    }
    const qty = Math.max(1, Number(entry.quantity) || 1);
    if (product.stock < qty) {
      return res
        .status(400)
        .json({ error: `Insufficient stock for ${product.name} (${product.stock} left).` });
    }
    product.stock -= qty;
    subtotal += Number(product.price) * qty;
    resolvedItems.push({
      productId: product.id,
      name: product.name,
      variant: entry.variant || 'Retail Box',
      price: Number(product.price),
      quantity: qty
    });
  }

  const code = String(promoCode || '').trim().toUpperCase();
  let discount = 0;
  let shipping = subtotal >= 150 ? 0 : 12;

  if (code === 'WELCOME10') discount = subtotal * 0.1;
  else if (code === 'KOVA20') discount = subtotal * 0.2;
  else if (code === 'BENCHMARK15') discount = subtotal * 0.15;
  else if (code === 'FREESHIP') shipping = 0;

  const total = Math.max(0, subtotal - discount + shipping);

  const newOrder = {
    orderNumber: `BM-${Date.now().toString().slice(-6)}`,
    status: 'Confirmed',
    paymentMethod: paymentMethod || 'Credit / Debit Card (Visa / Mastercard)',
    customer: {
      name: String(customer.name).trim(),
      email: String(customer.email).trim(),
      phone: String(customer.phone || '').trim(),
      address: String(customer.address).trim()
    },
    items: resolvedItems,
    pricing: {
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(discount.toFixed(2)),
      shipping: Number(shipping.toFixed(2)),
      total: Number(total.toFixed(2))
    },
    createdAt: new Date().toISOString()
  };

  writeProducts(products);
  const orders = readOrders();
  orders.unshift(newOrder);
  writeOrders(orders);

  res.status(201).json({ order: newOrder });
});

// 8. Track Order by Order Number
app.get('/api/orders/:orderNumber', (req, res) => {
  const target = String(req.params.orderNumber || '').trim().toUpperCase();
  const emailQuery = String(req.query.email || '').trim().toLowerCase();
  const orders = readOrders();
  const order = orders.find((o) => String(o.orderNumber).toUpperCase() === target);

  if (!order) {
    return res.status(404).json({ error: 'No order found with that order number.' });
  }
  if (emailQuery && String(order.customer?.email || '').toLowerCase() !== emailQuery) {
    return res.status(403).json({ error: 'Email address does not match this order.' });
  }

  res.json({ order });
});

// ==================== ADMIN BACK-OFFICE ROUTES ====================

// 9. Admin Login
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid administrator credentials.' });
  }
  res.json({ token: ADMIN_TOKEN });
});

// 10. Admin Telemetry & Revenue Stats
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const products = readProducts();
  const orders = readOrders();

  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + Number(o.pricing?.total || 0), 0);

  const totalUnits = products.reduce((sum, p) => sum + Number(p.stock || 0), 0);
  const lowStockItems = products.filter((p) => Number(p.stock) <= 5);

  res.json({
    totalRevenue,
    totalOrders: orders.length,
    totalProducts: products.length,
    totalUnits,
    lowStockCount: lowStockItems.length,
    lowStockItems: lowStockItems.map((p) => ({ id: p.id, name: p.name, stock: p.stock }))
  });
});

// 11. Admin View All Orders
app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = readOrders();
  res.json({ orders });
});

// 12. Admin Update Order Status (Auto-Restores Stock if Cancelled)
function updateOrderStatusHandler(req, res) {
  const { status } = req.body || {};
  const target = String(req.params.orderNumber || '').trim().toUpperCase();
  const orders = readOrders();
  const index = orders.findIndex((o) => String(o.orderNumber).toUpperCase() === target);

  if (index === -1) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  const order = orders[index];
  const prevStatus = order.status;
  order.status = status;

  if (status === 'Cancelled' && prevStatus !== 'Cancelled') {
    const products = readProducts();
    for (const item of order.items || []) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Number(prod.stock || 0) + Number(item.quantity || 1);
      }
    }
    writeProducts(products);
  }

  orders[index] = order;
  writeOrders(orders);
  res.json({ order });
}

app.patch('/api/admin/orders/:orderNumber', requireAdmin, updateOrderStatusHandler);
app.put('/api/admin/orders/:orderNumber', requireAdmin, updateOrderStatusHandler);
app.patch('/api/admin/orders/:orderNumber/status', requireAdmin, updateOrderStatusHandler);
app.put('/api/admin/orders/:orderNumber/status', requireAdmin, updateOrderStatusHandler);

// 13. Admin Publish New Hardware SKU
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const {
    name,
    brand,
    category,
    badge,
    price,
    originalPrice,
    stock,
    image,
    description,
    specs
  } = req.body || {};

  if (!name || !brand || !category || price === undefined) {
    return res
      .status(400)
      .json({ error: 'Component name, brand, category, and price are required.' });
  }

  const resolvedImage =
    String(image || '').trim() ||
    'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=800&q=80';

  const products = readProducts();
  const newProduct = {
    id: `bm-${Date.now()}`,
    name: String(name).trim(),
    brand: String(brand).trim(),
    category: String(category).trim(),
    badge: badge ? String(badge).trim() : '',
    price: Number(price),
    ...(originalPrice ? { originalPrice: Number(originalPrice) } : {}),
    stock: Math.max(0, Number(stock) || 0),
    image: resolvedImage,
    images: [resolvedImage],
    description: String(description || '').trim(),
    specs: specs || {},
    rating: 5.0,
    reviewCount: 0,
    reviews: []
  };

  products.unshift(newProduct);
  writeProducts(products);

  res.status(201).json({ product: newProduct });
});

// 14. Admin Edit Existing Product (Price, Stock, Image + Images Array, Specs, Details)
function updateProductHandler(req, res) {
  const products = readProducts();
  const index = products.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const current = products[index];
  const updates = req.body || {};

  const updated = {
    ...current,
    ...(updates.name !== undefined ? { name: String(updates.name).trim() } : {}),
    ...(updates.brand !== undefined ? { brand: String(updates.brand).trim() } : {}),
    ...(updates.category !== undefined ? { category: String(updates.category).trim() } : {}),
    ...(updates.badge !== undefined ? { badge: String(updates.badge).trim() } : {}),
    ...(updates.price !== undefined ? { price: Number(updates.price) } : {}),
    ...(updates.stock !== undefined ? { stock: Math.max(0, Number(updates.stock)) } : {}),
    ...(updates.description !== undefined
      ? { description: String(updates.description).trim() }
      : {}),
    ...(updates.specs !== undefined ? { specs: updates.specs } : {})
  };

  if (updates.image !== undefined) {
    const cleanImg = String(updates.image).trim();
    updated.image = cleanImg;
    updated.images =
      Array.isArray(current.images) && current.images.length > 0
        ? [cleanImg, ...current.images.slice(1)]
        : [cleanImg];
  }

  if (updates.originalPrice === null || updates.originalPrice === '') {
    delete updated.originalPrice;
  } else if (updates.originalPrice !== undefined) {
    updated.originalPrice = Number(updates.originalPrice);
  }

  products[index] = updated;
  writeProducts(products);

  res.json({ product: updated });
}

app.put('/api/admin/products/:id', requireAdmin, updateProductHandler);
app.patch('/api/admin/products/:id', requireAdmin, updateProductHandler);

// 15. Admin Delete Product
app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const products = readProducts();
  const next = products.filter((p) => p.id !== req.params.id);
  if (next.length === products.length) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  writeProducts(next);
  res.json({ success: true });
});

// Serve Built React Frontend in Production (Supports /admin SPA route)
const clientDist = path.join(__dirname, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`BENCHMARK Hardware API running on http://localhost:${PORT}`);
});