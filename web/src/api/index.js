import { request, uploadNode, fetchQrcode, BASE_URL } from './request';

// 认证
export const login = (username, password) =>
  request({ url: '/api/auth/login', method: 'POST', data: { username, password }, auth: false });

// 产品
export const getProducts = (status) =>
  request({ url: '/api/products' + (status ? `?status=${status}` : '') });

export const getProduct = (id) => request({ url: `/api/products/${id}` });

export const createProduct = (data) =>
  request({ url: '/api/products', method: 'POST', data });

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

// 节点
export const getNodes = (productId) => request({ url: `/api/nodes?productId=${productId}` });

export const deleteNode = (id) => request({ url: `/api/nodes/${id}`, method: 'DELETE' });

export { request, uploadNode, fetchQrcode, BASE_URL };

// 公开溯源
export const traceByCode = (code) => request({ url: `/api/trace/${code}`, auth: false });

// 消息
export const getMessages = () => request({ url: '/api/messages' });
export const getUnreadCount = () => request({ url: '/api/messages/unread-count' });
export const readMessage = (id) => request({ url: `/api/messages/${id}/read`, method: 'PUT' });

// 图片完整地址（本地存储返回 /uploads/xxx.jpg）
export const fullUrl = (p) => (p && p.startsWith('/') ? BASE_URL + p : p);