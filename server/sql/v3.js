// V3 增量迁移：商品评论表（可重复执行）
require('dotenv').config();
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS comments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        buyer_id INT NOT NULL,
        order_id INT DEFAULT NULL,
        rating TINYINT NOT NULL DEFAULT 5,
        content VARCHAR(500) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uk_order (order_id),
        KEY idx_product (product_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商品评论';
    `);
    console.log('· comments 表已就绪');
    console.log('\n✅ V3 迁移完成');
  } catch (e) {
    console.error('❌ 迁移失败：', e.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();