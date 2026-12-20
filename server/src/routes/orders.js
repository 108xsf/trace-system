// 订单与物流
const router = require('express').Router();
const pool = require('../db');
const { auth, role } = require('../auth');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

function orderNo() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return (
    'T' +
    d.getFullYear() +
    p(d.getMonth() + 1) +
    p(d.getDate()) +
    p(d.getHours()) +
    p(d.getMinutes()) +
    p(d.getSeconds()) +
    Math.floor(Math.random() * 900 + 100)
  );
}

// 下单（支持单品直购或多件结算）
router.post('/', auth, role('buyer'), async (req, res) => {
  const { items, contact, phone, address, remark } = req.body || {};
  if (!Array.isArray(items) || !items.length) return bad(res, 400, '请选择商品');
  if (!contact || !phone || !address) return bad(res, 400, '收货人、电话、地址必填');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const ids = [];

    for (const it of items) {
      const productId = Number(it.productId);
      const qty = Math.max(1, Number(it.quantity) || 1);

      const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]);
      const p = rows[0];
      if (!p) throw Object.assign(new Error('商品不存在'), { status: 404 });
      if (p.status !== 'on_sale') throw Object.assign(new Error(`「${p.name}」未上架`), { status: 400 });
      if (p.stock < qty) throw Object.assign(new Error(`「${p.name}」库存不足`), { status: 400 });

      const amount = Number(p.price) * qty;
      const [r] = await conn.query(
        `INSERT INTO orders
          (order_no, buyer_id, product_id, product_name, product_cover, quantity,
           amount, contact, phone, address, remark)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderNo(), req.user.id, p.id, p.name, p.cover, qty, amount, contact, phone, address, remark || null]
      );
      ids.push(r.insertId);
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [qty, p.id]);
      await conn.query('DELETE FROM cart WHERE buyer_id = ? AND product_id = ?', [req.user.id, p.id]);
    }

    await conn.commit();
    ok(res, { orderIds: ids });
  } catch (e) {
    await conn.rollback();
    if (e.status) return bad(res, e.status, e.message);
    throw e;
  } finally {
    conn.release();
  }
});

// 我的订单
router.get('/', auth, async (req, res) => {
  const { status } = req.query;
  let sql = `SELECT o.*, p.trace_code, l.company, l.express_no, l.status AS logistics_status,
                    EXISTS(SELECT 1 FROM comments c WHERE c.order_id = o.id) AS commented
             FROM orders o
             JOIN products p ON p.id = o.product_id
             LEFT JOIN logistics l ON l.order_id = o.id
             WHERE o.buyer_id = ?`;
  const args = [req.user.id];
  if (status) {
    sql += ' AND o.status = ?';
    args.push(status);
  }
  sql += ' ORDER BY o.id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

// 订单详情
router.get('/:id', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.*, l.company, l.express_no, l.status AS logistics_status, l.updated_at AS shipped_at
     FROM orders o LEFT JOIN logistics l ON l.order_id = o.id
     WHERE o.id = ?`,
    [req.params.id]
  );
  const o = rows[0];
  if (!o) return bad(res, 404, '订单不存在');
  if (req.user.role === 'buyer' && o.buyer_id !== req.user.id) return bad(res, 403, '无权查看');
  ok(res, o);
});

// 模拟支付
router.post('/:id/pay', auth, role('buyer'), async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ? AND buyer_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  const o = rows[0];
  if (!o) return bad(res, 404, '订单不存在');
  if (o.status !== 'unpaid') return bad(res, 400, `当前状态（${o.status}）不能支付`);
  await pool.query("UPDATE orders SET status='paid' WHERE id=?", [o.id]);
  ok(res, { id: o.id, status: 'paid' });
});

// 确认收货
router.post('/:id/confirm', auth, role('buyer'), async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM orders WHERE id = ? AND buyer_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  const o = rows[0];
  if (!o) return bad(res, 404, '订单不存在');
  if (o.status !== 'shipped') return bad(res, 400, '只有已发货订单可以确认收货');
  await pool.query("UPDATE orders SET status='done' WHERE id=?", [o.id]);
  ok(res, { id: o.id, status: 'done' });
});

// 取消订单
router.post('/:id/cancel', auth, role('buyer'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM orders WHERE id = ? AND buyer_id = ? FOR UPDATE', [
      req.params.id,
      req.user.id,
    ]);
    const o = rows[0];
    if (!o) {
      await conn.rollback();
      return bad(res, 404, '订单不存在');
    }
    if (!['unpaid', 'paid'].includes(o.status)) {
      await conn.rollback();
      return bad(res, 400, '已发货的订单不能取消');
    }
    await conn.query("UPDATE orders SET status='cancelled' WHERE id=?", [o.id]);
    await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [o.quantity, o.product_id]);
    await conn.commit();
    ok(res, { id: o.id, status: 'cancelled' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

// 农户：自己商品产生的订单（用于发货）
router.get('/farmer/mine', auth, role('farmer'), async (req, res) => {
  const { status } = req.query;
  let sql = `SELECT o.*, p.trace_code, u.real_name AS buyer_name, l.company, l.express_no
             FROM orders o
             JOIN products p ON p.id = o.product_id
             JOIN users u ON u.id = o.buyer_id
             LEFT JOIN logistics l ON l.order_id = o.id
             WHERE p.farmer_id = ?`;
  const args = [req.user.id];
  if (status) {
    sql += ' AND o.status = ?';
    args.push(status);
  }
  sql += ' ORDER BY o.id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

// 管理端：全部订单
router.get('/admin/all', auth, role('admin', 'auditor'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.*, p.trace_code, u.real_name AS buyer_name, l.company, l.express_no
     FROM orders o
     JOIN products p ON p.id = o.product_id
     JOIN users u ON u.id = o.buyer_id
     LEFT JOIN logistics l ON l.order_id = o.id
     ORDER BY o.id DESC`
  );
  ok(res, rows);
});

// 发货：农户给自己的商品发货，管理员也可代发
router.post('/:id/ship', auth, role('admin', 'farmer'), async (req, res) => {
  const { company, expressNo } = req.body || {};
  if (!company || !expressNo) return bad(res, 400, '请填写承运商与运单号');

  const [rows] = await pool.query(
    `SELECT o.*, p.farmer_id FROM orders o
     JOIN products p ON p.id = o.product_id WHERE o.id = ?`,
    [req.params.id]
  );
  const o = rows[0];
  if (!o) return bad(res, 404, '订单不存在');
  if (req.user.role === 'farmer' && o.farmer_id !== req.user.id) {
    return bad(res, 403, '只能给自家商品的订单发货');
  }
  if (o.status !== 'paid') return bad(res, 400, '只有已支付订单可以发货');

  await pool.query("UPDATE orders SET status='shipped' WHERE id=?", [o.id]);
  await pool.query(
    `INSERT INTO logistics (order_id, company, express_no, status)
     VALUES (?, ?, ?, '已揽收')
     ON DUPLICATE KEY UPDATE company=VALUES(company), express_no=VALUES(express_no), status='已揽收'`,
    [o.id, company, expressNo]
  );
  await pool.query(
    `INSERT INTO messages (from_id, to_id, type, product_id, content)
     VALUES (?, ?, 'system', ?, ?)`,
    [req.user.id, o.buyer_id, o.product_id, `您的订单 ${o.order_no} 已发货：${company} ${expressNo}`]
  );
  ok(res, { id: o.id, status: 'shipped', company, expressNo });
});

module.exports = router;