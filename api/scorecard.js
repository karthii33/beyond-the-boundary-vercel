// GET /api/scorecard — the Lord's 2021 Test scorecard as JSON.
// The page uses this on Vercel and falls back to its embedded copy anywhere else.
const data = require('../data/lords-2021.json');

module.exports = (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Use GET' });
  }
  const { innings } = req.query || {};
  res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  if (innings) {
    const one = data.innings.find((i) => i.id === innings);
    if (!one) return res.status(404).json({ error: `No innings "${innings}". Try ind1, eng1, ind2 or eng2.` });
    return res.status(200).json(one);
  }
  return res.status(200).json(data);
};
