
import { useEffect, useMemo, useState } from 'react';
import AdminDashboard from './AdminDashboard';
import Login from './login';
import Register from './register';
import MyOrders from './MyOrders';
import './App.css';

const API_URL = 'http://10.232.95.15:3000/api';

function App() {
  const [showAdmin, setShowAdmin] = useState(false);
  const [authPage, setAuthPage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState('');
  const [showMyOrders, setShowMyOrders] = useState(false);

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // PRESCRIPTION UPLOAD
  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [prescriptionPreview, setPrescriptionPreview] = useState('');

  const [orderMessage, setOrderMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // AUTOMATICALLY DETECT PRESCRIPTION REQUIREMENT
  const requiresPrescription = cart.some(
    item => Number(item.requires_prescription) === 1
  );

  // CREATE AND CLEAN UP IMAGE PREVIEW
  useEffect(() => {
    if (!prescriptionFile) {
      setPrescriptionPreview('');
      return;
    }

    const previewURL = URL.createObjectURL(prescriptionFile);
    setPrescriptionPreview(previewURL);

    return () => URL.revokeObjectURL(previewURL);
  }, [prescriptionFile]);

  // LOAD PRODUCTS
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
          throw new Error('Could not load products from the server.');
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('The API did not return a product list.');
        }

        setProducts(data);
      } catch (err) {
        setError(err.message || 'Unable to connect to the pharmacy server.');
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  // LOGIN SUCCESS
  function handleLogin(data) {
    if (!data || !data.user || !data.token) {
      setError('Invalid login information received.');
      return;
    }

    setCurrentUser(data.user);
    setAuthToken(data.token);

    setCustomerName(
      data.user.full_name || data.user.name || ''
    );

    setError('');
    setAuthPage('');
  }

  // REGISTRATION SUCCESS
  function handleRegistration(data) {
    if (data && data.token && data.user) {
      handleLogin(data);
    } else {
      setAuthPage('login');
    }
  }

  // LOGOUT
  function handleLogout() {
    setCurrentUser(null);
    setAuthToken('');
    setCustomerName('');
    setPhone('');
    setAddress('');
    setPrescriptionFile(null);
    setAuthPage('');
    setOrderMessage('');
    setShowMyOrders(false);
  }

  // PRODUCT CATEGORIES
  const categories = useMemo(() => {
    return [
      'All',
      ...new Set(products.map(p => p.category).filter(Boolean))
    ];
  }, [products]);

  // SEARCH AND FILTER
  const filteredProducts = products.filter(product => {
    const term = search.toLowerCase();

    const matchesSearch =
      product.name?.toLowerCase().includes(term) ||
      product.generic_name?.toLowerCase().includes(term) ||
      product.category?.toLowerCase().includes(term);

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  // ADD TO CART
  function addToCart(product) {
    setCart(previous => {
      const existing = previous.find(
        item => item.product_id === product.product_id
      );

      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          alert('Not enough stock available.');
          return previous;
        }

        return previous.map(item =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      if (product.stock_quantity <= 0) {
        alert('This product is out of stock.');
        return previous;
      }

      return [...previous, { ...product, quantity: 1 }];
    });
  }

  // REMOVE FROM CART
  function removeFromCart(productId) {
    setCart(previous =>
      previous.filter(item => item.product_id !== productId)
    );

    setOrderMessage('');
  }

  // HANDLE PRESCRIPTION IMAGE
  function handlePrescriptionChange(event) {
    const file = event.target.files?.[0];

    if (!file) {
      setPrescriptionFile(null);
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      alert('Only JPG, PNG and WEBP images are allowed.');
      event.target.value = '';
      setPrescriptionFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Prescription image must not exceed 5 MB.');
      event.target.value = '';
      setPrescriptionFile(null);
      return;
    }

    setPrescriptionFile(file);
    setOrderMessage('');
  }

  // PLACE ORDER WITH PRESCRIPTION
  async function placeOrder() {
    if (!currentUser || !authToken) {
      alert('Please log in before placing an order.');
      setAuthPage('login');
      return;
    }

    if (cart.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    if (
      !customerName.trim() ||
      !phone.trim() ||
      !address.trim()
    ) {
      alert('Please complete all customer information.');
      return;
    }

    if (requiresPrescription && !prescriptionFile) {
      alert('Please upload your prescription before placing this order.');
      return;
    }

    try {
      setPlacingOrder(true);
      setOrderMessage('');

      // CREATE MULTIPART FORM DATA
      const formData = new FormData();

      formData.append('customer_name', customerName.trim());
      formData.append('phone', phone.trim());
      formData.append('delivery_address', address.trim());

      formData.append(
        'items',
        JSON.stringify(
          cart.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity
          }))
        )
      );

      if (prescriptionFile) {
        formData.append('prescription', prescriptionFile);
      }

      // SEND ORDER
      const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`
        },
        body: formData
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Order failed.');
      }

      setOrderMessage(
        `Order successful! Order number: ${data.order_id}. Total: ETB ${Number(data.total_amount).toFixed(2)}. Prescription status: ${data.prescription_status}.`
      );

      setCart([]);
      setPhone('');
      setAddress('');
      setPrescriptionFile(null);

    } catch (err) {
      setOrderMessage(
        err.message || 'Unable to place order.'
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  // CART TOTALS
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) =>
      total + Number(item.price_etb) * item.quantity,
    0
  );

  // ADMIN SCREEN
  if (showAdmin) {
    return (
      <AdminDashboard
        onBack={() => setShowAdmin(false)}
      />
    );
  }

  // CUSTOMER LOGIN SCREEN
  if (authPage === 'login') {
    return (
      <Login
        onLogin={handleLogin}
        onRegister={() => setAuthPage('register')}
        onBack={() => setAuthPage('')}
      />
    );
  }

  // CUSTOMER REGISTRATION SCREEN
  if (authPage === 'register') {
    return (
      <Register
        onRegistered={handleRegistration}
        onLogin={() => setAuthPage('login')}
        onBack={() => setAuthPage('')}
      />
    );
  }

  // CUSTOMER ORDER HISTORY
  if (showMyOrders) {
    return (
      <MyOrders
        token={authToken}
        onBack={() => setShowMyOrders(false)}
      />
    );
  }

  // CUSTOMER HOMEPAGE
  return (
    <div className="pharmacy">

      {/* NAVIGATION */}
      <header className="navbar">

        <a href="#home" className="brand">
          <span className="brand-icon">✚</span>
          Haramaya <span>Pharmacy</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#products">Medicines</a>
          <a href="#about">About</a>

          <button
            className="admin-link"
            type="button"
            onClick={() => {
              if (!currentUser || !authToken) {
                setAuthPage('login');
              } else {
                setShowMyOrders(true);
              }
            }}
          >
            My Orders
          </button>

          <button
            className="admin-link"
            type="button"
            onClick={() => setShowAdmin(true)}
          >
            Admin
          </button>
        </nav>

        <div className="cart-button">
          🛒 Cart <span>{cartCount}</span>
        </div>

        {currentUser ? (
          <div className="customer-account">
            <span>
              👤 {currentUser.full_name || currentUser.name || 'Customer'}
            </span>

            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : (
          <div className="customer-account">
            <button
              type="button"
              onClick={() => setAuthPage('login')}
            >
              Login
            </button>

            <button
              type="button"
              onClick={() => setAuthPage('register')}
            >
              Register
            </button>
          </div>
        )}

      </header>

      <main>

        {/* HERO */}
        <section className="hero" id="home">

          <div className="hero-content">

            <p className="eyebrow">
              WELCOME TO HARAMAYA ONLINE PHARMACY
            </p>

            <h1>
              Your Health, <span>Our Priority.</span>
            </h1>

            <p className="hero-description">
              Explore our medicine catalog and find the healthcare
              products you need, conveniently in one place.
            </p>

            <a href="#products" className="shop-button">
              Explore Medicines →
            </a>

            <div className="hero-stats">
              <div>
                <strong>{products.length}+</strong>
                <small>Products</small>
              </div>

              <div>
                <strong>ETB</strong>
                <small>Local currency</small>
              </div>

              <div>
                <strong>24/7</strong>
                <small>Online access</small>
              </div>
            </div>

          </div>

          <div className="hero-illustration">
            <div className="medical-circle">
              <span>✚</span>
              <div>YOUR HEALTH MATTERS</div>
            </div>
          </div>

        </section>

        {/* MEDICINES */}
        <section className="products-section" id="products">

          <div className="section-heading">

            <div>
              <p className="eyebrow">
                OUR PHARMACY CATALOG
              </p>

              <h2>Explore Our Medicines</h2>

              <p>
                Products loaded directly from your MySQL database.
              </p>
            </div>

            <div className="product-count">
              {products.length} products available
            </div>

          </div>

          {/* SEARCH */}
          <div className="filters">

            <input
              type="search"
              placeholder="Search medicine name or category..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />

            <select
              value={category}
              onChange={event => setCategory(event.target.value)}
            >
              {categories.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

          </div>

          {loading && (
            <p className="message">Loading medicines...</p>
          )}

          {error && (
            <div className="error-message">
              {error}

              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filteredProducts.length === 0 && (
            <p className="message">No medicines found.</p>
          )}

          {/* PRODUCT CARDS */}
          <div className="product-grid">

            {filteredProducts.map(product => (
              <article
                className="product-card"
                key={product.product_id}
              >

                <div className="product-image">

                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                    />
                  ) : (
                    <span>💊</span>
                  )}

                  {Number(product.requires_prescription) === 1 && (
                    <span className="prescription">
                      Prescription required
                    </span>
                  )}

                </div>

                <div className="product-info">

                  <span className="category">
                    {product.category}
                  </span>

                  <h3>{product.name}</h3>

                  <p>
                    {product.generic_name || 'Healthcare product'}
                  </p>

                  <div className="product-bottom">

                    <strong>
                      ETB {Number(product.price_etb).toFixed(2)}
                    </strong>

                    <small>
                      Stock: {product.stock_quantity}
                    </small>

                  </div>

                  <button
                    className="add-button"
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={product.stock_quantity <= 0}
                  >
                    {product.stock_quantity > 0
                      ? '＋ Add to Cart'
                      : 'Out of Stock'}
                  </button>

                </div>

              </article>
            ))}

          </div>

        </section>

        {/* SHOPPING CART */}
        <section className="cart-section" id="cart">

          <h2>Your Shopping Cart 🛒</h2>

          {cart.length === 0 ? (
            <p>Your cart is empty. Add some products!</p>
          ) : (
            <>
              {cart.map(item => (
                <div
                  className="cart-item"
                  key={item.product_id}
                >

                  <span>
                    {item.name} × {item.quantity}
                  </span>

                  <strong>
                    ETB {(
                      Number(item.price_etb) * item.quantity
                    ).toFixed(2)}
                  </strong>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product_id)}
                  >
                    Remove
                  </button>

                </div>
              ))}

              <h3>
                Total: ETB {cartTotal.toFixed(2)}
              </h3>
            </>
          )}

          {/* CHECKOUT */}
          {cart.length > 0 && (
            <div className="checkout-form">

              <h3>Customer Information</h3>

              {!currentUser && (
                <p>
                  Please log in or register before placing your order.
                </p>
              )}

              <input
                type="text"
                placeholder="Your Full Name"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                required
              />

              <input
                type="tel"
                placeholder="Phone Number"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                required
              />

              <textarea
                placeholder="Delivery Address"
                value={address}
                onChange={e => setAddress(e.target.value)}
                required
              />

              {/* PRESCRIPTION UPLOAD */}
              {requiresPrescription && (
                <div className="prescription-upload">

                  <h3>📋 Medical Prescription</h3>

                  <p>
                    Your cart contains medicine that requires a prescription.
                    Please upload a clear image of your prescription.
                  </p>

                  <label htmlFor="prescription-file">
                    Select Prescription Image
                  </label>

                  <input
                    id="prescription-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePrescriptionChange}
                  />

                  <small>
                    Accepted formats: JPG, PNG, WEBP. Maximum size: 5 MB.
                  </small>

                  {prescriptionPreview && (
                    <div className="prescription-preview">

                      <p>Prescription preview:</p>

                      <img
                        src={prescriptionPreview}
                        alt="Prescription preview"
                        style={{
                          maxWidth: '250px',
                          maxHeight: '250px',
                          objectFit: 'contain',
                          display: 'block',
                          marginTop: '10px',
                          borderRadius: '10px'
                        }}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setPrescriptionFile(null);

                          const input = document.getElementById(
                            'prescription-file'
                          );

                          if (input) input.value = '';
                        }}
                      >
                        Remove Image
                      </button>

                    </div>
                  )}

                  {!prescriptionFile && (
                    <p className="error-message">
                      Prescription image is required for this order.
                    </p>
                  )}

                </div>
              )}

              <button
                type="button"
                onClick={placeOrder}
               disabled={placingOrder}
              >
                {placingOrder
                  ? 'Placing Order...'
                  : 'Place Order'}
              </button>

              {orderMessage && (
                <p
                  className={
                    orderMessage.toLowerCase().includes('successful')
                      ? 'success-message'
                      : 'error-message'
                  }
                >
                  {orderMessage}
                </p>
              )}

            </div>
          )}

        </section>

        {/* ABOUT */}
        <section className="about-section" id="about">

          <h2>Haramaya Online Pharmacy</h2>

          <p>
            A database management system project for convenient
            online pharmacy catalog browsing and ordering.
          </p>

        </section>

      </main>

      <footer>
        <p>
          © 2026 Haramaya Online Pharmacy | DBMS Course Project
        </p>

        <p>
          Prices displayed in Ethiopian Birr (ETB).
        </p>
      </footer>

    </div>
  );
}

export default App;
