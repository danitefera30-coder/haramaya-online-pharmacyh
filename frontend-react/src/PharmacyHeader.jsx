
import React from 'react';
import './PharmacyHeader.css';

export default function PharmacyHeader({
  cart = [],
  currentUser,
  onHome,
  onMedicines,
  onAbout,
  onCart,
  onMyOrders,
  onAdmin,
  onLogin,
  onRegister,
  onLogout
}) {
  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0
  );

  return (
    <div className="pharmacy-page">

      {/* NAVIGATION */}
      <header className="pharmacy-navbar">
        <a href="#home" className="pharmacy-brand" onClick={onHome}>
          <span className="brand-icon">✚</span>
          <span>
            <strong>Haramaya</strong>
            <small>ONLINE PHARMACY</small>
          </span>
        </a>

        <nav className="pharmacy-nav-links">
          <a href="#home" onClick={onHome}>Home</a>
          <a href="#products" onClick={onMedicines}>Medicines</a>
          <a href="#about" onClick={onAbout}>About</a>
        </nav>

        <div className="pharmacy-nav-actions">
          <button className="nav-action cart-button" onClick={onCart}>
            🛒
            <span>Your Cart</span>
            <b className="cart-count">{cartCount}</b>
          </button>

          {currentUser ? (
            <>
              <button className="nav-action" onClick={onMyOrders}>
                My Orders
              </button>

              {(currentUser.role === 'admin' ||
  currentUser.role === 'pharmacist') && (
                <button className="nav-action admin-button" onClick={onAdmin}>
                  Admin
                </button>
              )}

              <button className="nav-login" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button className="nav-login" onClick={onLogin}>
                Login
              </button>
              <button className="nav-register" onClick={onRegister}>
                Register
              </button>
            </>
          )}
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="pharmacy-hero" id="home">
        <div className="hero-overlay"></div>

        <div className="hero-content">
          <div className="hero-label">
            ✚ YOUR TRUSTED ONLINE PHARMACY
          </div>

          <h1>
            Your Health,
            <span> Our Priority.</span>
          </h1>

          <p>
            Discover quality medicines, trusted healthcare products,
            and convenient pharmacy services — all in one place.
          </p>

          <div className="hero-buttons">
            <a href="#products" className="hero-shop-button">
              Explore Medicines →
            </a>

            <a href="#about" className="hero-about-button">
              Learn More
            </a>
          </div>

          <div className="hero-benefits">
            <div>
              <span>✓</span>
              Quality Medicines
            </div>
            <div>
              <span>✓</span>
              Easy Ordering
            </div>
            <div>
              <span>✓</span>
              Trusted Pharmacy Care
            </div>
          </div>
        </div>

        <div className="hero-floating-card">
          <span className="floating-icon">💊</span>
          <div>
            <strong>Healthcare Made Easy</strong>
            <small>Your health matters to us.</small>
          </div>
        </div>
      </section>

    </div>
  );
}
