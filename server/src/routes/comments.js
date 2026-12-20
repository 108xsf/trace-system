// 商品评论
const router = require('express').Router();
const pool = require('../db');
const { auth, role } = require('../auth');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

// 公开：按商品查评论 + 平均分
router.get('/', async (req, res) => {
  const productId = Number(req.query.productId);
  if (!productId) return bad(res, 400, '缺少 productId');

  const [rows] = await pool.query(
    `SELECT c.id, c.rating, c.content, c.created_at, u.real_name AS buyer_name
     FROM comments c JOIN users u ON u.id = c.buyer_id
     WHERE c.product_id = ? ORDER BY c.id DESC LIMIT 50`,
    [productId]
  );
  const [[agg]] = await pool.query(
    'SELECT IFNULL(AVG(rating),0) AS avg, COUNT(*) AS total FROM comments WHERE product_id = ?',
    [productId]
  );
  ok(res, {
    list: rows,
    avg: Number(agg.avg).toFixed(1),
    total: Number(agg.total),
  });
});

// 买家评价：必须有一笔已完成订单，且一单一评
router.post('/', auth, role('buyer'), async (req, res) => {
  const { orderId, rating, content } = req.body || {};
  const text = String(content || '').trim();
  if (!orderId) return bad(res, 400, '缺少订单');
  if (!text) return bad(res, 400, '请填写评价内容');

  const [rows] = await pool.query(
    'SELECT * FROM orders WHERE id = ? AND buyer_id = ?',
    [orderId, req.user.id]
  );
  const o = rows[0];
  if (!o) return bad(res, 404, '订单不存在');
  if (o.status !== 'done') return bad(res, 400, '订单完成后才能评价');

  const [dup] = await pool.query('SELECT id FROM comments WHERE order_id = ?', [orderId]);
  if (dup.length) return bad(res, 409, '该订单已评价');

  const r = Math.min(5, Math.max(1, Number(rating) || 5));
  const [ins] = await pool.query(
    'INSERT INTO comments (product_id, buyer_id, order_id, rating, content) VALUES (?, ?, ?, ?, ?)',
    [o.product_id, req.user.id, orderId, r, text]
  );
  ok(res, { id: ins.insertId });
});

module.exports = router;