export default function FilterBar({
  categories,
  selectedCategory,
  onSelectCategory,
  sortBy,
  onSortChange,
  inStockOnly,
  onToggleInStock,
  totalResults
}) {
  return (
    <div className="filter-bar container" id="catalog">
      <div className="category-pills" role="tablist" aria-label="Product categories">
        {categories.map((cat) => (
          <button
            key={cat.name}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat.name}
            className={`pill ${selectedCategory === cat.name ? 'active' : ''}`}
            onClick={() => onSelectCategory(cat.name)}
          >
            <span>{cat.name}</span>
            <span className="pill-count">{cat.count}</span>
          </button>
        ))}
      </div>

      <div className="filter-controls">
        <span className="result-count">
          {totalResults} {totalResults === 1 ? 'item' : 'items'}
        </span>

        <label className="checkbox-pill">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => onToggleInStock(e.target.checked)}
          />
          <span>In stock only</span>
        </label>

        <select
          className="sort-select"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          aria-label="Sort products"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="rating">Highest Rated</option>
        </select>
      </div>
    </div>
  );
}
