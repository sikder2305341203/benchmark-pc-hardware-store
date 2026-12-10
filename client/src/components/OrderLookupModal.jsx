import { useState } from 'react';
import { lookupOrder } from '../api';
import { useCart } from '../context/CartContext';

export default function OrderLookupModal({ onClose }) {
  const { recentOrders } = useCart();
  const [orderId, setOrderId] = useState(recentOrders[0]?.orderNumber || '');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchOrder = async (targetId) => {
    const trimmed = String(targetId || '').trim();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const data = await lookupOrder(trimmed);
      setOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchOrder(orderId);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close order lookup"
        >
          ×
        </button>

        <h2>Track Your Order</h2>
        <p className="muted">
          Enter your KOVA order number (e.g. <code>KV-2026-1234</code>) to check status and
          receipt details.
        </p>

        <form className="lookup-form" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="KV-2026-XXXX"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Look Up'}
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div className="recent-orders">
            <span className="muted small">Recent orders on this device:</span>
            <div className="recent-pills">
              {recentOrders.map((ro) => (
                <button
                  key={ro.orderNumber}
                  type="button"
                  className="pill small"
                  onClick={() => {
                    setOrderId(ro.orderNumber);
                    fetchOrder(ro.orderNumber);
                  }}
                >
                  {ro.orderNumber} (${ro.total.toFixed(2)})
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        {order && (
          <div className="receipt-card" style={{ marginTop: '1rem' }}>
            <div className="receipt-row">
              <strong>{order.orderNumber}</strong>
              <span className="confirm-badge inline">{order.status}</span>
            </div>
            <p className="muted small" style={{ margin: '0.4rem 0 0.9rem' }}>
              Ship to: {order.customer.name} — {order.shippingAddress.street},{' '}
              {order.shippingAddress.city} · Est. delivery {order.estimatedDelivery}
            </p>
            {order.items.map((item) => (
              <div key={`${item.productId}-${item.color}`} className="receipt-row">
                <span>
                  {item.quantity} × {item.name} ({item.color})
                </span>
                <span>${item.lineTotal.toFixed(2)}</span>
              </div>
            ))}
            <div className="receipt-divider" />
            <div className="receipt-row total">
              <span>Total</span>
              <span>${order.pricing.total.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
