// 购物车（普通用户）
const router = require('express').Router();
const pool = require('../db');
const { auth, role } = require('../auth');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

router.use(auth, role('buyer'));

router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.quantity, p.id AS product_id, p.name, p.price, p.cover,
            p.spec, p.origin, p.stock, p.status
     FROM cart c JOIN products p ON p.id = c.product_id
     WHERE c.buyer_id = ? ORDER BY c.id DESC`,
    [req.user.id]
  );
  ok(res, rows);
});

router.post('/', async (req, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Math.max(1, Number(req.body?.quantity) || 1);
  if (!productId) return bad(res, 400, '缺少商品');

  const [p] = await pool.query('SELECT * FROM products WHERE id = ?', [productId]);
  if (!p.length) return bad(res, 404, '商品不存在');
  if (p[0].status !== 'on_sale') return bad(res, 400, '该商品未上架');

  await pool.query(
    `INSERT INTO cart (buyer_id, product_id, quantity) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
    [req.user.id, productId, quantity]
  );
  ok(res, { productId, quantity });
});

router.put('/:id', async (req, res) => {
  const quantity = Math.max(1, Number(req.body?.quantity) || 1);
  const [r] = await pool.query(
    'UPDATE cart SET quantity = ? WHERE id = ? AND buyer_id = ?',
    [quantity, req.params.id, req.user.id]
  );
  if (!r.affectedRows) return bad(res, 404, '购物车项不存在');
  ok(res, { id: Number(req.params.id), quantity });
});

router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM cart WHERE id = ? AND buyer_id = ?', [req.params.id, req.user.id]);
  ok(res, { id: Number(req.params.id) });
});

module.exports = router;