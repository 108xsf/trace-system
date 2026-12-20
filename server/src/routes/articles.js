// 资讯文章：公开读取 + 管理端增删改
const router = require('express').Router();
const pool = require('../db');
const { auth, role } = require('../auth');

const ok = (res, data) => res.json({ code: 0, data });
const bad = (res, code, msg) => res.status(code).json({ code, msg });

// 公开列表
router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.id, a.title, a.summary, a.cover, a.created_at, u.real_name AS author
     FROM articles a LEFT JOIN users u ON u.id = a.author_id
     WHERE a.published = 1 ORDER BY a.id DESC LIMIT 50`
  );
  ok(res, rows);
});

// 公开详情
router.get('/:id', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, u.real_name AS author
     FROM articles a LEFT JOIN users u ON u.id = a.author_id WHERE a.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return bad(res, 404, '文章不存在');
  ok(res, rows[0]);
});

// 管理端：发布
router.post('/', auth, role('admin'), async (req, res) => {
  const { title, summary, content, cover, published } = req.body || {};
  if (!title || !content) return bad(res, 400, '标题与正文必填');
  const [r] = await pool.query(
    'INSERT INTO articles (title, summary, content, cover, author_id, published) VALUES (?, ?, ?, ?, ?, ?)',
    [title.trim(), summary || null, content, cover || null, req.user.id, published === 0 ? 0 : 1]
  );
  ok(res, { id: r.insertId });
});

// 管理端：修改
router.put('/:id', auth, role('admin'), async (req, res) => {
  const { title, summary, content, cover, published } = req.body || {};
  const [rows] = await pool.query('SELECT * FROM articles WHERE id = ?', [req.params.id]);
  if (!rows.length) return bad(res, 404, '文章不存在');
  const a = rows[0];
  await pool.query(
    'UPDATE articles SET title=?, summary=?, content=?, cover=?, published=? WHERE id=?',
    [
      title ?? a.title,
      summary ?? a.summary,
      content ?? a.content,
      cover ?? a.cover,
      published === undefined ? a.published : Number(published) ? 1 : 0,
      a.id,
    ]
  );
  ok(res, { id: a.id });
});

// 管理端：删除
router.delete('/:id', auth, role('admin'), async (req, res) => {
  await pool.query('DELETE FROM articles WHERE id = ?', [req.params.id]);
  ok(res, { id: Number(req.params.id) });
});

module.exports = router;