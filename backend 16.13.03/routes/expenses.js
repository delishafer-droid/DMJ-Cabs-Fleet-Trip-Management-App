const express = require('express');
const router = express.Router();
const store = require('../sheets');

router.get('/', async (req, res, next) => {
  try {
    res.json(await store.getAllRows('Expenses'));
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const obj = {
      ID: 'E' + Date.now(),
      Date: req.body.Date || new Date().toISOString().slice(0, 10),
      Category: req.body.Category || '',
      Description: req.body.Description || '',
      Amount: Number(req.body.Amount) || 0,
      CreatedAt: new Date().toISOString()
    };
    await store.appendRow('Expenses', obj);
    res.json(obj);
  } catch (e) { next(e); }
});

router.put('/:rowNumber', async (req, res, next) => {
  try {
    await store.updateRow('Expenses', Number(req.params.rowNumber), req.body);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.delete('/:rowNumber', async (req, res, next) => {
  try {
    await store.deleteRow('Expenses', Number(req.params.rowNumber));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
