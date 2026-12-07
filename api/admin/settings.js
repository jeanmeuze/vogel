// Admin toggles (header x-admin-password). They only affect players who register afterwards.
//   GET   /api/admin/settings                         -> { nightmareStamp, easyOff }
//   PATCH /api/admin/settings {nightmareStamp?: bool, easyOff?: bool}
const store = require('../../lib/store');
const { readJson, send, checkPassword } = require('../../lib/http');
const { KEY } = require('./auth');

const KEYS = { nightmareStamp: 'nightmare_stamp', easyOff: 'easy_off' };

module.exports = async (req, res) => {
  try {
    if (!checkPassword(req.headers['x-admin-password'], await store.getSetting(KEY))) return send(res, 401, { error: 'password' });
    if (req.method === 'PATCH') {
      const b = await readJson(req);
      for (const [k, dbKey] of Object.entries(KEYS)) {
        if (k in b) {
          if (typeof b[k] !== 'boolean') return send(res, 400, { error: k });
          await store.setSetting(dbKey, b[k] ? '1' : '0');
        }
      }
    } else if (req.method !== 'GET') return send(res, 405, { error: 'method' });
    return send(res, 200, await store.getToggles());
  } catch (e) {
    console.error(e);
    return send(res, 500, { error: 'store' });
  }
};
