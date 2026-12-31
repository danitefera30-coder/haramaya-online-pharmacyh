import { useCallback, useEffect, useState } from 'react';
import './MyOrders.css';

const API_URL = 'http://localhost:3000/api';

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function money(value) {
  const amount = Number(value || 0);
  return `ETB ${amount.toFixed(2)}`;
}

function statusClass(value) {
  return String(value || 'pending').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function MyOrders({ token, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [expandedOrder, setExpandedOrder] = useState(null);

  const fetchOrders = useCallback(async (showLoader = true) => {
    if (!token) {
      setOrders([]);
      setError('Please log in to view your orders.');
      setLoading(false);
      return;
    }

    if (showLoader) setLoading(true);
    else setRefreshing(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/orders/my-orders`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || result.error || 'Unable to load your orders.');
      }

      const list = Array.isArray(result)
        ? result
        : Array.isArray(result.orders)
          ? result.orders
          : Array.isArray(result.data)
            ? result.data
            : [];
      setOrders(list);
    } catch (err) {
      setError(err.message || 'A network error occurred. Check that the backend is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const getOrderId = (order) => order.order_id ?? order.id;
  const getItems = (order) => {
    if (Array.isArray(order.items)) return order.items;
    if (Array.isArray(order.order_items)) return order.order_items;
    return [];
  };

  return (
    <main className="my-orders-page">
      <div className="my-orders-header">
        <div>
          <h1>My Orders</h1>
          <p>View your pharmacy orders and track their progress.</p>
        </div>
        <div className="my-orders-actions">
          <button type="button" onClick={() => fetchOrders(false)} disabled={loading || refreshing}>
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          {typeof onBack === 'function' && (
            <button type="button" onClick={onBack}>Back to Shop</button>
          )}
        </div>
      </div>

      {error && (
        <div className="my-orders-message my-orders-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => fetchOrders()}>Try again</button>
        </div>
      )}

      {loading ? (
        <div className="my-orders-empty" aria-live="polite">Loading your orders...</div>
      ) : !error && orders.length === 0 ? (
        <div className="my-orders-empty">
          <h2>No orders yet</h2>
          <p>Your orders will appear here after you complete checkout.</p>
          {typeof onBack === 'function' && (
            <button type="button" onClick={onBack}>Browse Medicines</button>
          )}
        </div>
      ) : (
        <section className="my-orders-list" aria-label="Your orders">
          {orders.map((order, index) => {
            const orderId = getOrderId(order) ?? index;
            const items = getItems(order);
            const status = order.order_status || order.status || 'Pending';
            const isExpanded = expandedOrder === orderId;

            return (
              <article className="my-order-card" key={orderId}>
                <div className="my-order-top">
                  <div>
                    <h2>Order #{orderId}</h2>
                    <p>{formatDate(order.order_date || order.created_at)}</p>
                  </div>
                  <span className={`my-order-status status-${statusClass(status)}`}>{status}</span>
                </div>

                <div className="my-order-summary">
                  <div>
                    <span className="my-order-label">Total amount</span>
                    <strong>{money(order.total_amount ?? order.total_amount_etb)}</strong>
                  </div>
                  <div>
                    <span className="my-order-label">Items</span>
                    <strong>{items.length || order.item_count || 0}</strong>
                  </div>
                  <div>
                    <span className="my-order-label">Prescription</span>
                    <strong>{order.prescription_status || 'Not specified'}</strong>
                  </div>
                </div>

                <div className="my-order-delivery">
                  <strong>Delivery address:</strong>{' '}
                  {order.delivery_address || 'Not provided'}
                </div>

                {order.prescription_notes && (
                  <p className="my-order-notes"><strong>Pharmacy note:</strong> {order.prescription_notes}</p>
                )}

                <button
                  type="button"
                  className="my-order-details-button"
                  onClick={() => setExpandedOrder(isExpanded ? null : orderId)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? 'Hide order details' : 'View order details'}
                </button>

                {isExpanded && (
                  <div className="my-order-details">
                    <h3>Ordered medicines</h3>
                    {items.length > 0 ? (
                      <div className="my-order-items">
                        {items.map((item, itemIndex) => (
                          <div className="my-order-item" key={item.order_item_id || item.product_id || itemIndex}>
                            <div>
                              <strong>{item.name || item.product_name || `Medicine ${item.product_id || ''}`}</strong>
                              {item.dosage_instructions && <p>{item.dosage_instructions}</p>}
                            </div>
                            <span>Qty: {item.quantity || 1}</span>
                            <strong>{money((item.unit_price ?? item.price_etb ?? 0) * (item.quantity || 1))}</strong>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p>Item details are not available for this order.</p>
                    )}
                    <div className="my-order-customer-details">
                      <p><strong>Customer:</strong> {order.customer_name || '—'}</p>
                      <p><strong>Phone:</strong> {order.phone || '—'}</p>
                      <p><strong>Last updated:</strong> {formatDate(order.updated_at || order.order_date)}</p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default MyOrders;
