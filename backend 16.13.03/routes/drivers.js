const express = require('express');
const router = express.Router();
const store = require('../sheets');

router.get('/', async (req, res, next) => {
  try {
    res.json(await store.getAllRows('Drivers'));
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const obj = {
      ID: 'D' + Date.now(),
      Name: req.body.Name || '',
      Phone: req.body.Phone || '',
      License: req.body.License || '',
      PayType: req.body.PayType || '',
      BaseAmount: req.body.BaseAmount || 0,
      Notes: req.body.Notes || '',
      CreatedAt: new Date().toISOString()
    };
    await store.appendRow('Drivers', obj);
    res.json(obj);
  } catch (e) { next(e); }
});

router.put('/:rowNumber', async (req, res, next) => {
  try {
    await store.updateRow('Drivers', Number(req.params.rowNumber), req.body);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:rowNumber', async (req, res, next) => {
  try {
    await store.deleteRow('Drivers', Number(req.params.rowNumber));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
