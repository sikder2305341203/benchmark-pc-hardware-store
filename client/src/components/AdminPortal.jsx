import { useCallback, useEffect, useState } from 'react';
import {
  adminLogin,
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminOrders,
  fetchAdminStats,
  updateAdminOrderStatus,
  updateAdminProduct
} from '../api';

const CATEGORIES = ['CPU', 'Motherboard', 'RAM', 'GPU', 'Storage', 'PSU', 'Case'];

const CATEGORY_IMAGES = {
  CPU: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=800&q=80',
  Motherboard: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80',
  RAM: 'https://images.unsplash.com/photo-1562976540-1502c2145186?w=800&q=80',
  GPU: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800&q=80',
  Storage: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800&q=80',
  PSU: 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?w=800&q=80',
  Case: 'https://images.unsplash.com/photo-1587202372616-b43abea06c2a?w=800&q=80'
};

const KNOWN_BRANDS = [
  'AMD', 'Intel', 'ASUS', 'MSI', 'Gigabyte', 'ASRock', 'CORSAIR', 'G.Skill',
  'Kingston', 'TeamGroup', 'NVIDIA', 'ZOTAC', 'Sapphire', 'XFX', 'Samsung',
  'Western Digital', 'Crucial', 'Seasonic', 'be quiet!', 'Cooler Master',
  'Lian Li', 'Fractal Design', 'Phanteks'
];

export default function AdminPortal({
  allProducts,
  onCatalogChanged,
  onExitAdmin
}) {
  const [token, setToken] = useState(() => sessionStorage.getItem('bm_admin_token') || '');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState('inventory'); // 'inventory' | 'add' | 'orders' | 'overview'
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [invSearch, setInvSearch] = useState('');
  const [bannerMsg, setBannerMsg] = useState('');

  // Add Product Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('CORSAIR');
  const [category, setCategory] = useState('CPU');
  const [badge, setBadge] = useState('New Release');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('15');
  const [image, setImage] = useState('');
  const [description, setDescription] = useState('');

  // Dynamic Hardware Specs State (Add Form)
  const [socket, setSocket] = useState('AM5');
  const [memoryType, setMemoryType] = useState('DDR5');
  const [formFactor, setFormFactor] = useState('ATX');
  const [cores, setCores] = useState('8C / 16T');
  const [clock, setClock] = useState('4.5 GHz Boost');
  const [vram, setVram] = useState('16GB GDDR6');
  const [capacity, setCapacity] = useState('32GB (2x16GB)');
  const [speed, setSpeed] = useState('6000 MT/s');
  const [wattage, setWattage] = useState('850');
  const [efficiency, setEfficiency] = useState('80+ Gold');
  const [tdp, setTdp] = useState('65');
  const [tier, setTier] = useState('7');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit Existing Product Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const notify = (msg) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 3500);
  };

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    try {
      const [statsRes, ordersRes] = await Promise.all([
        fetchAdminStats(token),
        fetchAdminOrders(token)
      ]);
      setStats(statsRes);
      setOrders(ordersRes.orders || []);
    } catch (err) {
      if (err.message.toLowerCase().includes('unauthorized')) {
        sessionStorage.removeItem('bm_admin_token');
        setToken('');
      }
    }
  }, [token]);

  useEffect(() => {
    loadAdminData();
    if (!token || tab !== 'orders') return;
    const interval = setInterval(loadAdminData, 10000);
    return () => clearInterval(interval);
  }, [loadAdminData, token, tab]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await adminLogin(password);
      sessionStorage.setItem('bm_admin_token', res.token);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('bm_admin_token');
    setToken('');
  };

  const buildSpecsPayload = () => {
    switch (category) {
      case 'CPU':
        return { socket, memoryType, cores, clock, tdp: Number(tdp) || 65, tier: Number(tier) || 6 };
      case 'Motherboard':
        return { socket, memoryType, formFactor, maxMemory: '192GB', tdp: Number(tdp) || 35 };
      case 'RAM':
        return { memoryType, capacity, speed, tdp: Number(tdp) || 12 };
      case 'GPU':
        return { vram, interface: 'PCIe 4.0 x16', tdp: Number(tdp) || 200, tier: Number(tier) || 7 };
      case 'Storage':
        return { capacity, interface: 'M.2 PCIe 4.0 x4', readSpeed: speed, tdp: Number(tdp) || 8 };
      case 'PSU':
        return { wattage: Number(wattage) || 750, efficiency, modular: 'Fully Modular', tdp: 0 };
      case 'Case':
        return {
          formFactor,
          supportedBoards:
            formFactor === 'ATX'
              ? ['ATX', 'mATX', 'Mini-ITX']
              : formFactor === 'mATX'
              ? ['mATX', 'Mini-ITX']
              : ['Mini-ITX'],
          color: 'Matte Black',
          tdp: 0
        };
      default:
        return {};
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await createAdminProduct(token, {
        name,
        brand,
        category,
        badge,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        stock: Number(stock),
        image: image.trim() || CATEGORY_IMAGES[category],
        description,
        specs: buildSpecsPayload()
      });
      const publishedName = name;
      setName('');
      setPrice('');
      setOriginalPrice('');
      setDescription('');
      setImage('');
      notify(`Published "${publishedName}" to live BENCHMARK storefront.`);
      await onCatalogChanged();
      await loadAdminData();
      setTab('inventory');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (product) => {
    setEditError('');
    setEditingProduct({
      id: product.id,
      name: product.name || '',
      brand: product.brand || '',
      category: product.category || 'CPU',
      badge: product.badge || '',
      price: product.price ?? '',
      originalPrice: product.originalPrice ?? '',
      stock: product.stock ?? 0,
      image: product.image || '',
      description: product.description || '',
      specs: { ...(product.specs || {}) }
    });
  };

  const handleEditSpecChange = (key, value) => {
    setEditingProduct((prev) => ({
      ...prev,
      specs: {
        ...prev.specs,
        [key]: value
      }
    }));
  };

  const handleSaveEditProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    setEditSaving(true);
    setEditError('');

    try {
      const cleanedSpecs = { ...editingProduct.specs };
      if (cleanedSpecs.tdp !== undefined) cleanedSpecs.tdp = Number(cleanedSpecs.tdp) || 0;
      if (cleanedSpecs.wattage !== undefined) cleanedSpecs.wattage = Number(cleanedSpecs.wattage) || 0;
      if (cleanedSpecs.tier !== undefined) cleanedSpecs.tier = Number(cleanedSpecs.tier) || 5;

      await updateAdminProduct(token, editingProduct.id, {
        name: editingProduct.name.trim(),
        brand: editingProduct.brand.trim(),
        category: editingProduct.category,
        badge: editingProduct.badge.trim(),
        price: Number(editingProduct.price),
        originalPrice:
          editingProduct.originalPrice !== '' && editingProduct.originalPrice !== null
            ? Number(editingProduct.originalPrice)
            : null,
        stock: Number(editingProduct.stock),
        image: editingProduct.image.trim() || CATEGORY_IMAGES[editingProduct.category],
        description: editingProduct.description.trim(),
        specs: cleanedSpecs
      });

      const updatedName = editingProduct.name;
      setEditingProduct(null);
      notify(`Saved changes for "${updatedName}" — live storefront updated.`);
      await onCatalogChanged();
      await loadAdminData();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditSaving(false);
    }
  };

  const handleQuickRestock = async (product, delta) => {
    try {
      const nextStock = Math.max(0, Number(product.stock) + delta);
      await updateAdminProduct(token, product.id, { stock: nextStock });
      notify(`Updated ${product.name} stock to ${nextStock} units.`);
      await onCatalogChanged();
      await loadAdminData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Remove "${product.name}" from the live catalog?`)) return;
    try {
      await deleteAdminProduct(token, product.id);
      notify(`Removed ${product.name} from catalog.`);
      await onCatalogChanged();
      await loadAdminData();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleOrderStatusChange = async (orderNumber, nextStatus) => {
    try {
      await updateAdminOrderStatus(token, orderNumber, nextStatus);
      notify(`Order ${orderNumber} updated to ${nextStatus}.`);
      await loadAdminData();
      if (nextStatus === 'Cancelled') await onCatalogChanged();
    } catch (err) {
      notify(err.message);
    }
  };

  const filteredInventory = allProducts.filter(
    (p) =>
      p.name.toLowerCase().includes(invSearch.toLowerCase()) ||
      (p.brand || '').toLowerCase().includes(invSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(invSearch.toLowerCase())
  );

  return (
    <div className="admin-page-shell">
      {/* Dedicated Back-Office Top Navigation */}
      <header className="navbar">
        <div className="container navbar-inner">
          <div className="brand">
            <span className="brand-mark">B</span>
            <span className="brand-text">BENCHMARK</span>
            <span className="brand-sub">ADMIN PORTAL</span>
          </div>

          <div className="nav-actions">
            <button type="button" className="btn-secondary" onClick={onExitAdmin}>
              ← Return to Storefront
            </button>
            {token && (
              <button type="button" className="btn-ghost" onClick={handleLogout}>
                Lock Session
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container admin-main">
        {!token ? (
          <div className="admin-login-wrap">
            <div className="admin-login-card">
              <span className="eyebrow">RESTRICTED BACK-OFFICE ACCESS</span>
              <h2>BENCHMARK Operations Login</h2>
              <p className="muted small">
                Sign in with your administrator access key to manage hardware SKUs,
                warehouse inventory, and customer order fulfillment.
              </p>

              <form className="checkout-form" onSubmit={handleLogin} style={{ marginTop: 18 }}>
                {authError && <div className="form-error">{authError}</div>}
                <div className="field">
                  <label htmlFor="admin-pass">Administrator Access Key</label>
                  <input
                    id="admin-pass"
                    type="password"
                    placeholder="Enter access key..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoFocus
                  />
                </div>
                <button type="submit" className="btn-primary full-width" disabled={authLoading}>
                  {authLoading ? 'Authenticating...' : 'Access Admin Portal'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="admin-workspace">
            <div className="builder-top-bar">
              <div>
                <span className="eyebrow">CONNECTED TO LIVE STOREFRONT API</span>
                <h1>Inventory & Order Command Center</h1>
              </div>
            </div>

            {bannerMsg && (
              <div className="issue-banner warning" style={{ marginBottom: 16 }}>
                <strong>{bannerMsg}</strong>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="admin-tabs">
              <button
                type="button"
                className={`pill ${tab === 'inventory' ? 'active' : ''}`}
                onClick={() => setTab('inventory')}
              >
                Live Inventory ({allProducts.length})
              </button>
              <button
                type="button"
                className={`pill ${tab === 'add' ? 'active' : ''}`}
                onClick={() => setTab('add')}
              >
                + Publish New Hardware
              </button>
              <button
                type="button"
                className={`pill ${tab === 'orders' ? 'active' : ''}`}
                onClick={() => setTab('orders')}
              >
                Customer Orders ({orders.length})
              </button>
              <button
                type="button"
                className={`pill ${tab === 'overview' ? 'active' : ''}`}
                onClick={() => setTab('overview')}
              >
                Telemetry & Revenue
              </button>
            </div>

            {/* TAB 1: LIVE INVENTORY TABLE WITH FULL EDIT */}
            {tab === 'inventory' && (
              <div>
                <div style={{ marginBottom: 14 }}>
                  <input
                    type="text"
                    className="search-input"
                    placeholder="Filter inventory by model, brand, or category..."
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                  />
                </div>

                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Preview</th>
                        <th>Component</th>
                        <th>Brand</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInventory.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <img
                              src={item.image}
                              alt={item.name}
                              style={{
                                width: 52,
                                height: 40,
                                objectFit: 'cover',
                                borderRadius: 6,
                                border: '1px solid var(--border)'
                              }}
                            />
                          </td>
                          <td>
                            <strong>{item.name}</strong>
                            {item.badge && (
                              <div className="muted small">{item.badge}</div>
                            )}
                          </td>
                          <td>{item.brand}</td>
                          <td>
                            <span className="spec-chip">{item.category}</span>
                          </td>
                          <td>
                            <strong>${Number(item.price).toFixed(2)}</strong>
                            {item.originalPrice && (
                              <div
                                className="muted small"
                                style={{ textDecoration: 'line-through' }}
                              >
                                ${Number(item.originalPrice).toFixed(2)}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={item.stock <= 5 ? 'text-danger' : 'text-success'}>
                              {item.stock} units
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="pill small active"
                                onClick={() => openEditModal(item)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="pill small"
                                onClick={() => handleQuickRestock(item, 5)}
                              >
                                +5 Stock
                              </button>
                              <button
                                type="button"
                                className="pill small danger-pill"
                                onClick={() => handleDeleteProduct(item)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: PUBLISH NEW HARDWARE */}
            {tab === 'add' && (
              <form className="admin-form admin-card-surface" onSubmit={handleCreateProduct}>
                {formError && <div className="form-error">{formError}</div>}

                <div className="form-row">
                  <div className="field">
                    <label>Component Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. CORSAIR Dominator Titanium 64GB DDR5"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Manufacturer / Brand *</label>
                    <input
                      list="brand-suggestions"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Select or type any brand..."
                      required
                    />
                    <datalist id="brand-suggestions">
                      {KNOWN_BRANDS.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="field">
                    <label>Hardware Category *</label>
                    <select value={category} onChange={(e) => setCategory(e.target.value)}>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Retail Price (USD) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="249.00"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Initial Stock Units *</label>
                    <input
                      type="number"
                      min="0"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-row-3">
                  <div className="field">
                    <label>Storefront Badge</label>
                    <input
                      type="text"
                      placeholder="e.g. Flagship, Best Seller, New Release"
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>MSRP / Original Price (Optional)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="299.00"
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label>Product Image URL (Auto-filled if blank)</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                    />
                  </div>
                </div>

                <div className="spec-builder-box">
                  <h4>
                    Technical Specifications ({category}) — Synced with PC Compatibility Engine
                  </h4>

                  {category === 'CPU' && (
                    <div className="form-row-3">
                      <div className="field">
                        <label>CPU Socket</label>
                        <select value={socket} onChange={(e) => setSocket(e.target.value)}>
                          <option value="AM5">AM5</option>
                          <option value="AM4">AM4</option>
                          <option value="LGA1700">LGA1700</option>
                          <option value="LGA1851">LGA1851</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Memory Platform</label>
                        <select value={memoryType} onChange={(e) => setMemoryType(e.target.value)}>
                          <option value="DDR5">DDR5</option>
                          <option value="DDR4">DDR4</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>TDP (Watts)</label>
                        <input type="number" value={tdp} onChange={(e) => setTdp(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Core / Thread Count</label>
                        <input value={cores} onChange={(e) => setCores(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Boost Clock</label>
                        <input value={clock} onChange={(e) => setClock(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Performance Tier (1–10)</label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={tier}
                          onChange={(e) => setTier(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {category === 'Motherboard' && (
                    <div className="form-row-3">
                      <div className="field">
                        <label>CPU Socket</label>
                        <select value={socket} onChange={(e) => setSocket(e.target.value)}>
                          <option value="AM5">AM5</option>
                          <option value="AM4">AM4</option>
                          <option value="LGA1700">LGA1700</option>
                          <option value="LGA1851">LGA1851</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Supported RAM</label>
                        <select value={memoryType} onChange={(e) => setMemoryType(e.target.value)}>
                          <option value="DDR5">DDR5</option>
                          <option value="DDR4">DDR4</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Form Factor</label>
                        <select value={formFactor} onChange={(e) => setFormFactor(e.target.value)}>
                          <option value="ATX">ATX</option>
                          <option value="mATX">mATX</option>
                          <option value="Mini-ITX">Mini-ITX</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {category === 'RAM' && (
                    <div className="form-row-3">
                      <div className="field">
                        <label>Memory Generation</label>
                        <select value={memoryType} onChange={(e) => setMemoryType(e.target.value)}>
                          <option value="DDR5">DDR5</option>
                          <option value="DDR4">DDR4</option>
                        </select>
                      </div>
                      <div className="field">
                        <label>Kit Capacity</label>
                        <input
                          placeholder="32GB (2x16GB)"
                          value={capacity}
                          onChange={(e) => setCapacity(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Frequency Speed</label>
                        <input
                          placeholder="6000 MT/s"
                          value={speed}
                          onChange={(e) => setSpeed(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {category === 'GPU' && (
                    <div className="form-row-3">
                      <div className="field">
                        <label>VRAM & Bus</label>
                        <input
                          placeholder="16GB GDDR6X"
                          value={vram}
                          onChange={(e) => setVram(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Board TDP (Watts)</label>
                        <input type="number" value={tdp} onChange={(e) => setTdp(e.target.value)} />
                      </div>
                      <div className="field">
                        <label>Performance Tier (1–10)</label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={tier}
                          onChange={(e) => setTier(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {category === 'Storage' && (
                    <div className="form-row-3">
                      <div className="field">
                        <label>Drive Capacity</label>
                        <input
                          placeholder="2TB"
                          value={capacity}
                          onChange={(e) => setCapacity(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Sequential Read Speed</label>
                        <input
                          placeholder="7,450 MB/s"
                          value={speed}
                          onChange={(e) => setSpeed(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>Power Draw (Watts)</label>
                        <input type="number" value={tdp} onChange={(e) => setTdp(e.target.value)} />
                      </div>
                    </div>
                  )}

                  {category === 'PSU' && (
                    <div className="form-row">
                      <div className="field">
                        <label>Continuous Output (Watts)</label>
                        <input
                          type="number"
                          value={wattage}
                          onChange={(e) => setWattage(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label>80 PLUS Certification</label>
                        <select value={efficiency} onChange={(e) => setEfficiency(e.target.value)}>
                          <option value="80+ Gold">80+ Gold</option>
                          <option value="80+ Platinum">80+ Platinum</option>
                          <option value="80+ Titanium">80+ Titanium</option>
                          <option value="80+ Bronze">80+ Bronze</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {category === 'Case' && (
                    <div className="field">
                      <label>Maximum Supported Motherboard Form Factor</label>
                      <select value={formFactor} onChange={(e) => setFormFactor(e.target.value)}>
                        <option value="ATX">ATX (Supports ATX, mATX, Mini-ITX)</option>
                        <option value="mATX">mATX (Supports mATX, Mini-ITX)</option>
                        <option value="Mini-ITX">Mini-ITX Only</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="field">
                  <label>Engineering Overview / Description</label>
                  <textarea
                    rows={2}
                    placeholder="Key architectural highlights, cooling solution, and warranty details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn-primary full-width" disabled={submitting}>
                  {submitting ? 'Publishing to Live Catalog...' : 'Publish Component to Live Store'}
                </button>
              </form>
            )}

            {/* TAB 3: CUSTOMER ORDERS (AUTO-SYNC + ADDRESS + INTERNATIONAL PAYMENTS) */}
            {tab === 'orders' && (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14
                  }}
                >
                  <span className="muted small">
                    Showing {orders.length} order(s) · Live auto-sync every 10s
                  </span>
                  <button
                    type="button"
                    className="pill small active"
                    onClick={loadAdminData}
                  >
                    ↻ Refresh Orders
                  </button>
                </div>

                <div className="admin-table-wrap">
                  {orders.length === 0 ? (
                    <div className="state-card">
                      <h4>No customer orders placed yet</h4>
                      <p className="muted small">
                        Orders placed on BENCHMARK will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer & Contact</th>
                          <th>Shipping Address</th>
                          <th>Ordered Components</th>
                          <th>Payment Method</th>
                          <th>Total</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => {
                          const method =
                            ord.paymentMethod || 'Credit / Debit Card (Visa / Mastercard)';
                          const isCod = method.toLowerCase().includes('cash');
                          return (
                            <tr key={ord.orderNumber}>
                              <td>
                                <code>{ord.orderNumber}</code>
                                {ord.createdAt && (
                                  <div className="muted small" style={{ marginTop: 4 }}>
                                    {new Date(ord.createdAt).toLocaleDateString()}
                                  </div>
                                )}
                              </td>
                              <td>
                                <strong>{ord.customer?.name}</strong>
                                {ord.customer?.phone && (
                                  <div className="small">{ord.customer.phone}</div>
                                )}
                                <div className="muted small">{ord.customer?.email}</div>
                              </td>
                              <td style={{ maxWidth: 230 }}>
                                <span className="small">
                                  {ord.customer?.address || 'No address provided'}
                                </span>
                              </td>
                              <td>
                                {ord.items?.map((item, i) => (
                                  <div key={i} className="small">
                                    {item.quantity} × <strong>{item.name}</strong>
                                  </div>
                                ))}
                              </td>
                              <td>
                                <span
                                  className="spec-chip"
                                  style={
                                    isCod
                                      ? {
                                          background: 'rgba(245, 197, 24, 0.16)',
                                          color: 'var(--accent)'
                                        }
                                      : undefined
                                  }
                                >
                                  {method}
                                </span>
                              </td>
                              <td>
                                <strong>${Number(ord.pricing?.total || 0).toFixed(2)}</strong>
                              </td>
                              <td>
                                <select
                                  className="sort-select"
                                  value={ord.status}
                                  onChange={(e) =>
                                    handleOrderStatusChange(ord.orderNumber, e.target.value)
                                  }
                                >
                                  <option value="Confirmed">Confirmed</option>
                                  <option value="Processing">Processing</option>
                                  <option value="Shipped">Shipped</option>
                                  <option value="Delivered">Delivered</option>
                                  <option value="Cancelled">Cancelled (Restore Stock)</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: TELEMETRY & REVENUE */}
            {tab === 'overview' && stats && (
              <div className="telemetry-grid">
                <div className="telemetry-card">
                  <span className="telemetry-label">GROSS HARDWARE REVENUE</span>
                  <strong className="telemetry-value">${stats.totalRevenue.toFixed(2)}</strong>
                  <span className="muted small">Across {stats.totalOrders} total order(s)</span>
                </div>
                <div className="telemetry-card">
                  <span className="telemetry-label">ACTIVE CATALOG SKUS</span>
                  <strong className="telemetry-value">{stats.totalProducts} Models</strong>
                  <span className="muted small">{stats.totalUnits} total physical units in stock</span>
                </div>
                <div className="telemetry-card">
                  <span className="telemetry-label">LOW-STOCK ALERTS (≤ 5 UNITS)</span>
                  <strong className="telemetry-value">{stats.lowStockCount} SKU(s)</strong>
                  <span className="muted small">
                    {stats.lowStockItems.map((i) => i.name).slice(0, 2).join(', ') ||
                      'All stock levels healthy'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* EDIT EXISTING PRODUCT MODAL */}
      {editingProduct && (
        <div className="modal-backdrop" onClick={() => setEditingProduct(null)}>
          <div className="modal-panel modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="builder-top-bar">
              <div>
                <span className="eyebrow">UPDATE EXISTING SKU · {editingProduct.id}</span>
                <h2>Edit Hardware Component</h2>
              </div>
              <button
                type="button"
                className="modal-close static"
                onClick={() => setEditingProduct(null)}
              >
                ×
              </button>
            </div>

            <form className="admin-form" onSubmit={handleSaveEditProduct}>
              {editError && <div className="form-error">{editError}</div>}

              {/* Live Image Preview + URL Field */}
              <div
                style={{
                  display: 'flex',
                  gap: 16,
                  alignItems: 'center',
                  background: 'var(--bg)',
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--border)'
                }}
              >
                <img
                  src={editingProduct.image || CATEGORY_IMAGES[editingProduct.category]}
                  alt="Preview"
                  style={{
                    width: 110,
                    height: 82,
                    objectFit: 'cover',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    flexShrink: 0
                  }}
                />
                <div className="field" style={{ flex: 1 }}>
                  <label>Product Picture URL (Paste new image link to update)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={editingProduct.image}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, image: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label>Component Name *</label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label>Manufacturer / Brand *</label>
                  <input
                    list="brand-suggestions"
                    value={editingProduct.brand}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, brand: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-row-3">
                <div className="field">
                  <label>Category *</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, category: e.target.value })
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Retail Price (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="field">
                  <label>Exact Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label>Original / MSRP Price (Optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Leave blank if no discount"
                    value={editingProduct.originalPrice}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        originalPrice: e.target.value
                      })
                    }
                  />
                </div>
                <div className="field">
                  <label>Storefront Badge</label>
                  <input
                    type="text"
                    placeholder="e.g. Flagship, Best Seller, Sale"
                    value={editingProduct.badge}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, badge: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Edit Existing Technical Specs */}
              {Object.keys(editingProduct.specs || {}).length > 0 && (
                <div className="spec-builder-box">
                  <h4>Technical Specifications (Compatibility Engine Data)</h4>
                  <div className="form-row-3">
                    {Object.entries(editingProduct.specs)
                      .filter(([k]) => k !== 'supportedBoards')
                      .map(([specKey, specVal]) => (
                        <div key={specKey} className="field">
                          <label style={{ textTransform: 'capitalize' }}>{specKey}</label>
                          <input
                            type={
                              specKey === 'tdp' || specKey === 'wattage' || specKey === 'tier'
                                ? 'number'
                                : 'text'
                            }
                            value={specVal}
                            onChange={(e) => handleEditSpecChange(specKey, e.target.value)}
                          />
                        </div>
                      ))}
                  </div>
                </div>
              )}

              <div className="field">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                />
              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={editSaving}>
                  {editSaving ? 'Saving Changes...' : 'Save Changes to Live Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}