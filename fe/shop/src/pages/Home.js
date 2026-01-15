import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const navigate = useNavigate();

  const features = [
    { icon: 'verified', title: 'Chất lượng đảm bảo', desc: 'Sản phẩm từ vườn thông minh, tươi ngon, an toàn' },
    { icon: 'local_shipping', title: 'Giao hàng nhanh', desc: 'Giao trong ngày, miễn phí với đơn từ 200.000đ' },
    { icon: 'support_agent', title: 'Hỗ trợ 24/7', desc: 'Đội ngũ hỗ trợ nhiệt tình, sẵn sàng phục vụ' }
  ];

  const categories = [
    { name: 'Rau lá', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400' },
    { name: 'Củ quả', image: 'https://images.unsplash.com/photo-1546470427-227e9e3e0e4e?w=400' },
    { name: 'Củ', image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=400' },
    { name: 'Trái cây', image: 'https://images.unsplash.com/photo-1587049352846-4a222e784422?w=400' }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <span className="material-symbols-outlined hero-icon">eco</span>
            <h1 className="hero-title">Smart Garden Shop</h1>
            <p className="hero-subtitle">
              Rau củ quả sạch từ vườn thông minh - Tươi ngon mỗi ngày
            </p>
            <button className="hero-btn" onClick={() => navigate('/products')}>
              Mua sắm ngay
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="features">
        <div className="container">
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon">
                  <span className="material-symbols-outlined">{feature.icon}</span>
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-desc">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="categories">
        <div className="container">
          <h2 className="section-title">Danh mục sản phẩm</h2>
          <p className="section-subtitle">Sản phẩm tươi ngon từ các vườn thông minh</p>
          <div className="categories-grid">
            {categories.map((category) => (
              <div 
                key={category.name} 
                className="category-card"
                onClick={() => navigate('/products')}
              >
                <img 
                  src={category.image} 
                  alt={category.name} 
                  className="category-image"
                />
                <div className="category-name">{category.name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
