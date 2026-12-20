import { request, uploadNode, fetchQrcode, BASE_URL } from './request';

// ---------- 认证 ----------
export const login = (username, password) =>
  request({ url: '/api/auth/login', method: 'POST', data: { username, password }, auth: false });

export const register = (data) =>
  request({ url: '/api/auth/register', method: 'POST', data, auth: false });

// ---------- 商品 ----------
export const getPublicProducts = (params = {}) => {
  const q = [];
  if (params.category) q.push(`category=${encodeURIComponent(params.category)}`);
  if (params.keyword) q.push(`keyword=${encodeURIComponent(params.keyword)}`);
  return request({ url: '/api/products/public' + (q.length ? '?' + q.join('&') : ''), auth: false });
};

export const getProducts = (status) =>
  request({ url: '/api/products' + (status ? `?status=${status}` : '') });

export const getProduct = (id) => request({ url: `/api/products/${id}` });

export const createProduct = (data) => request({ url: '/api/products', method: 'POST', data });

export const updateProduct = (id, data) =>
  request({ url: `/api/products/${id}`, method: 'PUT', data });

export const submitProduct = (id) =>
  request({ url: `/api/products/${id}/submit`, method: 'POST' });

export const approveProduct = (id) =>
  request({ url: `/api/products/${id}/approve`, method: 'POST' });

export const rejectProduct = (id, reason) =>
  request({ url: `/api/products/${id}/reject`, method: 'POST', data: { reason } });

export const offShelfProduct = (id) =>
  request({ url: `/api/products/${id}/off-shelf`, method: 'POST' });

// 上传商品实物图
export function uploadCover(productId, filePath) {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: BASE_URL + `/api/products/${productId}/cover`,
      filePath,
      name: 'photo',
      header: { Authorization: 'Bearer ' + uni.getStorageSync('token') },
      success: (res) => {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (e) {}
        if (body.code === 0) return resolve(body.data);
        uni.showToast({ title: body.msg || '上传失败', icon: 'none' });
        reject(body);
      },
      fail: reject,
    });
  });
}

// ---------- 节点 ----------
export const getNodes = (productId) => request({ url: `/api/nodes?productId=${productId}` });
export const deleteNode = (id) => request({ url: `/api/nodes/${id}`, method: 'DELETE' });

// ---------- 购物车 ----------
export const getCart = () => request({ url: '/api/cart' });
export const addCart = (productId, quantity = 1) =>
  request({ url: '/api/cart', method: 'POST', data: { productId, quantity } });
export const updateCart = (id, quantity) =>
  request({ url: `/api/cart/${id}`, method: 'PUT', data: { quantity } });
export const removeCart = (id) => request({ url: `/api/cart/${id}`, method: 'DELETE' });

// ---------- 订单 ----------
export const createOrder = (data) => request({ url: '/api/orders', method: 'POST', data });
export const getMyOrders = (status) =>
  request({ url: '/api/orders' + (status ? `?status=${status}` : '') });
export const getOrder = (id) => request({ url: `/api/orders/${id}` });
export const payOrder = (id) => request({ url: `/api/orders/${id}/pay`, method: 'POST' });
export const confirmOrder = (id) => request({ url: `/api/orders/${id}/confirm`, method: 'POST' });
export const cancelOrder = (id) => request({ url: `/api/orders/${id}/cancel`, method: 'POST' });

// 农户订单（发货用）
export const farmerOrders = (status) =>
  request({ url: '/api/orders/farmer/mine' + (status ? `?status=${status}` : '') });

// 评论
export const getComments = (productId) =>
  request({ url: `/api/comments?productId=${productId}`, auth: false });
export const createComment = (data) =>
  request({ url: '/api/comments', method: 'POST', data });

// ---------- 资讯 ----------
export const getArticles = () => request({ url: '/api/articles', auth: false });
export const getArticle = (id) => request({ url: `/api/articles/${id}`, auth: false });
export const createArticle = (data) => request({ url: '/api/articles', method: 'POST', data });
export const updateArticle = (id, data) =>
  request({ url: `/api/articles/${id}`, method: 'PUT', data });
export const deleteArticle = (id) => request({ url: `/api/articles/${id}`, method: 'DELETE' });

// ---------- 后台 ----------
export const adminStats = () => request({ url: '/api/admin/stats' });
export const adminUsers = (role) =>
  request({ url: '/api/admin/users' + (role ? `?role=${role}` : '') });
export const createStaff = (data) => request({ url: '/api/admin/users', method: 'POST', data });
export const setUserStatus = (id, status) =>
  request({ url: `/api/admin/users/${id}/status`, method: 'PUT', data: { status } });
export const adminProducts = (status) =>
  request({ url: '/api/admin/products' + (status ? `?status=${status}` : '') });
export const adminOrders = () => request({ url: '/api/orders/admin/all' });
export const shipOrder = (id, data) =>
  request({ url: `/api/orders/${id}/ship`, method: 'POST', data });

// ---------- 其他 ----------
export const traceByCode = (code) => request({ url: `/api/trace/${code}`, auth: false });
export const getMessages = () => request({ url: '/api/messages' });
export const getUnreadCount = () => request({ url: '/api/messages/unread-count' });
export const readMessage = (id) => request({ url: `/api/messages/${id}/read`, method: 'PUT' });

export { request, uploadNode, fetchQrcode, BASE_URL };

export const fullUrl = (p) => (p && p.startsWith('/') ? BASE_URL + p : p);