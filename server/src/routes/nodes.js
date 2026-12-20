// 溯源节点：新增（含照片）、查询、删除
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../db');
const { auth, role } = require('../auth');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 单张 5MB
  fileFilter: (req, file, cb) => {
    if (!/^image\//.test(file.mimetype)) return cb(new Error('只能上传图片'));
    cb(null, true);
  },
});

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

// 新增节点：字段 + 可选 1 张照片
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

// 按产品查节点
router.get('/', auth, async (req, res) => {
  const { productId } = req.query;
  if (!productId) return bad(res, 400, '缺少 productId');
  const [rows] = await pool.query(
    'SELECT * FROM trace_nodes WHERE product_id = ? ORDER BY happened_at ASC, id ASC',
    [productId]
  );
  ok(res, rows);
});

// 删除节点（仅草稿/驳回状态）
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
  // 顺带删除本地图片
  if (n.photo) {
    const file = path.join(UPLOAD_DIR, path.basename(n.photo));
    fs.promises.unlink(file).catch(() => {});
  }
  ok(res, { id: n.id });
});

module.exports = router;