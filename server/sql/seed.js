// 初始化演示数据（可重复执行）：4 个角色账号 + 3 个商品 + 9 个节点 + 3 篇资讯
require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const USERS = [
  { username: 'farmer1', password: '123456', realName: '张三', role: 'farmer', phone: '13800000001' },
  { username: 'auditor1', password: '123456', realName: '李质检', role: 'auditor', phone: '13800000002' },
  { username: 'buyer1', password: '123456', realName: '王小明', role: 'buyer', phone: '13800000003' },
  { username: 'admin', password: '123456', realName: '管理员', role: 'admin', phone: '13800000004' },
];

const ARTICLES = [
  {
    title: '什么是“一品一码”？农产品溯源编码规则说明',
    summary: '从 SC 前缀到校验位，一篇文章看懂溯源编码怎么生成。',
    content:
      '本系统采用“SC + 生产日期(8位) + 批次流水(4位) + 校验位(1位)”的编码规则，例如 SC2026122000016。\n\n校验位采用 ISO 7064 MOD 11-2 算法，只要输错任意一位，校验就会失败，系统会直接提示“编码格式有误”，而不是去数据库里空查一次。\n\n编码不是建档时就生成的，而是在质检审核通过的那一刻才分配，因此未通过审验的产品不会产生任何对外可查的编码。',
  },
  {
    title: '为什么溯源照片要拍“时间、地点、操作”三要素',
    summary: '照片不是装饰，而是过程证据。',
    content:
      '一张只有作物的照片证明不了任何事，因为它不包含时间、地点和操作信息。\n\n本系统要求每个溯源节点同时记录：作业时间、作业地点、操作内容和现场照片。四项要素互相印证，才能构成可核查的过程证据链。\n\n这也是本系统区别于“贴个二维码就算溯源”的关键设计。',
  },
  {
    title: '助农小知识：中小农户如何用好溯源档案',
    summary: '把分散的种植经验变成可展示的凭证。',
    content:
      '很多农户的种植经验非常扎实，但只存在于口头和记忆里，消费者看不到，也就无法转化为价格。\n\n建议从三点做起：\n1. 关键节点拍照留档（播种、施肥、采摘）；\n2. 如实记录用药和施肥情况，不夸大也不隐瞒；\n3. 把溯源码印在包装上，让消费者自己查。\n\n长期来看，稳定的记录比一次性的宣传更有价值。',
  },
];

(async () => {
  try {
    for (const u of USERS) {
      const hash = await bcrypt.hash(u.password, 10);
      await pool.query(
        `INSERT INTO users (username, password_hash, real_name, phone, role)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE real_name = VALUES(real_name),
                                 phone = VALUES(phone), role = VALUES(role)`,
        [u.username, hash, u.realName, u.phone, u.role]
      );
      console.log(`账号就绪：${u.username} / ${u.password}（${u.role}）`);
    }

    const [rows] = await pool.query("SELECT id FROM users WHERE username='farmer1'");
    const farmerId = rows[0].id;

    const [cnt] = await pool.query('SELECT COUNT(*) AS c FROM products');
    if (Number(cnt[0].c) === 0) {
      const demo = [
        { name: '有机小白菜', category: '蔬菜', origin: '漳州·南安基地', spec: '500g/袋', price: 6.5, stock: 200 },
        { name: '红心蜜柚', category: '水果', origin: '漳州·平和基地', spec: '2个装', price: 29.9, stock: 120 },
        { name: '高山乌龙茶', category: '茶叶', origin: '泉州·安溪基地', spec: '250g/罐', price: 128, stock: 60 },
      ];
      for (const d of demo) {
        const [r] = await pool.query(
          `INSERT INTO products (farmer_id, name, category, origin, spec, price, stock)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [farmerId, d.name, d.category, d.origin, d.spec, d.price, d.stock]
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
      console.log('已存在产品数据，跳过商品演示数据');
    }

    const [ac] = await pool.query('SELECT COUNT(*) AS c FROM articles');
    if (Number(ac[0].c) === 0) {
      const [admin] = await pool.query("SELECT id FROM users WHERE username='admin'");
      for (const a of ARTICLES) {
        await pool.query(
          'INSERT INTO articles (title, summary, content, author_id, published) VALUES (?, ?, ?, ?, 1)',
          [a.title, a.summary, a.content, admin[0].id]
        );
        console.log(`演示资讯：${a.title}`);
      }
    } else {
      console.log('已存在资讯数据，跳过');
    }

    // 演示评论（绑定已完成订单，若无则用空订单号）
    const [cc] = await pool.query('SELECT COUNT(*) AS c FROM comments');
    if (Number(cc[0].c) === 0) {
      const [b] = await pool.query("SELECT id FROM users WHERE username='buyer1'");
      const [p1] = await pool.query('SELECT id FROM products ORDER BY id LIMIT 3');
      const demoComments = [
        [5, '菜很新鲜，扫了码能看到种植和施肥记录，比超市那种只有产地的标签放心多了。'],
        [4, '物流有点慢，但溯源码是真的能查到采摘时间，这点挺好。'],
        [5, '给家里老人买的，包装上印了溯源码，姑娘一扫码就能看到过程。'],
      ];
      for (let i = 0; i < demoComments.length && i < p1.length; i++) {
        await pool.query(
          'INSERT INTO comments (product_id, buyer_id, order_id, rating, content) VALUES (?, ?, NULL, ?, ?)',
          [p1[i].id, b[0].id, demoComments[i][0], demoComments[i][1]]
        );
      }
      console.log('演示评论已写入');
    } else {
      console.log('已存在评论数据，跳过');
    }
    console.log('\n✅ 演示数据初始化完成');
  } catch (e) {
    console.error('❌ 失败：', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();