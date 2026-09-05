const express = require('express');
const router = express.Router();
const store = require('../sheets');

// All the derived numbers live in one place so Trips are always consistent
// no matter which screen created or edited them.
function computeTrip(input) {
  const startKM = Number(input.StartKM) || 0;
  const endKM = Number(input.EndKM) || 0;
  const income = Number(input.Income) || 0;
  const fuelCost = Number(input.FuelCost) || 0;
  const driverExpense = Number(input.DriverExpense) || 0;
  const otherExpense = Number(input.OtherExpense) || 0;

  const kmRun = Math.max(0, endKM - startKM);
  const totalExpense = fuelCost + driverExpense + otherExpense;
  const profit = income - totalExpense;
  const marginPct = income > 0 ? Number(((profit / income) * 100).toFixed(2)) : 0;

  return {
    ...input,
    StartKM: startKM,
    EndKM: endKM,
    KMRun: kmRun,
    Income: income,
    FuelCost: fuelCost,
    DriverExpense: driverExpense,
    OtherExpense: otherExpense,
    TotalExpense: totalExpense,
    Profit: profit,
    MarginPct: marginPct
  };
}

router.get('/', async (req, res, next) => {
  try {
    res.json(await store.getAllRows('Trips'));
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const obj = computeTrip({
      ID: 'T' + Date.now(),
      Date: req.body.Date || new Date().toISOString().slice(0, 10),
      ClientID: req.body.ClientID || '',
      ClientName: req.body.ClientName || '',
      DriverID: req.body.DriverID || '',
      DriverName: req.body.DriverName || '',
      CarLabel: req.body.CarLabel || '',
      StartKM: req.body.StartKM,
      EndKM: req.body.EndKM,
      Income: req.body.Income,
      FuelCost: req.body.FuelCost,
      DriverExpense: req.body.DriverExpense,
      OtherExpense: req.body.OtherExpense,
      Notes: req.body.Notes || '',
      CreatedAt: new Date().toISOString()
    });
    await store.appendRow('Trips', obj);
    res.json(obj);
  } catch (e) { next(e); }
});

router.put('/:rowNumber', async (req, res, next) => {
  try {
    const obj = computeTrip(req.body);
    await store.updateRow('Trips', Number(req.params.rowNumber), obj);
    res.json(obj);
  } catch (e) { next(e); }
});

router.delete('/:rowNumber', async (req, res, next) => {
  try {
    await store.deleteRow('Trips', Number(req.params.rowNumber));
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
