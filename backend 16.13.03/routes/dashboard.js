const express = require('express');
const router = express.Router();
const store = require('../sheets');

router.get('/', async (req, res, next) => {
  try {
    const trips = await store.getAllRows('Trips');
    const expenses = await store.getAllRows('Expenses');

    const tripIncome = trips.reduce((s, t) => s + Number(t.Income || 0), 0);
    const tripExpense = trips.reduce((s, t) => s + Number(t.TotalExpense || 0), 0);
    const otherExpense = expenses.reduce((s, e) => s + Number(e.Amount || 0), 0);
    const totalFuel = trips.reduce((s, t) => s + Number(t.FuelCost || 0), 0);
    const totalKM = trips.reduce((s, t) => s + Number(t.KMRun || 0), 0);

    const totalIncome = tripIncome;
    const totalExpense = tripExpense + otherExpense;
    const profit = totalIncome - totalExpense;
    const marginPct = totalIncome > 0 ? Number(((profit / totalIncome) * 100).toFixed(2)) : 0;

    res.json({
      totalIncome,
      totalExpense,
      profit,
      marginPct,
      totalFuel,
      totalKM,
      tripCount: trips.length,
      otherExpenseCount: expenses.length
    });
  } catch (e) { next(e); }
});

module.exports = router;
