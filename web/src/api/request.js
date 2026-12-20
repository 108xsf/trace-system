// 统一请求封装：自动带 Token、统一错误提示、401 自动回登录页
import { BASE_URL } from './config';

export function request({ url, method = 'GET', data, auth = true }) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = uni.getStorageSync('token');
      if (token) header.Authorization = 'Bearer ' + token;
    }
    uni.request({
      url: BASE_URL + url,
      method,
      data,
      header,
      success: (res) => {
        const body = res.data || {};
        if (res.statusCode === 401) {
          uni.removeStorageSync('token');
          uni.removeStorageSync('user');
          uni.showToast({ title: '请重新登录', icon: 'none' });
          setTimeout(() => uni.reLaunch({ url: '/pages/login/login' }), 600);
          return reject(body);
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body.code === 0) {
          return resolve(body.data);
        }
        uni.showToast({ title: body.msg || '请求失败', icon: 'none' });
        reject(body);
      },
      fail: () => {
        uni.showToast({ title: '连接不上后端，请确认服务已启动', icon: 'none' });
        reject(new Error('network'));
      },
    });
  });
}

// 带照片的节点提交（multipart）
export function uploadNode(form, filePath) {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: BASE_URL + '/api/nodes',
      filePath,
      name: 'photo',
      formData: form,
      header: {
        Authorization: 'Bearer ' + uni.getStorageSync('token'),
      },
      success: (res) => {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (e) {
          body = {};
        }
        if (body.code === 0) return resolve(body.data);
        uni.showToast({ title: body.msg || '上传失败', icon: 'none' });
        reject(body);
      },
      fail: reject,
    });
  });
}

// 取二维码 PNG（二进制转 base64 供 image 显示）
export function fetchQrcode(productId) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + `/api/products/${productId}/qrcode`,
      header: { Authorization: 'Bearer ' + uni.getStorageSync('token') },
      responseType: 'arraybuffer',
      success: (res) => {
        if (res.statusCode !== 200) {
          return reject(new Error('二维码获取失败'));
        }
        const base64 = uni.arrayBufferToBase64(res.data);
        resolve('data:image/png;base64,' + base64);
      },
      fail: reject,
    });
  });
}

export { BASE_URL };