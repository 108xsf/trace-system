// 农产品：建档、实物图、送审、审核发码、驳回、下架、二维码
const router = require('express').Router();
const QRCode = require('qrcode');
const pool = require('../db');
const { auth, role } = require('../auth');
const { makeTraceCode } = require('../utils/tracecode');
const { upload, removeFile } = require('../utils/uploader');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

async function nextTraceCode(conn) {
  const now = new Date();
  const day = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const [rows] = await conn.query("SELECT COUNT(*) AS c FROM products WHERE trace_code LIKE ?", [
    `SC${day}%`,
  ]);
  let seq = Number(rows[0].c) + 1;
  for (let i = 0; i < 20; i++) {
    const code = makeTraceCode(now, seq + i);
    const [dup] = await conn.query('SELECT id FROM products WHERE trace_code = ? LIMIT 1', [code]);
    if (!dup.length) return code;
  }
  throw new Error('编码生成失败，请重试');
}

// 商城商品列表（公开，只返回已上架）
router.get('/public', async (req, res) => {
  const { category, keyword } = req.query;
  let sql = `SELECT id, name, category, origin, spec, price, cover, stock, trace_code,
                    (SELECT COUNT(*) FROM trace_nodes n WHERE n.product_id = products.id) AS node_count
             FROM products WHERE status = 'on_sale'`;
  const args = [];
  if (category) {
    sql += ' AND category = ?';
    args.push(category);
  }
  if (keyword) {
    sql += ' AND name LIKE ?';
    args.push(`%${keyword}%`);
  }
  sql += ' ORDER BY id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

// 农户：我的产品
router.get('/', auth, async (req, res) => {
  const { status } = req.query;
  let sql = `SELECT p.*, u.real_name AS farmer_name
             FROM products p JOIN users u ON u.id = p.farmer_id WHERE 1=1`;
  const args = [];
  if (req.user.role === 'farmer') {
    sql += ' AND p.farmer_id = ?';
    args.push(req.user.id);
  }
  if (status) {
    sql += ' AND p.status = ?';
    args.push(status);
  }
  sql += ' ORDER BY p.id DESC';
  const [rows] = await pool.query(sql, args);
  ok(res, rows);
});

// 建档
router.post('/', auth, role('farmer'), async (req, res) => {
  const { name, category, origin, spec, price, stock } = req.body || {};
  if (!name || !category || !origin) return bad(res, 400, '品名、品类、产地必填');
  const [r] = await pool.query(
    `INSERT INTO products (farmer_id, name, category, origin, spec, price, stock)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      name.trim(),
      category.trim(),
      origin.trim(),
      spec || null,
      Number(price) || 0,
      Number(stock) > 0 ? Number(stock) : 100,
    ]
  );
  ok(res, { id: r.insertId });
});

// 详情：农户看自己的，买家/质检/管理员可看
router.get('/:id', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT p.*, u.real_name AS farmer_name
     FROM products p JOIN users u ON u.id = p.farmer_id WHERE p.id = ?`,
    [req.params.id]
  );
  const p = rows[0];
  if (!p) return bad(res, 404, '产品不存在');
  if (req.user.role === 'farmer' && p.farmer_id !== req.user.id) {
    return bad(res, 403, '只能查看自己的产品');
  }
  if (req.user.role === 'buyer' && p.status !== 'on_sale') {
    return bad(res, 403, '该商品未上架');
  }
  const [nodes] = await pool.query(
    'SELECT * FROM trace_nodes WHERE product_id = ? ORDER BY happened_at ASC, id ASC',
    [p.id]
  );
  const [audits] = await pool.query(
    `SELECT a.*, u.real_name AS auditor_name FROM audit_records a
     JOIN users u ON u.id = a.auditor_id WHERE a.product_id = ? ORDER BY a.id DESC`,
    [p.id]
  );
  ok(res, { product: p, nodes, audits });
});

// 修改
router.put('/:id', auth, role('farmer'), async (req, res) => {
  const { name, category, origin, spec, price, stock } = req.body || {};
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  const p = rows[0];
  if (!p) return bad(res, 404, '产品不存在');
  if (p.farmer_id !== req.user.id) return bad(res, 403, '只能修改自己的产品');
  if (!['draft', 'rejected'].includes(p.status)) return bad(res, 400, '当前状态不允许修改');

  await pool.query(
    `UPDATE products SET name=?, category=?, origin=?, spec=?, price=?, stock=? WHERE id=?`,
    [
      name ?? p.name,
      category ?? p.category,
      origin ?? p.origin,
      spec ?? p.spec,
      price ?? p.price,
      stock !== undefined && Number(stock) >= 0 ? Number(stock) : p.stock,
      p.id,
    ]
  );
  ok(res, { id: p.id });
});

// 上传实物图（封面）
router.post('/:id/cover', auth, role('farmer'), upload.single('photo'), async (req, res) => {
  if (!req.file) return bad(res, 400, '请选择图片');
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  const p = rows[0];
  if (!p) {
    removeFile(`/uploads/${req.file.filename}`);
    return bad(res, 404, '产品不存在');
  }
  if (p.farmer_id !== req.user.id) {
    removeFile(`/uploads/${req.file.filename}`);
    return bad(res, 403, '只能修改自己的产品');
  }
  const cover = `/uploads/${req.file.filename}`;
  await pool.query('UPDATE products SET cover = ? WHERE id = ?', [cover, p.id]);
  if (p.cover) removeFile(p.cover);
  ok(res, { id: p.id, cover });
});

// 送审
router.post('/:id/submit', auth, role('farmer'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [req.params.id]);
    const p = rows[0];
    if (!p) {
      await conn.rollback();
      return bad(res, 404, '产品不存在');
    }
    if (p.farmer_id !== req.user.id) {
      await conn.rollback();
      return bad(res, 403, '只能提交自己的产品');
    }
    if (!['draft', 'rejected'].includes(p.status)) {
      await conn.rollback();
      return bad(res, 400, `当前状态（${p.status}）不能送审`);
    }
    const [cnt] = await conn.query('SELECT COUNT(*) AS c FROM trace_nodes WHERE product_id = ?', [p.id]);
    if (Number(cnt[0].c) < 1) {
      await conn.rollback();
      return bad(res, 400, '请先至少添加 1 个溯源节点');
    }
    await conn.query("UPDATE products SET status='pending' WHERE id=?", [p.id]);
    await conn.commit();
    ok(res, { id: p.id, status: 'pending' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

// 审核通过
router.post('/:id/approve', auth, role('auditor', 'admin'), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [req.params.id]);
    const p = rows[0];
    if (!p) {
      await conn.rollback();
      return bad(res, 404, '产品不存在');
    }
    if (p.status !== 'pending') {
      await conn.rollback();
      return bad(res, 400, '只有待审状态的产品才能通过');
    }
    const code = await nextTraceCode(conn);
    await conn.query("UPDATE products SET status='on_sale', trace_code=? WHERE id=?", [code, p.id]);
    await conn.query(
      "INSERT INTO audit_records (product_id, auditor_id, result, reason) VALUES (?, ?, 'approved', NULL)",
      [p.id, req.user.id]
    );
    await conn.query(
      `INSERT INTO messages (from_id, to_id, type, product_id, content)
       VALUES (?, ?, 'system', ?, ?)`,
      [req.user.id, p.farmer_id, p.id, `您的产品《${p.name}》已通过审验，溯源编码：${code}`]
    );
    await conn.commit();
    ok(res, { id: p.id, status: 'on_sale', traceCode: code });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

// 驳回
router.post('/:id/reject', auth, role('auditor', 'admin'), async (req, res) => {
  const reason = (req.body?.reason || '').trim();
  if (!reason) return bad(res, 400, '驳回必须填写原因');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [req.params.id]);
    const p = rows[0];
    if (!p) {
      await conn.rollback();
      return bad(res, 404, '产品不存在');
    }
    if (p.status !== 'pending') {
      await conn.rollback();
      return bad(res, 400, '只有待审状态的产品才能驳回');
    }
    await conn.query("UPDATE products SET status='rejected' WHERE id=?", [p.id]);
    await conn.query(
      "INSERT INTO audit_records (product_id, auditor_id, result, reason) VALUES (?, ?, 'rejected', ?)",
      [p.id, req.user.id, reason]
    );
    await conn.query(
      `INSERT INTO messages (from_id, to_id, type, product_id, content)
       VALUES (?, ?, 'reject', ?, ?)`,
      [req.user.id, p.farmer_id, p.id, `产品《${p.name}》被驳回：${reason}`]
    );
    await conn.commit();
    ok(res, { id: p.id, status: 'rejected' });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
});

// 下架
router.post('/:id/off-shelf', auth, role('auditor', 'admin'), async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  const p = rows[0];
  if (!p) return bad(res, 404, '产品不存在');
  if (p.status !== 'on_sale') return bad(res, 400, '只有已上架产品才能下架');
  await pool.query("UPDATE products SET status='off_shelf' WHERE id=?", [p.id]);
  ok(res, { id: p.id, status: 'off_shelf' });
});

// 二维码（内容 = 固定 ID）
router.get('/:id/qrcode', auth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
  const p = rows[0];
  if (!p) return bad(res, 404, '产品不存在');
  if (!p.trace_code) return bad(res, 400, '产品尚未通过审核，暂无溯源编码');

  const png = await QRCode.toBuffer(p.trace_code, {
    errorCorrectionLevel: 'M',
    width: 600,
    margin: 2,
    color: { dark: '#18263A', light: '#FFFFFF' },
  });
  res.type('png').set('Cache-Control', 'no-store').send(png);
});

module.exports = router;