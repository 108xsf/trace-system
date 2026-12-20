// 公开溯源查询：按固定 ID 查询，仅返回已上架产品
const router = require('express').Router();
const pool = require('../db');
const { verifyTraceCode } = require('../utils/tracecode');

const bad = (res, code, msg) => res.status(code).json({ code, msg });

router.get('/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();

  if (!verifyTraceCode(code)) {
    return bad(res, 400, '编码格式有误，请核对后重新输入');
  }

  const [rows] = await pool.query(
    `SELECT p.id, p.trace_code, p.name, p.category, p.origin, p.spec, p.price,
            p.status, u.real_name AS farmer_name
     FROM products p JOIN users u ON u.id = p.farmer_id
     WHERE p.trace_code = ? LIMIT 1`,
    [code]
  );
  const p = rows[0];
  if (!p) return bad(res, 404, '未找到该溯源码对应的产品');

  if (p.status !== 'on_sale') {
    return bad(res, 403, '该产品尚未通过审验上架，暂不可查询');
  }

  const [nodes] = await pool.query(
    `SELECT stage, happened_at, location, operator, remark, photo
     FROM trace_nodes WHERE product_id = ? ORDER BY happened_at ASC, id ASC`,
    [p.id]
  );
  const [audits] = await pool.query(
    `SELECT a.result, a.reason, a.audited_at, u.real_name AS auditor_name
     FROM audit_records a JOIN users u ON u.id = a.auditor_id
     WHERE a.product_id = ? ORDER BY a.id DESC LIMIT 1`,
    [p.id]
  );

  res.json({
    code: 0,
    data: {
      product: p,
      nodes,
      audit: audits[0] || null,
    },
  });
});

module.exports = router;