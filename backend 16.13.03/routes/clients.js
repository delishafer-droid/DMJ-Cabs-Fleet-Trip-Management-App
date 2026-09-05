const express = require('express');
const router = express.Router();
const store = require('../sheets');

router.get('/', async (req, res, next) => {
  try {
    res.json(await store.getAllRows('Clients'));
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const obj = {
      ID: 'C' + Date.now(),
      Name: req.body.Name || '',
      Phone: req.body.Phone || '',
      Email: req.body.Email || '',
      Address: req.body.Address || '',
      Notes: req.body.Notes || '',
      CreatedAt: new Date().toISOString()
    };
    await store.appendRow('Clients', obj);
    res.json(obj);
  } catch (e) { next(e); }
});

router.put('/:rowNumber', async (req, res, next) => {
  try {
    await store.updateRow('Clients', Number(req.params.rowNumber), req.body);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:rowNumber', async (req, res, next) => {
  try {
    await store.deleteRow('Clients', Number(req.params.rowNumber));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
