
import { useEffect, useMemo, useState } from 'react';
import AdminDashboard from './AdminDashboard';
import Login from './login';
import Register from './Register';
import MyOrders from './MyOrders';
import PaymentForm from './PaymentForm';
import PharmacyHeader from './PharmacyHeader';
import './App.css';

const API_URL = 'http://localhost:3000/api';
const BACKEND_URL = 'http://localhost:3000';

// CONVERT MEDICINE IMAGE PATH TO A WORKING URL
function getProductImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return '';

  const cleanPath = imageUrl.trim();

  if (!cleanPath) return '';

  if (/^https?:\/\//i.test(cleanPath)) {
    return cleanPath;
  }

  return `${BACKEND_URL}${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;
}

// REUSABLE MEDICINE IMAGE WITH AUTOMATIC FALLBACK
function MedicineImage({ imageUrl, name, className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);

  const imageSrc = getProductImageUrl(imageUrl);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  if (!imageSrc || imageFailed) {
    return (
      <div className={`medicine-image-fallback ${className}`}>
        <span>💊</span>
        <small>{name || 'Medicine image unavailable'}</small>
      </div>
    );
  }

  return (
    <img
      className={className}
      src={imageSrc}
      alt={name || 'Medicine'}
      loading="lazy"
      onError={() => {
        console.error('Medicine image failed:', imageSrc);
        setImageFailed(true);
      }}
    />
  );
}

const translations = {
  English: {
    home: 'Home',
    medicines: 'Medicines',
    about: 'About',
    myOrders: 'My Orders',
    admin: 'Admin',
    login: 'Login',
    register: 'Register',
    logout: 'Logout',
    explore: 'Explore Medicines',
    welcome: 'WELCOME TO HARAMAYA ONLINE PHARMACY',
    health: 'Your Health,',
    priority: 'Our Priority.',
    description: 'Explore our medicine catalog and find the healthcare products you need, conveniently in one place.',
    products: 'Products',
    localCurrency: 'Local currency',
    onlineAccess: 'Online access',
    catalog: 'OUR PHARMACY CATALOG',
    exploreMedicines: 'Explore Our Medicines',
    database: 'Products loaded directly from your MySQL database.',
    search: 'Search medicine name or category...',
    all: 'All',
    sort: 'Sort by price',
    defaultSort: 'Default order',
    lowHigh: 'Price: Low to High',
    highLow: 'Price: High to Low',
    favourites: 'Favourites',
    allMedicines: 'All Medicines',
    available: 'products available',
    loading: 'Loading medicines...',
    noMedicines: 'No medicines found.',
    details: 'View Details',
    addCart: '＋ Add to Cart',
    outOfStock: 'Out of Stock',
    prescriptionRequired: 'Prescription required',
    stock: 'Stock',
    cart: 'Your Shopping Cart',
    emptyCart: 'Your cart is empty. Add some products!',
    remove: 'Remove',
    total: 'Total',
    customerInfo: 'Customer Information',
    loginBeforeOrder: 'Please log in or register before placing your order.',
    loginPopupTitle: 'Login Required',
    loginPopupMessage: 'Welcome to Haramaya Online Pharmacy!',
    loginPopupDescription: 'Please sign in to your account or create a new account before placing your order.',
    loginPopupNote: 'Your shopping cart will be saved while you sign in.',
    continueShopping: 'Continue Shopping',
    fullName: 'Your Full Name',
    phone: 'Phone Number',
    address: 'Delivery Address',
    prescription: 'Medical Prescription',
    prescriptionDescription: 'Your cart contains medicine that requires a prescription. Please upload a clear image of your prescription.',
    selectPrescription: 'Select Prescription Image',
    prescriptionFormats: 'Accepted formats: JPG, PNG, WEBP. Maximum size: 5 MB.',
    preview: 'Prescription preview:',
    removeImage: 'Remove Image',
    prescriptionMissing: 'Prescription image is required for this order.',
    placing: 'Placing Order...',
    placeOrder: 'Place Order',
    aboutTitle: 'Haramaya Online Pharmacy',
    aboutDescription: 'A database management system project for convenient online pharmacy catalog browsing and ordering.',
    price: 'Price',
    category: 'Category',
    genericName: 'Generic Name',
    descriptionLabel: 'Description',
    close: 'Close',
    theme: 'Dark Mode',
    language: 'Language',
    favouriteAdded: 'Added to favourites',
    favouriteRemoved: 'Removed from favourites',
    addedSuccessfully: 'Added Successfully!',
    medicineAdded: 'has been added to your cart.',
    closeNotification: 'Close notification'
  },

  AfaanOromoo: {
    home: 'Mana',
    medicines: 'Qorichoota',
    about: 'Waa’ee Keenya',
    myOrders: 'Ajajawwan Koo',
    admin: 'Bulchaa',
    login: 'Seeni',
    register: 'Galmaa’i',
    logout: 'Ba’i',
    explore: 'Qorichoota Ilaali',
    welcome: 'BAGA GARA FARMASII ONLAAINII HARAMAYAA DHUFTAN',
    health: 'Fayyaan Keessan,',
    priority: 'Dursa Keenya.',
    description: 'Qorichoota keenya keessa ilaalaa, oomishaalee fayyaa barbaaddan bakka tokkotti argadhaa.',
    products: 'Oomishaalee',
    localCurrency: 'Maallaqa biyya keessaa',
    onlineAccess: 'Tajaajila onlaayinii',
    catalog: 'TARREE QORICHAA KEENYA',
    exploreMedicines: 'Qorichoota Keenya Ilaalaa',
    database: 'Oomishaaleen kuusdeetaa MySQL keessan irraa dhufu.',
    search: 'Maqaa qorichaa ykn gosa barbaadi...',
    all: 'Hunda',
    sort: 'Gatii irratti tartiibessi',
    defaultSort: 'Tartiiba duraa',
    lowHigh: 'Gatii gadi irraa olitti',
    highLow: 'Gatii ol irraa gadiitti',
    favourites: 'Filatamoo',
    allMedicines: 'Qorichoota Hunda',
    available: 'oomisha argamu',
    loading: 'Qorichoota fe’aa jira...',
    noMedicines: 'Qorichi hin argamne.',
    details: 'Bal’ina Ilaali',
    addCart: '＋ Gara Gaarii Dabaluu',
    outOfStock: 'Kuusaan Hin Jiru',
    prescriptionRequired: 'Ajaja ogeessaa barbaada',
    stock: 'Kuusaa',
    cart: 'Gaarii Bittaa Keessan',
    emptyCart: 'Gaariin keessan duwwaa dha. Oomisha dabaladhaa!',
    remove: 'Haqi',
    total: 'Waliigala',
    customerInfo: 'Odeeffannoo Maamilaa',
    loginBeforeOrder: 'Ajaja galchuu dura seenaa ykn galmaa’aa.',
    loginPopupTitle: 'Seenuun Barbaachisaa Dha',
    loginPopupMessage: 'Gara Farmasii Onlaayinii Haramayaa Nagaan Dhuftan!',
    loginPopupDescription: 'Ajaja keessan galchuu dura herrega keessanitti seenaa ykn herrega haaraa banuu qabdu.',
    loginPopupNote: 'Yeroo seentan gaariin bittaa keessan ni eegama.',
    continueShopping: 'Bittaa Itti Fufi',
    fullName: 'Maqaa Guutuu',
    phone: 'Lakkoofsa Bilbilaa',
    address: 'Teessoo Geessumsaa',
    prescription: 'Ajaja Yaalaa',
    prescriptionDescription: 'Gaariin keessan qoricha ajaja ogeessaa barbaadu qaba. Suuraa ajaja keessanii olkaa’aa.',
    selectPrescription: 'Suuraa Ajaja Filadhu',
    prescriptionFormats: 'JPG, PNG, WEBP ni fudhatama. Guddinni isaa MB 5 ol ta’uu hin qabu.',
    preview: 'Suuraa ajajaa:',
    removeImage: 'Suuraa Haqi',
    prescriptionMissing: 'Ajaja yaalaa olkaa’uun dirqama.',
    placing: 'Ajaja galchaa jira...',
    placeOrder: 'Ajaja Galchi',
    aboutTitle: 'Farmasii Onlaayinii Haramayaa',
    aboutDescription: 'Pirojektii sirna bulchiinsa kuusdeetaa qorichoota onlaayinii ilaaluufi ajajuu.',
    price: 'Gatii',
    category: 'Gosa',
    genericName: 'Maqaa Waliigalaa',
    descriptionLabel: 'Ibsa',
    close: 'Cufi',
    theme: 'Haala Dukkanaa’aa',
    language: 'Afaan',
    favouriteAdded: 'Filatamootti dabalame',
    favouriteRemoved: 'Filatamoo keessaa haqame',
    addedSuccessfully: 'Milkaa’inaan Dabalame!',
    medicineAdded: 'gara gaarii bittaa keessaniitti dabalameera.',
    closeNotification: 'Beeksisa Cufi'
  }
};

function App() {
  const [showAdmin, setShowAdmin] = useState(false);
  const [authPage, setAuthPage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState('');
  const [showMyOrders, setShowMyOrders] = useState(false);
  const [pendingPayment, setPendingPayment] = useState(null);

  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);

  const [sortOrder, setSortOrder] = useState('default');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [favourites, setFavourites] = useState([]);
  const [showFavourites, setShowFavourites] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState('English');

  // LOGIN REQUIRED POPUP
  const [showLoginRequired, setShowLoginRequired] = useState(false);

  // ADD TO CART SUCCESS NOTIFICATION
  const [cartMessage, setCartMessage] = useState('');

  const t = translations[language];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const [prescriptionFile, setPrescriptionFile] = useState(null);
  const [prescriptionPreview, setPrescriptionPreview] = useState('');

  const [orderMessage, setOrderMessage] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // SCROLL REVEAL ANIMATIONS
  useEffect(() => {
    const elements = document.querySelectorAll(
      '.animate-on-scroll:not(.animate-visible)'
    );

    if (!('IntersectionObserver' in window)) {
      elements.forEach(element =>
        element.classList.add('animate-visible')
      );
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    elements.forEach(element => observer.observe(element));

    return () => observer.disconnect();
  }, [products, loading, selectedProduct]);

  const requiresPrescription = cart.some(
    item => Number(item.requires_prescription) === 1
  );

  // PRESCRIPTION IMAGE PREVIEW
  useEffect(() => {
    if (!prescriptionFile) {
      setPrescriptionPreview('');
      return;
    }

    const previewURL = URL.createObjectURL(prescriptionFile);
    setPrescriptionPreview(previewURL);

    return () => URL.revokeObjectURL(previewURL);
  }, [prescriptionFile]);

  // CLOSE LOGIN POPUP WITH ESCAPE KEY
  useEffect(() => {
    if (!showLoginRequired) return;

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setShowLoginRequired(false);
      }
    }

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, [showLoginRequired]);

  // LOAD PRODUCTS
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

  useEffect(() => {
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
    setShowLoginRequired(false);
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
    setShowAdmin(false);
    setPendingPayment(null);
    setShowLoginRequired(false);
    setCart([]);
    setCartMessage('');
  }

  // NAVIGATION FUNCTIONS
  function openMyOrders() {
    if (!currentUser || !authToken) {
      setAuthPage('login');
      return;
    }

    setShowMyOrders(true);
  }

  function openAdmin() {
    if (!currentUser || !authToken) {
      setAuthPage('login');
      return;
    }

    if (
      currentUser.role !== 'admin' &&
      currentUser.role !== 'pharmacist'
    ) {
      alert('You do not have permission to access the admin dashboard.');
      return;
    }

    setShowAdmin(true);
  }

  function scrollToSection(sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth'
    });
  }

  // LOGIN REQUIRED POPUP ACTIONS
  function openLoginFromPopup() {
    setShowLoginRequired(false);
    setAuthPage('login');
  }

  function openRegisterFromPopup() {
    setShowLoginRequired(false);
    setAuthPage('register');
  }

  function closeLoginPopup() {
    setShowLoginRequired(false);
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

    const matchesFavourite =
      !showFavourites ||
      favourites.includes(product.product_id);

    return matchesSearch && matchesCategory && matchesFavourite;
  });

  // SORT PRODUCTS BY PRICE
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortOrder === 'low-high') {
      return Number(a.price_etb) - Number(b.price_etb);
    }

    if (sortOrder === 'high-low') {
      return Number(b.price_etb) - Number(a.price_etb);
    }

    return 0;
  });

  // TOGGLE FAVOURITES
  function toggleFavourite(productId) {
    setFavourites(previous => {
      if (previous.includes(productId)) {
        return previous.filter(id => id !== productId);
      }

      return [...previous, productId];
    });
  }

  // ADD TO CART WITH SUCCESS NOTIFICATION
  function addToCart(product) {
    const existing = cart.find(
      item => item.product_id === product.product_id
    );

    // CHECK STOCK BEFORE ADDING
    if (Number(product.stock_quantity) <= 0) {
      alert('This product is out of stock.');
      return;
    }

    if (
      existing &&
      existing.quantity >= Number(product.stock_quantity)
    ) {
      alert('Not enough stock available.');
      return;
    }

    // ADD OR INCREASE QUANTITY
    if (existing) {
      setCart(previous =>
        previous.map(item =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart(previous => [
        ...previous,
        { ...product, quantity: 1 }
      ]);
    }

    // DISPLAY MEDICINE NAME AND SUCCESS MESSAGE
    setCartMessage(
      `${product.name} ${t.medicineAdded}`
    );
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
    // SHOW MODERN LOGIN POPUP INSTEAD OF BROWSER ALERT
    if (!currentUser || !authToken) {
      setShowLoginRequired(true);
      return;
    }

    if (cart.length === 0) {
      alert('Your cart is empty.');
      return;
    }

    if (!customerName.trim() || !phone.trim() || !address.trim()) {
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

      setPendingPayment({
        order_id: data.order_id,
        total_amount: data.total_amount,
        prescription_status: data.prescription_status
      });

      setOrderMessage('');
      setCart([]);
      setPhone('');
      setAddress('');
      setPrescriptionFile(null);

    } catch (err) {
      setOrderMessage(err.message || 'Unable to place order.');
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
        token={authToken}
        currentUser={currentUser}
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

  // CUSTOMER PAYMENT SCREEN
  if (pendingPayment) {
    return (
      <PaymentForm
        token={authToken}
        order={pendingPayment}
        onBack={() => setPendingPayment(null)}
        onSuccess={() => {
          setPendingPayment(null);
          setShowMyOrders(true);
        }}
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
    <div className={`pharmacy ${darkMode ? 'dark-mode' : ''}`}>

      {/* NEW PHARMACY NAVIGATION */}
      <PharmacyHeader
        cart={cart}
        currentUser={currentUser}
        onHome={() => {
          window.location.hash = 'home';
          scrollToSection('home');
        }}
        onMedicines={() => {
          window.location.hash = 'products';
          scrollToSection('products');
        }}
        onAbout={() => {
          window.location.hash = 'about';
          scrollToSection('about');
        }}
        onCart={() => scrollToSection('cart')}
        onMyOrders={openMyOrders}
        onAdmin={openAdmin}
        onLogin={() => setAuthPage('login')}
        onRegister={() => setAuthPage('register')}
        onLogout={handleLogout}
      />

      {/* ADD TO CART SUCCESS NOTIFICATION */}
      {cartMessage && (
        <div
          className="cart-success-message"
          role="status"
          aria-live="polite"
        >
          <div className="cart-success-icon">
            ✓
          </div>

          <div className="cart-success-content">
            <strong>{t.addedSuccessfully}</strong>
            <p>{cartMessage}</p>
          </div>

          <button
            type="button"
            className="cart-success-close"
            onClick={() => setCartMessage('')}
            aria-label={t.closeNotification}
          >
            ×
          </button>
        </div>
      )}

      {/* LANGUAGE AND DARK MODE SETTINGS */}
      <div className="display-settings">
        <select
          value={language}
          onChange={event => setLanguage(event.target.value)}
          aria-label="Select language"
        >
          <option value="English">English</option>
          <option value="AfaanOromoo">Afaan Oromoo</option>
        </select>

        <button
          type="button"
          onClick={() => setDarkMode(previous => !previous)}
        >
          {darkMode ? '☀️ Light' : `🌙 ${t.theme}`}
        </button>
      </div>

      <main>

        {/* MODERN PHARMACY HERO */}
        <section
          className="hero modern-hero animate-on-scroll"
          id="home"
        >
          <div className="hero-content modern-hero-content">
            <p className="eyebrow">
              {t.welcome}
            </p>

            <h1>
              {t.health} <span>{t.priority}</span>
            </h1>

            <p className="hero-description">
              {t.description}
            </p>

            <div className="hero-actions">
              <a href="#products" className="shop-button">
                ✚ {t.explore}
              </a>

              <a href="#cart" className="upload-prescription-button">
                ↑ {t.prescription}
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>{products.length}+</strong>
                <small>{t.products}</small>
              </div>

              <div>
                <strong>ETB</strong>
                <small>{t.localCurrency}</small>
              </div>

              <div>
                <strong>24/7</strong>
                <small>{t.onlineAccess}</small>
              </div>
            </div>
          </div>

          <div className="modern-hero-image">
            <img
              src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=900&q=85"
              alt="Healthcare professional"
            />

            <div className="hero-image-label">
              <span>✚</span>
              Your Health Matters
            </div>
          </div>
        </section>

        {/* HEALTH CONCERNS */}
        <section className="health-concerns animate-on-scroll">
          <div className="health-heading">
            <div>
              <p className="eyebrow">HEALTHCARE CATEGORIES</p>
              <h2>Shop by Health Concerns</h2>
              <p>Explore products by healthcare category.</p>
            </div>

            <a href="#products">View All →</a>
          </div>

          <div className="health-category-grid">
            {[
              { icon: '❤️', name: 'Heart Health', term: 'heart' },
              { icon: '🫁', name: 'Respiratory', term: 'respiratory' },
              { icon: '🩺', name: 'General Health', term: 'health' },
              { icon: '🦷', name: 'Dental Care', term: 'dental' },
              { icon: '🧴', name: 'Skin Care', term: 'skin' },
              { icon: '💊', name: 'Medicines', term: 'medicine' }
            ].map(item => (
              <button
                type="button"
                className="health-category-card animate-on-scroll"
                key={item.name}
                onClick={() => {
                  setSearch(item.term);
                  setCategory('All');
                  setShowFavourites(false);

                  scrollToSection('products');
                }}
              >
                <span>{item.icon}</span>
                <strong>{item.name}</strong>
              </button>
            ))}
          </div>
        </section>

        {/* MEDICINES */}
        <section
          className="products-section animate-on-scroll"
          id="products"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t.catalog}</p>
              <h2>{t.exploreMedicines}</h2>
              <p>{t.database}</p>
            </div>

            <div className="product-count">
              {products.length} {t.available}
            </div>
          </div>

          {/* SEARCH AND FILTERS */}
          <div className="filters">
            <input
              type="search"
              placeholder={t.search}
              value={search}
              onChange={event => setSearch(event.target.value)}
            />

            <select
              value={category}
              onChange={event => setCategory(event.target.value)}
            >
              {categories.map(item => (
                <option key={item} value={item}>
                  {item === 'All' ? t.all : item}
                </option>
              ))}
            </select>

            <select
              value={sortOrder}
              onChange={event => setSortOrder(event.target.value)}
              aria-label="Sort medicines by price"
            >
              <option value="default">{t.defaultSort}</option>
              <option value="low-high">{t.lowHigh}</option>
              <option value="high-low">{t.highLow}</option>
            </select>

            <button
              type="button"
              className="favourites-filter"
              onClick={() => setShowFavourites(previous => !previous)}
            >
              ❤️ {showFavourites ? t.allMedicines : t.favourites}
              {' '}({favourites.length})
            </button>
          </div>

          {loading && (
            <p className="message">{t.loading}</p>
          )}

          {error && (
            <div className="error-message">
              {error}

              <button
                type="button"
                onClick={loadProducts}
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && sortedProducts.length === 0 && (
            <p className="message">{t.noMedicines}</p>
          )}

          {/* PRODUCT CARDS */}
          <div className="product-grid">
            {sortedProducts.map(product => (
              <article
                className="product-card animate-on-scroll"
                key={product.product_id}
              >
                <div className="product-image">

                  <MedicineImage
                    imageUrl={product.image_url}
                    name={product.name}
                  />

                  {Number(product.requires_prescription) === 1 && (
                    <span className="prescription">
                      {t.prescriptionRequired}
                    </span>
                  )}

                  <button
                    type="button"
                    className={`favourite-button ${
                      favourites.includes(product.product_id)
                        ? 'favourite-active'
                        : ''
                    }`}
                    onClick={() => toggleFavourite(product.product_id)}
                    aria-label="Add or remove favourite"
                    title="Add or remove favourite"
                  >
                    {favourites.includes(product.product_id) ? '❤️' : '🤍'}
                  </button>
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
                      {t.stock}: {product.stock_quantity}
                    </small>
                  </div>

                  <button
                    className="details-button"
                    type="button"
                    onClick={() => setSelectedProduct(product)}
                  >
                    {t.details}
                  </button>

                  <button
                    className="add-button"
                    type="button"
                    onClick={() => addToCart(product)}
                    disabled={Number(product.stock_quantity) <= 0}
                  >
                    {Number(product.stock_quantity) > 0
                      ? t.addCart
                      : t.outOfStock}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* MEDICINE DETAILS POPUP */}
        {selectedProduct && (
          <div
            className="medicine-modal-overlay"
            onClick={() => setSelectedProduct(null)}
          >
            <div
              className="medicine-modal modal-animated"
              onClick={event => event.stopPropagation()}
            >
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedProduct(null)}
              >
                ×
              </button>

              <MedicineImage
                imageUrl={selectedProduct.image_url}
                name={selectedProduct.name}
                className="modal-product-image"
              />

              <h2>{selectedProduct.name}</h2>

              <p>
                <strong>{t.genericName}: </strong>
                {selectedProduct.generic_name || 'Not specified'}
              </p>

              <p>
                <strong>{t.category}: </strong>
                {selectedProduct.category || 'Not specified'}
              </p>

              <p>
                <strong>{t.price}: </strong>
                ETB {Number(selectedProduct.price_etb).toFixed(2)}
              </p>

              <p>
                <strong>{t.stock}: </strong>
                {selectedProduct.stock_quantity}
              </p>

              <p>
                <strong>{t.descriptionLabel}: </strong>
                {selectedProduct.description ||
                  'No additional description available.'}
              </p>

              {Number(selectedProduct.requires_prescription) === 1 && (
                <p className="prescription-notice">
                  📋 {t.prescriptionRequired}
                </p>
              )}

              <button
                type="button"
                className="add-button"
                disabled={Number(selectedProduct.stock_quantity) <= 0}
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
              >
                {t.addCart}
              </button>

              <button
                type="button"
                className="details-button"
                onClick={() => setSelectedProduct(null)}
              >
                {t.close}
              </button>
            </div>
          </div>
        )}

        {/* SHOPPING CART */}
        <section
          className="cart-section animate-on-scroll"
          id="cart"
        >
          <h2>{t.cart} 🛒</h2>

          {cart.length === 0 ? (
            <p>{t.emptyCart}</p>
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
                    {t.remove}
                  </button>
                </div>
              ))}

              <h3>
                {t.total}: ETB {cartTotal.toFixed(2)}
              </h3>
            </>
          )}

          {/* CHECKOUT */}
          {cart.length > 0 && (
            <div className="checkout-form">
              <h3>{t.customerInfo}</h3>

              {!currentUser && (
                <p>{t.loginBeforeOrder}</p>
              )}

              <input
                type="text"
                placeholder={t.fullName}
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                required
              />

              <input
                type="tel"
                placeholder={t.phone}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                required
              />

              <textarea
                placeholder={t.address}
                value={address}
                onChange={e => setAddress(e.target.value)}
                required
              />

              {/* PRESCRIPTION UPLOAD */}
              {requiresPrescription && (
                <div className="prescription-upload">
                  <h3>📋 {t.prescription}</h3>

                  <p>{t.prescriptionDescription}</p>

                  <label htmlFor="prescription-file">
                    {t.selectPrescription}
                  </label>

                  <input
                    id="prescription-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePrescriptionChange}
                  />

                  <small>{t.prescriptionFormats}</small>

                  {prescriptionPreview && (
                    <div className="prescription-preview">
                      <p>{t.preview}</p>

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
                        {t.removeImage}
                      </button>
                    </div>
                  )}

                  {!prescriptionFile && (
                    <p className="error-message">
                      {t.prescriptionMissing}
                    </p>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={placeOrder}
                disabled={placingOrder}
              >
                {placingOrder ? t.placing : t.placeOrder}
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
        <section
          className="about-section animate-on-scroll"
          id="about"
        >
          <h2>{t.aboutTitle}</h2>
          <p>{t.aboutDescription}</p>
        </section>
      </main>

      {/* MODERN LOGIN REQUIRED POPUP */}
      {showLoginRequired && (
        <div
          className="login-required-overlay"
          onClick={closeLoginPopup}
          role="presentation"
        >
          <div
            className="login-required-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-required-title"
            onClick={event => event.stopPropagation()}
          >
            <button
              type="button"
              className="login-required-close"
              onClick={closeLoginPopup}
              aria-label="Close login popup"
            >
              ×
            </button>

            <div className="login-required-icon">
              🔐
            </div>

            <h2 id="login-required-title">
              {t.loginPopupTitle}
            </h2>

            <h3>
              {t.loginPopupMessage}
            </h3>

            <p>
              {t.loginPopupDescription}
            </p>

            <div className="login-required-note">
              <span>🛒</span>
              <span>{t.loginPopupNote}</span>
            </div>

            <div className="login-required-actions">
              <button
                type="button"
                className="login-required-login"
                onClick={openLoginFromPopup}
              >
                <span>🔑</span>
                {t.login}
              </button>

              <button
                type="button"
                className="login-required-register"
                onClick={openRegisterFromPopup}
              >
                <span>👤</span>
                {t.register}
              </button>
            </div>

            <button
              type="button"
              className="login-required-footer"
              onClick={closeLoginPopup}
            >
              ← {t.continueShopping}
            </button>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="animate-on-scroll">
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
