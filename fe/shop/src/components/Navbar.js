import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { getCartCount } = useCart();
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    setShowUserMenu(false);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand" onClick={() => navigate('/')}>
          <div className="navbar-brand-icon">
            <span className="material-symbols-outlined">eco</span>
          </div>
          <span className="navbar-brand-text">Smart Garden Shop</span>
        </div>

        <div className="navbar-nav">
          <button 
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
            onClick={() => navigate('/')}
          >
            <span className="material-symbols-outlined">home</span>
            <span>Trang chủ</span>
          </button>
          <button 
            className={`nav-link ${isActive('/products') ? 'active' : ''}`}
            onClick={() => navigate('/products')}
          >
            <span className="material-symbols-outlined">storefront</span>
            <span>Sản phẩm</span>
          </button>
          
          <button 
            className="cart-btn"
            onClick={() => navigate('/cart')}
          >
            <span className="material-symbols-outlined">shopping_cart</span>
            {getCartCount() > 0 && (
              <span className="cart-badge">{getCartCount()}</span>
            )}
          </button>

          {user ? (
            <div className="user-dropdown">
              <button 
                className="user-btn"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <div className="user-avatar-small">
                  {user.fullName?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="user-name">{user.fullName?.split(' ')[0]}</span>
                <span className="material-symbols-outlined">expand_more</span>
              </button>
              
              {showUserMenu && (
                <div className="user-menu">
                  <button onClick={() => { navigate('/profile'); setShowUserMenu(false); }}>
                    <span className="material-symbols-outlined">person</span>
                    Tài khoản
                  </button>
                  <button onClick={() => { navigate('/my-orders'); setShowUserMenu(false); }}>
                    <span className="material-symbols-outlined">receipt_long</span>
                    Đơn hàng
                  </button>
                  <div className="menu-divider"></div>
                  <button onClick={handleLogout} className="logout-item">
                    <span className="material-symbols-outlined">logout</span>
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button 
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/login')}
            >
              Đăng nhập
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
