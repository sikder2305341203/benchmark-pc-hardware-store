import { useCallback, useEffect, useState } from 'react';
import { fetchBrands, fetchCategories, fetchProducts } from './api';
import { useCart } from './context/CartContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FilterBar from './components/FilterBar';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import OrderLookupModal from './components/OrderLookupModal';
import PCBuilderModal from './components/PCBuilderModal';
import AdminPortal from './components/AdminPortal';

const QUICK_DEPARTMENTS = ['CPU', 'Motherboard', 'GPU', 'RAM', 'Storage', 'PSU', 'Case'];

export default function App() {
  const { addItem, setIsCartOpen } = useCart();

  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    window.location.pathname.startsWith('/admin')
  );

  const [categories, setCategories] = useState([{ name: 'All', count: 0 }]);
  const [brands, setBrands] = useState([{ name: 'All', count: 0 }]);
  const [products, setProducts] = useState([]);
  const [allCatalog, setAllCatalog] = useState([]);
  const [featuredProduct, setFeaturedProduct] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeModal, setActiveModal] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setIsAdminRoute(path.startsWith('/admin'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showToast = useCallback((message) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadMetadata = useCallback(async () => {
    try {
      const [catRes, brandRes, fullRes] = await Promise.all([
        fetchCategories(),
        fetchBrands(),
        fetchProducts()
      ]);
      setCategories(catRes.categories || [{ name: 'All', count: 0 }]);
      setBrands(brandRes.brands || [{ name: 'All', count: 0 }]);
      setAllCatalog(fullRes.products || []);
    } catch {
      // Handled by main catalog loader
    }
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProducts({
        category: selectedCategory,
        brand: selectedBrand,
        search: debouncedSearch,
        sort: sortBy,
        inStock: inStockOnly ? 'true' : undefined
      });
      setProducts(data.products);
      setFeaturedProduct((prev) => {
        if (!prev) return data.products[0] || null;
        return data.products.find((p) => p.id === prev.id) || data.products[0] || null;
      });
    } catch (err) {
      setError(err.message || 'Could not reach the BENCHMARK hardware server.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedBrand, debouncedSearch, sortBy, inStockOnly]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadMetadata(), loadProducts()]);
  }, [loadMetadata, loadProducts]);

  const handleAddToCart = (product, variantLabel, quantity = 1) => {
    const label =
      variantLabel ||
      product.specs?.socket ||
      product.specs?.capacity ||
      product.brand ||
      'Retail Box';
    addItem(product, label, quantity);
    showToast(`Added ${quantity} × ${product.name} to build cart`);
  };

  const handleAddFullBuildToCart = (partsList) => {
    partsList.forEach((part) => {
      const label =
        part.specs?.socket ||
        part.specs?.capacity ||
        (part.specs?.wattage ? `${part.specs.wattage}W` : null) ||
        part.brand ||
        'Retail Box';
      addItem(part, label, 1);
    });
    setIsBuilderOpen(false);
    setIsCartOpen(true);
    showToast(`Added ${partsList.length}-part custom rig to cart!`);
  };

  const handleProductUpdated = (updatedProduct) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
    );
    setActiveModal((prev) =>
      prev && prev.product.id === updatedProduct.id
        ? { ...prev, product: updatedProduct }
        : prev
    );
    showToast('Verified hardware review submitted!');
  };

  const handleShopCategory = (cat) => {
    setSelectedCategory(cat);
    const el = document.getElementById('catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedBrand('All');
    setSearchQuery('');
    setSortBy('featured');
    setInStockOnly(false);
  };

  // Dedicated /admin Route View
  if (isAdminRoute) {
    return (
      <AdminPortal
        allProducts={allCatalog}
        onCatalogChanged={refreshAll}
        onExitAdmin={() => navigateTo('/')}
      />
    );
  }

  // Public Customer Storefront View
  return (
    <div className="app-shell">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenOrderLookup={() => setIsLookupOpen(true)}
        onLogoClick={resetFilters}
      />

      {/* Department Navigation & PC Builder Strip */}
      <div className="command-strip">
        <div className="container command-strip-inner">
          <div className="dept-links">
            {QUICK_DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                className={`dept-link-btn ${selectedCategory === dept ? 'active' : ''}`}
                onClick={() => handleShopCategory(dept)}
              >
                {dept}
              </button>
            ))}
          </div>

          <div className="command-actions">
            <button
              type="button"
              className="btn-command-gold"
              onClick={() => setIsBuilderOpen(true)}
            >
              ⚙ Custom PC Builder & Compatibility Check
            </button>
          </div>
        </div>
      </div>

      <main>
        {!debouncedSearch && selectedCategory === 'All' && selectedBrand === 'All' && (
          <Hero
            featuredProduct={featuredProduct}
            onShopCategory={handleShopCategory}
            onSelectProduct={(product) =>
              setActiveModal({ product, initialColor: product.brand })
            }
            onOpenBuilder={() => setIsBuilderOpen(true)}
          />
        )}

        <div id="catalog">
          <FilterBar
            categories={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            sortBy={sortBy}
            onSortChange={setSortBy}
            inStockOnly={inStockOnly}
            onToggleInStock={setInStockOnly}
            totalResults={products.length}
          />

          {/* Partner Brand Filter Strip */}
          <div className="container brand-strip">
            <span className="brand-strip-label">BRANDS:</span>
            <div className="brand-pills-scroll">
              {brands.map((b) => (
                <button
                  key={b.name}
                  type="button"
                  className={`pill small ${selectedBrand === b.name ? 'active' : ''}`}
                  onClick={() => setSelectedBrand(b.name)}
                >
                  <span>{b.name}</span>
                  <span className="pill-count">{b.count}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="container catalog-section">
          {error ? (
            <div className="state-card error">
              <h3>Unable to reach hardware catalog</h3>
              <p>{error}</p>
              <button type="button" className="btn-secondary" onClick={loadProducts}>
                Retry Connection
              </button>
            </div>
          ) : loading ? (
            <div className="product-grid">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="skeleton-card" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="state-card">
              <h3>No matching hardware components</h3>
              <p className="muted">
                No parts matched your active category, brand, or search criteria.
              </p>
              <button type="button" className="btn-secondary" onClick={resetFilters}>
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={(p, variant) =>
                    setActiveModal({ product: p, initialColor: variant })
                  }
                  onQuickAdd={(p, variant) => handleAddToCart(p, variant, 1)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <strong>BENCHMARK PC HARDWARE</strong>
            <p className="muted small">
              Global Component Supply & Compatibility Engine · Promo codes:{' '}
              <code>WELCOME10</code>, <code>BENCHMARK15</code>, <code>FREESHIP</code>
            </p>
          </div>
          <div className="footer-links">
            <button type="button" className="link-btn" onClick={() => setIsBuilderOpen(true)}>
              PC Builder
            </button>
            <button type="button" className="link-btn" onClick={() => setIsLookupOpen(true)}>
              Track Order
            </button>
            <button type="button" className="link-btn" onClick={() => setIsCartOpen(true)}>
              View Cart
            </button>
          </div>
        </div>
      </footer>

      {activeModal && (
        <ProductModal
          product={activeModal.product}
          initialColor={activeModal.initialColor}
          onClose={() => setActiveModal(null)}
          onAddToCart={handleAddToCart}
          onProductUpdated={handleProductUpdated}
        />
      )}

      <CartDrawer onCheckout={() => setIsCheckoutOpen(true)} />

      {isCheckoutOpen && (
        <CheckoutModal
          onClose={() => setIsCheckoutOpen(false)}
          onOrderComplete={(order) => {
            showToast(`Order ${order.orderNumber} confirmed!`);
            refreshAll();
          }}
        />
      )}

      {isLookupOpen && <OrderLookupModal onClose={() => setIsLookupOpen(false)} />}

      {isBuilderOpen && (
        <PCBuilderModal
          allProducts={allCatalog}
          onClose={() => setIsBuilderOpen(false)}
          onAddBuildToCart={handleAddFullBuildToCart}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast}</span>
          <button
            type="button"
            className="toast-action"
            onClick={() => setIsCartOpen(true)}
          >
            View Cart
          </button>
        </div>
      )}
    </div>
  );
}