
import { useEffect, useState } from 'react';
import './MyOrders.css';

const API_URL = 'http://10.232.95.15:3000/api';

function MyOrders({ token, onBack }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      if (!token) {
        setError('Please log in to view your orders.');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/orders/my-orders`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Could not load your orders.');
        }

        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [token]);

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';
    return new Date(date).toLocaleString();
  };

  const getStatusClass = (status) =>
    String(status || 'Pending').toLowerCase().replace(/\s+/g, '-');

  const trackingSteps = ['Pending', 'Confirmed', 'Processing', 'Delivered'];

  const getTrackingIndex = (status) => {
    if (status === 'Cancelled') return -1;
    return trackingSteps.indexOf(status || 'Pending');
  };

  return (
    <main className="my-orders-page">
      <div className="my-orders-container">

        <div className="my-orders-heading">
          <div>
            <p className="orders-eyebrow">CUSTOMER ACCOUNT</p>
            <h1>My Orders</h1>
            <p>View your purchases and track your medicine deliveries.</p>
          </div>

          {onBack && (
            <button className="orders-back-btn" onClick={onBack}>
              ← Back to Shop
            </button>
          )}
        </div>

        {loading && (
          <div className="orders-message">Loading your orders...</div>
        )}

        {!loading && error && (
          <div className="orders-error">{error}</div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="orders-empty">
            <div className="orders-empty-icon">📦</div>
            <h2>No orders yet</h2>
            <p>Your medicine orders will appear here after checkout.</p>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="orders-list">
            {orders.map((order) => {
              const status = order.order_status || 'Pending';
              const prescriptionStatus =
                order.prescription_status || 'Not Required';
              const trackingIndex = getTrackingIndex(status);

              return (
                <article
                  className="customer-order-card"
                  key={order.order_id}
                >
                  <div className="customer-order-header">
                    <div>
                      <span className="order-number">
                        Order #{order.order_id}
                      </span>
                      <p className="order-date">
                        {formatDate(order.order_date)}
                      </p>
                    </div>

                    <span className={`order-status ${getStatusClass(status)}`}>
                      {status}
                    </span>
                  </div>

                  <div className="customer-order-details">
                    <p><strong>Customer:</strong> {order.customer_name}</p>
                    <p><strong>Phone:</strong> {order.phone}</p>
                    <p><strong>Delivery address:</strong> {order.delivery_address}</p>
                  </div>

                  <div className="customer-prescription">
                    <h3>Prescription Review</h3>
                    <p>
                      <strong>Status:</strong>{' '}
                      <span className={`order-status ${getStatusClass(prescriptionStatus)}`}>
                        {prescriptionStatus}
                      </span>
                    </p>

                    {order.prescription_notes && (
                      <p>
                        <strong>Admin notes:</strong> {order.prescription_notes}
                      </p>
                    )}

                    {prescriptionStatus === 'Pending' && (
                      <p>Your prescription is waiting for admin review.</p>
                    )}

                    {prescriptionStatus === 'Approved' && (
                      <p>Your prescription has been approved.</p>
                    )}

                    {prescriptionStatus === 'Rejected' && (
                      <p>Please check the admin notes and contact the pharmacy if necessary.</p>
                    )}

                    {prescriptionStatus === 'Not Required' && (
                      <p>No prescription is required for this order.</p>
                    )}
                  </div>

                  <h3 className="ordered-items-title">
                    Ordered Medicines
                  </h3>

                  <div className="ordered-items-list">
                    {(order.items || []).map((item, index) => (
                      <div
                        className="ordered-item"
                        key={`${order.order_id}-${item.product_id || index}-${index}`}
                      >
                        <div>
                          <strong>{item.name}</strong>
                          <p>Quantity: {item.quantity}</p>
                        </div>

                        <span>
                          ETB {(
                            Number(item.unit_price || item.price_etb || 0) *
                            Number(item.quantity || 0)
                          ).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="customer-order-total">
                    <span>Total Amount</span>
                    <strong>
                      ETB {Number(order.total_amount || 0).toFixed(2)}
                    </strong>
                  </div>

                  <div className="order-tracking">
                    <strong>Order Tracking</strong>

                    {status === 'Cancelled' ? (
                      <p>This order has been cancelled.</p>
                    ) : (
                      <>
                        <div className="tracking-steps">
                          {trackingSteps.map((step, index) => (
                            <div
                              className={`tracking-step ${
                                index <= trackingIndex ? 'completed' : ''
                              }`}
                              key={step}
                            >
                              <span className="tracking-dot">
                                {index < trackingIndex ? '✓' : index + 1}
                              </span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>

                        <p>
                          Your order is currently {status}.
                        </p>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default MyOrders;
