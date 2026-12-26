const { Redis } = require('@upstash/redis');
const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
module.exports = async (req, res) => {
  if (req.query.secret !== 'voad-fix-cover-2026') return res.status(401).end();
  const blogs = await redis.get('voad:blogs');
  const b = blogs.find(x => x.id === 'architect-vs-interior-designer');
  if (!b) return res.status(404).end();
  b.coverImage = 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80';
  await redis.set('voad:blogs', blogs);
  res.json({ ok: true });
};
