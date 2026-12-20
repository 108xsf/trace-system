// 溯源节点：新增（含照片）、查询、删除
const router = require('express').Router();
const pool = require('../db');
const { auth, role } = require('../auth');
const { upload, removeFile } = require('../utils/uploader');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

// 新增节点
router.post('/', auth, role('farmer'), upload.single('photo'), async (req, res) => {
  const { productId, stage, happenedAt, location, operator, remark } = req.body || {};
  if (!productId || !stage || !happenedAt || !location) {
    return bad(res, 400, '产品、阶段、时间、地点必填');
  }
  const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [productId]);
  const p = rows[0];
  if (!p) return bad(res, 404, '产品不存在');
  if (p.farmer_id !== req.user.id) return bad(res, 403, '只能为自己的产品添加节点');
  if (!['draft', 'rejected'].includes(p.status)) {
    return bad(res, 400, '产品已送审，不能再添加节点');
  }

  const photo = req.file ? `/uploads/${req.file.filename}` : null;
  const [r] = await pool.query(
    `INSERT INTO trace_nodes (product_id, stage, happened_at, location, operator, remark, photo)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [productId, stage, happenedAt, location, operator || req.user.realName || '', remark || null, photo]
  );
  ok(res, { id: r.insertId, photo });
});

// 查询节点
router.get('/', auth, async (req, res) => {
  const { productId } = req.query;
  if (!productId) return bad(res, 400, '缺少 productId');
  const [rows] = await pool.query(
    'SELECT * FROM trace_nodes WHERE product_id = ? ORDER BY happened_at ASC, id ASC',
    [productId]
  );
  ok(res, rows);
});

// 删除节点
router.delete('/:id', auth, role('farmer'), async (req, res) => {
  const [rows] = await pool.query(
    `SELECT n.*, p.farmer_id, p.status FROM trace_nodes n
     JOIN products p ON p.id = n.product_id WHERE n.id = ?`,
    [req.params.id]
  );
  const n = rows[0];
  if (!n) return bad(res, 404, '节点不存在');
  if (n.farmer_id !== req.user.id) return bad(res, 403, '只能删除自己产品的节点');
  if (!['draft', 'rejected'].includes(n.status)) {
    return bad(res, 400, '产品已送审，不能删除节点');
  }
  await pool.query('DELETE FROM trace_nodes WHERE id = ?', [n.id]);
  if (n.photo) removeFile(n.photo);
  ok(res, { id: n.id });
});

module.exports = router;