require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { ensureSheetsExist } = require('./sheets');

const app = express();
app.use(cors());
app.use(express.json());

// Very simple shared-password gate so this isn't wide open on the internet.
// Every owner enters the code once in the app; it's saved on their device after that.
app.use('/api', (req, res, next) => {
  const code = req.header('x-access-code');
  if (!process.env.APP_ACCESS_CODE || code === process.env.APP_ACCESS_CODE) {
    return next();
  }
  return res.status(401).json({ error: 'Invalid access code' });
});

app.use('/api/clients', require('./routes/clients'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Serve the frontend PWA from the same server, so you only deploy one thing.
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 4000;

ensureSheetsExist()
  .then(() => {
    app.listen(PORT, () => console.log(`Car rental server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('Failed to connect to Google Sheet. Check .env and service-account.json.');
    console.error(err.message);
    process.exit(1);
  });
