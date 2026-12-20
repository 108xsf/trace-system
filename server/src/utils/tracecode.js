// 溯源编码：SC + 日期(8) + 流水(4) + 校验位(1)
// 校验位采用 ISO 7064 MOD 11-2，输错一位即校验失败

function iso7064Mod11_2(digits) {
  let p = 0;
  for (const ch of digits) p = ((p + Number(ch)) * 2) % 11;
  const c = (12 - p) % 11;
  return c === 10 ? 'X' : String(c);
}

function makeTraceCode(date = new Date(), seq = 1) {
  const d =
    date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0');
  const body = d + String(seq).padStart(4, '0');
  return `SC${body}${iso7064Mod11_2(body)}`;
}

function verifyTraceCode(code) {
  const m = /^SC(\d{12})(\d|X)$/.exec(String(code || '').trim().toUpperCase());
  if (!m) return false;
  return iso7064Mod11_2(m[1]) === m[2];
}

module.exports = { makeTraceCode, verifyTraceCode, iso7064Mod11_2 };