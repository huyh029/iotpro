# Shop Rau Củ Quả - E-commerce Frontend

Ứng dụng mua bán rau củ quả trực tuyến được xây dựng bằng React và Material-UI.

## 🎯 Tính năng

### Khách hàng
- **Trang chủ**: Giới thiệu về cửa hàng, danh mục sản phẩm
- **Sản phẩm**: 
  - Xem danh sách sản phẩm
  - Lọc theo danh mục (Rau lá, Củ quả, Củ, Gia vị, Trái cây)
  - Tìm kiếm sản phẩm
  - Thêm vào giỏ hàng với số lượng tùy chỉnh
- **Giỏ hàng**:
  - Xem danh sách sản phẩm đã chọn
  - Cập nhật số lượng
  - Xóa sản phẩm
  - Tính tổng tiền tự động
- **Thanh toán**:
  - Nhập thông tin giao hàng
  - Chọn phương thức thanh toán (COD/Chuyển khoản)
  - Miễn phí ship cho đơn từ 200k
  - Xác nhận đơn hàng

### Sản phẩm có sẵn
- **Rau lá**: Cải xanh, Rau muống, Xà lách, Rau dền
- **Củ quả**: Cà chua, Dưa chuột, Ớt chuông, Bí đỏ
- **Củ**: Khoai tây, Cà rót, Củ cải trắng, Khoai lang
- **Gia vị**: Hành tây, Tỏi, Gừng
- **Trái cây**: Dưa hấu, Chuối, Cam

## 🚀 Cài đặt và chạy

### Yêu cầu
- Node.js >= 14
- npm hoặc yarn

### Cài đặt dependencies
```bash
cd fe/shop
npm install
```

### Chạy development server
```bash
npm start
```

App sẽ chạy tại: http://localhost:3000

### Build production
```bash
npm run build
```

## 📁 Cấu trúc thư mục

```
fe/shop/
├── public/
├── src/
│   ├── components/
│   │   ├── Navbar.js          # Navigation bar
│   │   └── ProductCard.js     # Card hiển thị sản phẩm
│   ├── contexts/
│   │   └── CartContext.js     # Context quản lý giỏ hàng
│   ├── data/
│   │   └── products.js        # Dữ liệu sản phẩm
│   ├── pages/
│   │   ├── Home.js            # Trang chủ
│   │   ├── Products.js        # Danh sách sản phẩm
│   │   ├── Cart.js            # Giỏ hàng
│   │   ├── Checkout.js        # Thanh toán
│   │   └── OrderSuccess.js    # Đặt hàng thành công
│   ├── App.js                 # Main app component
│   └── index.js               # Entry point
└── package.json
```

## 🛠️ Công nghệ sử dụng

- **React 18**: Framework chính
- **React Router DOM**: Routing
- **Material-UI (MUI)**: UI components
- **Axios**: HTTP client (sẵn sàng tích hợp API)
- **React Hot Toast**: Notifications
- **Context API**: State management

## 💡 Tính năng nổi bật

### Giỏ hàng thông minh
- Lưu trữ local storage (giữ giỏ hàng khi reload)
- Cập nhật số lượng real-time
- Tính tổng tiền tự động
- Badge hiển thị số lượng sản phẩm

### UI/UX
- Responsive design (mobile, tablet, desktop)
- Material Design
- Smooth animations
- Toast notifications
- Loading states

### Tối ưu hóa
- Component reusability
- Context API cho state management
- Lazy loading images
- Optimized re-renders

## 🔌 Tích hợp Backend (Tùy chọn)

Để tích hợp với backend API:

1. Tạo file `src/config.js`:
```javascript
export const API_URL = 'http://localhost:5000/api';
```

2. Tạo service files trong `src/services/`:
```javascript
// src/services/productService.js
import axios from 'axios';
import { API_URL } from '../config';

export const getProducts = () => axios.get(`${API_URL}/products`);
export const createOrder = (orderData) => axios.post(`${API_URL}/orders`, orderData);
```

3. Sử dụng trong components:
```javascript
import { getProducts } from '../services/productService';

useEffect(() => {
  const fetchProducts = async () => {
    const response = await getProducts();
    setProducts(response.data);
  };
  fetchProducts();
}, []);
```

## 📝 Ghi chú

- Hiện tại app sử dụng dữ liệu tĩnh từ `src/data/products.js`
- Giỏ hàng được lưu trong localStorage
- Đơn hàng chỉ được log ra console (chưa gửi đến backend)
- Hình ảnh sử dụng từ Unsplash

## 🎨 Tùy chỉnh

### Thay đổi màu sắc chủ đạo
Sửa trong `src/App.js`:
```javascript
const theme = createTheme({
  palette: {
    primary: {
      main: '#4caf50', // Màu xanh lá
    },
    secondary: {
      main: '#ff9800', // Màu cam
    },
  },
});
```

### Thêm sản phẩm mới
Sửa file `src/data/products.js`:
```javascript
{
  id: 19,
  name: 'Tên sản phẩm',
  category: 'Danh mục',
  price: 25000,
  unit: 'kg',
  image: 'URL hình ảnh',
  description: 'Mô tả',
  stock: 50
}
```

## 🚀 Triển khai

### Vercel
```bash
npm run build
vercel --prod
```

### Netlify
```bash
npm run build
netlify deploy --prod --dir=build
```

## 📞 Hỗ trợ

Nếu có vấn đề, vui lòng tạo issue hoặc liên hệ qua email.

---

**Phát triển bởi**: Smart Garden Team
**Version**: 1.0.0
