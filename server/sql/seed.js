// 初始化演示数据：3 个账号 + 3 个品类（可重复执行）
// 用法：npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const USERS = [
  { username: 'farmer1', password: '123456', realName: '张三', role: 'farmer' },
  { username: 'auditor1', password: '123456', realName: '李质检', role: 'auditor' },
  { username: 'admin', password: '123456', realName: '管理员', role: 'admin' },
];

(async () => {
  try {
    for (const u of USERS) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query(
        `INSERT INTO users (username, password_hash, real_name, role)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE real_name = VALUES(real_name), role = VALUES(role)`,
        [u.username, hash, u.realName, u.role]
      );
      console.log(`账号就绪：${u.username} / ${u.password}（${u.role}）`);
    }

    const [rows] = await pool.query("SELECT id FROM users WHERE username='farmer1'");
    const farmerId = rows[0].id;

    const [cnt] = await pool.query('SELECT COUNT(*) AS c FROM products');
    if (Number(cnt[0].c) === 0) {
      const demo = [
        { name: '有机小白菜', category: '蔬菜', origin: '漳州·南安基地', spec: '500g/袋', price: 6.5 },
        { name: '红心蜜柚', category: '水果', origin: '漳州·平和基地', spec: '2个装', price: 29.9 },
        { name: '高山乌龙茶', category: '茶叶', origin: '泉州·安溪基地', spec: '250g/罐', price: 128 },
      ];
      for (const d of demo) {
        const [r] = await pool.query(
          `INSERT INTO products (farmer_id, name, category, origin, spec, price)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [farmerId, d.name, d.category, d.origin, d.spec, d.price]
        );
        await pool.query(
          `INSERT INTO trace_nodes (product_id, stage, happened_at, location, operator, remark)
           VALUES
             (?, 'planting',    '2026-09-10 08:30:00', ?, '张三', '整地育苗'),
             (?, 'fertilizing', '2026-10-05 09:00:00', ?, '张三', '施用有机肥'),
             (?, 'picking',     '2026-11-20 07:00:00', ?, '张三', '人工采摘')`,
          [r.insertId, d.origin, r.insertId, d.origin, r.insertId, d.origin]
        );
        console.log(`演示产品：${d.name}（id=${r.insertId}）`);
      }
    } else {
      console.log('已存在产品数据，跳过演示数据');
    }

    console.log('\n✅ 演示数据初始化完成');
  } catch (e) {
    console.error('❌ 失败：', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();