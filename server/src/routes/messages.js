// 站内消息：驳回通知、审核结果
const router = require('express').Router();
const pool = require('../db');
const { auth } = require('../auth');

router.get('/', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.*, u.real_name AS from_name
     FROM messages m JOIN users u ON u.id = m.from_id
     WHERE m.to_id = ? ORDER BY m.id DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({ code: 0, data: rows });
});

router.get('/unread-count', auth, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS c FROM messages WHERE to_id = ? AND is_read = 0',
    [req.user.id]
  );
  res.json({ code: 0, data: { count: Number(rows[0].c) } });
});

router.put('/:id/read', auth, async (req, res) => {
  await pool.query('UPDATE messages SET is_read = 1 WHERE id = ? AND to_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  res.json({ code: 0, data: { id: Number(req.params.id) } });
});

module.exports = router;