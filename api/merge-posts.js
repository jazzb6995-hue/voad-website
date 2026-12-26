const { Redis } = require('@upstash/redis');
const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });

const MERGES = [
  { from: 'turnkey-interior-what-it-means', to: 'turnkey-interior-project-guide', before: 'Is turnkey the right choice', readTime: '7 min read',
    take: ['The Difference Between Turnkey and Design-Only', 'How Turnkey Pricing Works', 'What to Check in Any Turnkey Agreement'] },
  { from: 'heritage-haveli-renovation-rajkot', to: 'heritage-haveli-restoration-gujarat', before: 'Plan for ongoing maintenance', readTime: '7 min read',
    take: ['Integrating Modern Services', 'Timelines and Costs'] },
];

const sections = html => html.split(/(?=<h2[ >])/);
const heading = s => ((s.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/) || [])[1] || '').trim();

function merge(blogs) {
  for (const m of MERGES) {
    const from = blogs.find(b => b.id === m.from), to = blogs.find(b => b.id === m.to);
    if (!from || !to) throw new Error('missing ' + m.from);
    if (!from.published) continue;
    const add = m.take.map(h => sections(from.content).find(s => heading(s) === h));
    const parts = sections(to.content);
    const at = parts.findIndex(s => heading(s).startsWith(m.before));
    if (at < 0 || add.includes(undefined)) throw new Error('section not found in ' + m.from);
    parts.splice(at, 0, ...add.map(s => s.trimEnd() + '\n\n'));
    to.content = parts.join('');
    to.readTime = m.readTime;
    from.published = false;
  }
  for (const b of blogs) for (const m of MERGES) {
    if (b.content) b.content = b.content.split('/blog/' + m.from + '"').join('/blog/' + m.to + '"');
    if (b.related) b.related = [...new Set(b.related.map(r => r === m.from ? m.to : r))].filter(r => r !== b.id);
  }
  return blogs;
}

module.exports = async (req, res) => {
  if (req.query.secret !== 'voad-merge-posts-2026') return res.status(401).end();
  const blogs = merge(await redis.get('voad:blogs'));
  await redis.set('voad:blogs', blogs);
  res.json({ ok: true, published: blogs.filter(b => b.published).length });
};
module.exports.merge = merge;
