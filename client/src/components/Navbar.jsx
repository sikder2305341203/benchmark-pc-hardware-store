import { useCart } from '../context/CartContext';

export default function Navbar({
  searchQuery,
  onSearchChange,
  onOpenOrderLookup,
  onLogoClick
}) {
  const { itemCount, setIsCartOpen } = useCart();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button type="button" className="brand" onClick={onLogoClick}>
          <span className="brand-mark">B</span>
          <span className="brand-text">BENCHMARK</span>
          <span className="brand-sub">PC HARDWARE</span>
        </button>

        <div className="search-wrap">
          <span className="search-icon" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            className="search-input"
            placeholder="Search CPUs, GPUs, motherboards, brands..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search hardware catalog"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="nav-actions">
          <button type="button" className="btn-ghost" onClick={onOpenOrderLookup}>
            Track Order
          </button>
          <button
            type="button"
            className="btn-bag"
            onClick={() => setIsCartOpen(true)}
          >
            <span>Cart</span>
            <span className="bag-count">{itemCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}