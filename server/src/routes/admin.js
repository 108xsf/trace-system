// 后台管理：用户管理（创建质检账号）、统计、商品总览
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { auth, role } = require('../auth');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

router.use(auth, role('admin'));

// 用户列表
router.get('/users', async (req, res) => {
  const { role: r } = req.query;
  let sql = 'SELECT id, username, real_name, phone, role, status, created_at FROM users WHERE 1=1';
  const args = [];
  if (r) {
    sql += ' AND role = ?';
    args.push(r);
  }
  sql += ' ORDER BY id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

// 创建账号（质检端只能由管理端创建）
router.post('/users', async (req, res) => {
  const { username, password, realName, phone, role: r } = req.body || {};
  if (!['auditor', 'farmer', 'admin'].includes(r)) {
    return bad(res, 400, '角色只能是 auditor / farmer / admin');
  }
  const name = String(username || '').trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) return bad(res, 400, '账号为 3–20 位字母、数字或下划线');
  if (String(password || '').length < 6) return bad(res, 400, '密码至少 6 位');
  if (!realName) return bad(res, 400, '请填写姓名');

  const [exist] = await pool.query('SELECT id FROM users WHERE username = ?', [name]);
  if (exist.length) return bad(res, 409, '该账号已存在');

  const hash = await bcrypt.hash(password, 10);
  const [r2] = await pool.query(
    'INSERT INTO users (username, password_hash, real_name, phone, role) VALUES (?, ?, ?, ?, ?)',
    [name, hash, String(realName).trim(), phone || null, r]
  );
  ok(res, { id: r2.insertId });
});

// 启用 / 停用
router.put('/users/:id/status', async (req, res) => {
  const status = Number(req.body?.status) === 0 ? 0 : 1;
  const [rows] = await pool.query('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
  if (!rows.length) return bad(res, 404, '用户不存在');
  if (rows[0].role === 'admin') return bad(res, 400, '不能停用管理员账号');
  await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
  ok(res, { id: Number(req.params.id), status });
});

// 统计
router.get('/stats', async (req, res) => {
  const [[p]] = await pool.query(
    `SELECT
       COUNT(*) AS total,
       SUM(status='on_sale') AS onSale,
       SUM(status='pending') AS pending,
       SUM(status='rejected') AS rejected
     FROM products`
  );
  const [[u]] = await pool.query(
    `SELECT
       SUM(role='farmer') AS farmers,
       SUM(role='auditor') AS auditors,
       SUM(role='buyer') AS buyers
     FROM users`
  );
  const [[o]] = await pool.query(
    `SELECT COUNT(*) AS orders, IFNULL(SUM(amount),0) AS gmv,
            SUM(status='unpaid') AS unpaid
     FROM orders`
  );
  const [[a]] = await pool.query('SELECT COUNT(*) AS articles FROM articles');
  ok(res, { products: p, users: u, orders: o, articles: a.articles });
});

// 商品总览
router.get('/products', async (req, res) => {
  const { status } = req.query;
  let sql = `SELECT p.*, u.real_name AS farmer_name
             FROM products p JOIN users u ON u.id = p.farmer_id WHERE 1=1`;
  const args = [];
  if (status) {
    sql += ' AND p.status = ?';
    args.push(status);
  }
  sql += ' ORDER BY p.id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

module.exports = router;