// JWT 签发与鉴权中间件
const jwt = require('jsonwebtoken');

function sign(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role, realName: user.real_name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function auth(req, res, next) {
  const raw = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!raw) return res.status(401).json({ code: 401, msg: '未登录' });
  try {
    req.user = jwt.verify(raw, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ code: 401, msg: '登录已过期，请重新登录' });
  }
}

// 角色限制：role('auditor') 或 role('farmer','auditor')
function role(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 403, msg: '当前角色无权执行该操作' });
    }
    next();
  };
}

module.exports = { sign, auth, role };