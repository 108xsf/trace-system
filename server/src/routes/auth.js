// 登录 / 当前用户
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { sign, auth } = require('../auth');

router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ code: 400, msg: '请输入账号和密码' });
  }
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE username = ? AND status = 1 LIMIT 1',
    [username]
  );
  const user = rows[0];
  if (!user) return res.status(401).json({ code: 401, msg: '账号不存在或已停用' });

  const pass = await bcrypt.compare(password, user.password_hash);
  if (!pass) return res.status(401).json({ code: 401, msg: '密码错误' });

  res.json({
    code: 0,
    data: {
      token: sign(user),
      user: { id: user.id, username: user.username, realName: user.real_name, role: user.role },
    },
  });
});

router.get('/me', auth, async (req, res) => {
  res.json({ code: 0, data: req.user });
});

module.exports = router;