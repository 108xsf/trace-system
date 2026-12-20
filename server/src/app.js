// 农产品溯源系统 - 本地版后端入口
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors());
app.use(express.json());

// 本地图片：节点照片、商品实物图、资讯封面
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/nodes', require('./routes/nodes'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/trace', require('./routes/trace'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/articles', require('./routes/articles'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/admin', require('./routes/admin'));

app.get('/api/health', async (req, res) => {
  res.json({ code: 0, data: { ok: true, version: 'V2', node: process.version } });
});

app.use((req, res) => res.status(404).json({ code: 404, msg: '接口不存在' }));

app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  res.status(err.status || 500).json({ code: err.status || 500, msg: err.message || '服务器错误' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 后端 V2 已启动：http://127.0.0.1:${PORT}`);
  console.log(`   局域网访问：http://<本机IP>:${PORT}`);
});