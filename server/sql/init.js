// 一键初始化数据库：建库 + 建表
// 用法：npm run init-db
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    multipleStatements: true,
    charset: 'utf8mb4',
  });
  try {
    await conn.query(sql);
    const [rows] = await conn.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME`,
      [process.env.DB_NAME]
    );
    console.log('✅ 数据库初始化完成，表：');
    rows.forEach((r) => console.log('   -', r.TABLE_NAME));
  } catch (e) {
    console.error('❌ 初始化失败：', e.message);
    process.exitCode = 1;
  } finally {
    await conn.end();
  }
})();