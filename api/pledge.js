// 소속감 지도 API — 실천 약속의 종류와 시각만 익명으로 저장합니다.
// Vercel Marketplace의 Upstash for Redis를 연결하면 접속 정보가 환경 변수로 들어옵니다.
const crypto = require('crypto');

// 연결할 때 접두어(예: STORAGE_)를 붙였어도 찾을 수 있게, 이름 끝을 기준으로 찾아요.
function pickEnv() {
  const env = process.env;
  for (const [u, t] of [['KV_REST_API_URL', 'KV_REST_API_TOKEN'], ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN']]) {
    const key = Object.keys(env).find((k) => (k === u || k.endsWith('_' + u)) && env[k]);
    if (key) {
      const prefix = key.slice(0, key.length - u.length);
      const token = env[prefix + t];
      if (token) return [env[key], token];
    }
  }
  return [null, null];
}
const [URL_, TOKEN] = pickEnv();
const TYPES = ['look', 'feel', 'ask', 'offer', 'custom'];
const KEEP = 600;

async function pipeline(cmds) {
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return r.json();
}

async function snapshot() {
  const out = await pipeline([
    ['MGET', ...TYPES.map((t) => 'tsbu:count:' + t)],
    ['LRANGE', 'tsbu:pledges', '0', String(KEEP - 1)],
  ]);
  const counts = {};
  TYPES.forEach((t, i) => { counts[t] = Number((out[0].result || [])[i] || 0); });
  const recent = (out[1].result || [])
    .map((s) => { try { return JSON.parse(s); } catch (e) { return null; } })
    .filter(Boolean)
    .reverse();
  return { counts, recent };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ ok: false, reason: 'storage-not-connected' });
  try {
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch (e) { body = {}; } }
      const t = body && body.type;
      if (!TYPES.includes(t)) return res.status(400).json({ ok: false, reason: 'bad-type' });
      // 남용 방지: 같은 곳에서 10초에 한 번만. 주소는 되돌릴 수 없게 바꿔 10초 뒤 사라집니다.
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
      const key = 'tsbu:rl:' + crypto.createHash('sha256').update(ip + TOKEN).digest('hex').slice(0, 20);
      const [rl] = await pipeline([['SET', key, '1', 'EX', '10', 'NX']]);
      if (rl.result !== 'OK') return res.status(429).json({ ok: false, reason: 'too-fast' });
      const mine = { t, ts: Date.now() };
      await pipeline([
        ['INCR', 'tsbu:count:' + t],
        ['LPUSH', 'tsbu:pledges', JSON.stringify(mine)],
        ['LTRIM', 'tsbu:pledges', '0', String(KEEP - 1)],
      ]);
      const snap = await snapshot();
      return res.status(200).json({ ok: true, mine, ...snap });
    }
    if (req.method !== 'GET') return res.status(405).json({ ok: false });
    const snap = await snapshot();
    return res.status(200).json({ ok: true, ...snap });
  } catch (e) {
    return res.status(500).json({ ok: false, reason: 'storage-error' });
  }
};
