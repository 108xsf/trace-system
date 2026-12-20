// V2 增量迁移：在已有 V1 数据库上补齐新结构（可重复执行）
// 用法：npm run migrate:v2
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

  const log = (s) => console.log('· ' + s);

  try {
    // 1. 角色增加 buyer
    const [cols] = await conn.query(
      `SELECT COLUMN_TYPE FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA=? AND TABLE_NAME='users' AND COLUMN_NAME='role'`,
      [process.env.DB_NAME]
    );
    if (cols.length && !cols[0].COLUMN_TYPE.includes('buyer')) {
      await conn.query(
        `ALTER TABLE users MODIFY COLUMN role
         ENUM('farmer','auditor','buyer','admin') NOT NULL`
      );
      log('users.role 已加入 buyer');
    } else {
      log('users.role 已包含 buyer，跳过');
    }

    // 2. products 增加 cover / stock
    const [pcols] = await conn.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA=? AND TABLE_NAME='products'`,
      [process.env.DB_NAME]
    );
    const names = pcols.map((c) => c.COLUMN_NAME);
    if (!names.includes('cover')) {
      await conn.query('ALTER TABLE products ADD COLUMN cover VARCHAR(255) DEFAULT NULL AFTER price');
      log('products.cover 已添加');
    } else {
      log('products.cover 已存在，跳过');
    }
    if (!names.includes('stock')) {
      await conn.query('ALTER TABLE products ADD COLUMN stock INT NOT NULL DEFAULT 100 AFTER cover');
      log('products.stock 已添加');
    } else {
      log('products.stock 已存在，跳过');
    }

    // 3. 新表
    await conn.query(`
      CREATE TABLE IF NOT EXISTS cart (
        id INT AUTO_INCREMENT PRIMARY KEY,
        buyer_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uk_buyer_product (buyer_id, product_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='购物车';

      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_no VARCHAR(32) NOT NULL,
        buyer_id INT NOT NULL,
        product_id INT NOT NULL,
        product_name VARCHAR(100) NOT NULL,
        product_cover VARCHAR(255) DEFAULT NULL,
        quantity INT NOT NULL DEFAULT 1,
        amount DECIMAL(10,2) NOT NULL,
        contact VARCHAR(50) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        address VARCHAR(255) NOT NULL,
        remark VARCHAR(255) DEFAULT NULL,
        status ENUM('unpaid','paid','shipped','done','cancelled') NOT NULL DEFAULT 'unpaid',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uk_order_no (order_no),
        KEY idx_buyer (buyer_id),
        KEY idx_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='订单';

      CREATE TABLE IF NOT EXISTS logistics (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        company VARCHAR(50) NOT NULL,
        express_no VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT '已揽收',
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uk_order (order_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物流';

      CREATE TABLE IF NOT EXISTS articles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(150) NOT NULL,
        summary VARCHAR(255) DEFAULT NULL,
        content TEXT NOT NULL,
        cover VARCHAR(255) DEFAULT NULL,
        author_id INT DEFAULT NULL,
        published TINYINT NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_pub_time (published, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='资讯文章';
    `);
    log('cart / orders / logistics / articles 表已就绪');

    console.log('\n✅ V2 迁移完成');
  } catch (e) {
    console.error('❌ 迁移失败：', e.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();