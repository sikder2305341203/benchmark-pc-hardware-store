function extractSpecTags(product) {
  const s = product.specs || {};
  const tags = [];
  if (s.socket) tags.push(s.socket);
  if (s.memoryType) tags.push(s.memoryType);
  if (s.formFactor) tags.push(s.formFactor);
  if (s.cores) tags.push(s.cores);
  if (s.vram) tags.push(s.vram);
  if (s.capacity) tags.push(s.capacity);
  if (s.speed) tags.push(s.speed);
  if (s.readSpeed) tags.push(s.readSpeed);
  if (s.wattage) tags.push(`${s.wattage}W`);
  if (s.efficiency) tags.push(s.efficiency);
  if (s.tdp > 0) tags.push(`${s.tdp}W TDP`);
  return tags.slice(0, 3);
}

export default function ProductCard({ product, onSelect, onQuickAdd }) {
  const specTags = extractSpecTags(product);
  const variantLabel =
    specTags[0] || product.brand || 'Retail Box';
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <div
        className="product-thumb"
        onClick={() => onSelect(product, variantLabel)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onSelect(product, variantLabel);
        }}
      >
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <img src={product.image} alt={product.name} loading="lazy" />
        {outOfStock ? (
          <span className="stock-pill sold-out">Out of Stock</span>
        ) : product.stock <= 6 ? (
          <span className="stock-pill">Only {product.stock} left</span>
        ) : null}
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-category">
            <strong className="hw-brand-inline">{product.brand}</strong> · {product.category}
          </span>
          <span className="product-rating">
            ★ {Number(product.rating).toFixed(1)} ({product.reviewCount})
          </span>
        </div>

        <h3 className="product-title">
          <button
            type="button"
            className="title-link"
            onClick={() => onSelect(product, variantLabel)}
          >
            {product.name}
          </button>
        </h3>

        {specTags.length > 0 && (
          <div className="spec-chip-row">
            {specTags.map((tag) => (
              <span key={tag} className="spec-chip">
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="product-footer">
          <div className="price-group">
            <span className="price-now">${Number(product.price).toFixed(2)}</span>
            {product.originalPrice && (
              <span className="price-old">
                ${Number(product.originalPrice).toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            className="btn-add"
            disabled={outOfStock}
            onClick={() => onQuickAdd(product, variantLabel)}
          >
            {outOfStock ? 'Sold Out' : '+ Add'}
          </button>
        </div>
      </div>
    </article>
  );
}