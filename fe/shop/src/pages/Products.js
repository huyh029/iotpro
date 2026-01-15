import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useCart } from '../contexts/CartContext';

const API_URL = 'http://localhost:5000/api';

const categories = ['Tất cả', 'Rau lá', 'Củ quả', 'Củ', 'Gia vị', 'Trái cây', 'Khác'];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const { addToCart } = useCart();

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, searchQuery]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== 'Tất cả') {
        params.append('category', selectedCategory);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const response = await fetch(`${API_URL}/shop-products/public?${params}`);
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error('Fetch products error:', error);
      toast.error('Không thể tải sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product) => {
    addToCart({
      id: product._id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      image: product.image || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400',
      category: product.category,
      stock: product.stock
    });
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Sản phẩm</h1>
        
        {/* Search */}
        <div className="search-box">
          <span className="material-symbols-outlined search-icon">search</span>
          <input
            type="text"
            className="search-input"
            placeholder="Tìm kiếm sản phẩm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Tabs */}
        <div className="tabs">
          {categories.map((category) => (
            <button
              key={category}
              className={`tab ${selectedCategory === category ? 'active' : ''}`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <span className="material-symbols-outlined" style={{ fontSize: '4rem', marginBottom: '1rem' }}>
            inventory_2
          </span>
          <p>Không tìm thấy sản phẩm</p>
        </div>
      ) : (
        <div className="products-grid">
          {products.map((product) => (
            <div key={product._id} className="product-card">
              <img
                src={product.image || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400'}
                alt={product.name}
                className="product-image"
              />
              <div className="product-content">
                <div className="product-category">{product.category}</div>
                <h3 className="product-name">{product.name}</h3>
                <p className="product-desc">{product.description}</p>
                <div className="product-footer">
                  <div>
                    <span className="product-price">
                      {product.price?.toLocaleString('vi-VN')}đ
                    </span>
                    <span className="product-unit">/{product.unit}</span>
                  </div>
                  <span className="product-stock">Còn {product.stock} {product.unit}</span>
                </div>
                <button
                  className="add-cart-btn"
                  onClick={() => handleAddToCart(product)}
                  disabled={product.stock <= 0}
                  style={{ marginTop: '0.75rem', width: '100%', justifyContent: 'center' }}
                >
                  <span className="material-symbols-outlined">add_shopping_cart</span>
                  {product.stock > 0 ? 'Thêm vào giỏ' : 'Hết hàng'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
