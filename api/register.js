// POST /api/register {id, name}
// A new player gets their stamps once, based on the admin toggles at that moment:
//  - "nightmare only" toggle on: NIGHTMARE_CHANCE (default 1 in 4) gets the stamp. The player
//    is not told; their game is simply always nightmare. Toggle off: nobody gets it.
//  - "easy off" toggle on: the player gets no easy mode.
// Existing players keep their stamps.
const store = require('../lib/store');
const { ID_RE, NIGHTMARE_CHANCE, readJson, send, cleanName, setIdCookie } = require('../lib/http');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const b = await readJson(req);
  if (!ID_RE.test(b.id || '')) return send(res, 400, { error: 'bad_id' });
  const name = cleanName(b.name);
  if (!name) return send(res, 400, { error: 'name' });
  try {
    const existing = await store.getUser(b.id);
    let nightmare, easy;
    if (existing) ({ nightmare, easy } = existing);
    else {
      const t = await store.getToggles();
      nightmare = t.nightmareStamp && Math.random() < NIGHTMARE_CHANCE;
      easy = !t.easyOff;
    }
    const u = await store.createUser(b.id, name, nightmare, easy);
    setIdCookie(req, res, u.id);
    return send(res, 200, { user: { id: u.id, name: u.name, nightmare: u.nightmare, easy: u.easy, ...(await store.userBest(u.id)) } });
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'store' });
  }
};
