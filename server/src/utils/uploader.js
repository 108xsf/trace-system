// 共享的图片上传配置（节点照片、商品实物图、资讯封面共用）
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    let ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
    if (!/^\.(jpg|jpeg|png|webp|gif)$/.test(ext)) ext = '.jpg';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\//.test(file.mimetype)) return cb(new Error('只能上传图片'));
    cb(null, true);
  },
});

// 删除本地图片（忽略不存在）
function removeFile(relPath) {
  if (!relPath) return;
  const file = path.join(UPLOAD_DIR, path.basename(relPath));
  fs.promises.unlink(file).catch(() => {});
}

module.exports = { upload, UPLOAD_DIR, removeFile };