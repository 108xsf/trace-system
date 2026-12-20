// 登录 / 注册 / 当前用户
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { sign, auth } = require('../auth');

function publicUser(u) {
  return { id: u.id, username: u.username, realName: u.real_name, role: u.role };
}

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ code: 400, msg: '请输入账号和密码' });
  }
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE username = ? AND status = 1 LIMIT 1',
    [username.trim()]
  );
  const user = rows[0];
  if (!user) return res.status(401).json({ code: 401, msg: '账号不存在或已停用' });

  const pass = await bcrypt.compare(password, user.password_hash);
  if (!pass) return res.status(401).json({ code: 401, msg: '密码错误' });

  res.json({ code: 0, data: { token: sign(user), user: publicUser(user) } });
});

// 开放注册：仅农户、普通用户
router.post('/register', async (req, res) => {
  const { username, password, realName, phone, role } = req.body || {};
  if (!['farmer', 'buyer'].includes(role)) {
    return res.status(400).json({ code: 400, msg: '只能注册农户或普通用户' });
  }
  const name = String(username || '').trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(name)) {
    return res.status(400).json({ code: 400, msg: '账号为 3–20 位字母、数字或下划线' });
  }
  if (String(password || '').length < 6) {
    return res.status(400).json({ code: 400, msg: '密码至少 6 位' });
  }
  if (!realName || !String(realName).trim()) {
    return res.status(400).json({ code: 400, msg: '请填写姓名' });
  }

  const [exist] = await pool.query('SELECT id FROM users WHERE username = ? LIMIT 1', [name]);
  if (exist.length) {
    return res.status(409).json({ code: 409, msg: '该账号已被注册' });
  }

  const hash = await bcrypt.hash(password, 10);
  const [r] = await pool.query(
    'INSERT INTO users (username, password_hash, real_name, phone, role) VALUES (?, ?, ?, ?, ?)',
    [name, hash, String(realName).trim(), phone || null, role]
  );
  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [r.insertId]);
  res.json({ code: 0, data: { token: sign(rows[0]), user: publicUser(rows[0]) } });
});

router.get('/me', auth, async (req, res) => {
  res.json({ code: 0, data: req.user });
});

module.exports = router;