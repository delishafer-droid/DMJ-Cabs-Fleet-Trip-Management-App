# Fleet Ledger — car rental income/expense tracker

A small web app for tracking trips, clients, drivers and expenses for a car
rental business, with a **Google Sheet as the database** (so you can always
open it, edit it by hand, or download it as .xlsx). It works as an installable
app on phones (Android/iOS via browser "Add to Home Screen") and as a normal
site on Windows/Mac.

Multiple owners can use it at once safely because everyone talks to the same
small server, which is the only thing that touches the Google Sheet — that's
what avoids the file-corruption problem a directly-shared .xlsx would have.

## How it works

```
Phone / PC browser (installable PWA)
        │  HTTPS
        ▼
  Node.js server  ───────►  Google Sheet ("database")
  (does all the math:                        │
   KM run, profit, margin)          You can open this sheet
                                     any time, or File → Download
                                     → Microsoft Excel (.xlsx)
```

## Part 1 — Create the Google Sheet

1. Go to sheets.google.com and create a new blank spreadsheet. Name it
   something like **"Car Rental Data"**.
2. Copy the ID from its URL — the long string between `/d/` and `/edit`:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`
3. Leave it empty — the server creates the tabs (Clients, Drivers, Trips,
   Expenses) and headers automatically the first time it runs.

## Part 2 — Create a Google service account (so the server can write to the sheet)

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and
   create a new project (any name).
2. In the search bar, open **"Google Sheets API"** and click **Enable**.
3. Go to **APIs & Services → Credentials → Create Credentials → Service account**.
   Give it any name, click through the defaults, then **Done**.
4. Click the new service account → **Keys** tab → **Add Key → Create new key
   → JSON**. This downloads a `.json` file — keep it private, never share it
   publicly or commit it to GitHub.
5. Open that JSON file, find the `"client_email"` field (looks like
   `something@your-project.iam.gserviceaccount.com`).
6. Go back to your Google Sheet, click **Share**, and share it with that
   email address as an **Editor**.

## Part 3 — Run the backend server

1. Install [Node.js](https://nodejs.org) if you don't have it.
2. Rename the downloaded JSON key file to `service-account.json` and put it
   inside the `backend/` folder.
3. In `backend/`, copy `.env.example` to `.env` and fill in:
   - `SPREADSHEET_ID` — from Part 1
   - `APP_ACCESS_CODE` — any password your team will type once to unlock the app
4. Open a terminal in `backend/` and run:
   ```
   npm install
   npm start
   ```
5. You should see `Car rental server running on port 4000`. Visit
   `http://localhost:4000` in a browser on that same computer — you should
   see the Fleet Ledger app and the Sheet's tabs should now have headers.

## Part 4 — Make it reachable from phones (not just the one PC)

Running it on one computer only works for that computer's browser. To use it
from phones too, host the `backend` folder on a small always-on server. The
free tier of either of these works well and takes about 10 minutes:

- **[Render.com](https://render.com)** — "New Web Service", connect the
  `backend` folder, set the same environment variables from your `.env`
  (paste the service account JSON contents into a `GOOGLE_CREDENTIALS_JSON`
  variable instead of a file — see note below), build command `npm install`,
  start command `npm start`.
- **[Railway.app](https://railway.app)** — same idea, very similar steps.

> Free hosts don't let you upload a private key file directly. The easiest
> fix: paste the whole JSON key's contents into an environment variable, and
> add these three lines near the top of `backend/sheets.js` (I can do this
> for you — just ask):
> ```js
> if (process.env.GOOGLE_CREDENTIALS_JSON) {
>   require('fs').writeFileSync('./service-account.json', process.env.GOOGLE_CREDENTIALS_JSON);
> }
> ```

Once deployed, you'll get a URL like `https://fleet-ledger.onrender.com`.

## Part 5 — Open it on your phone / other owners' phones

1. Open that URL in Chrome (Android) or Safari (iPhone).
2. Enter the server address (the same URL) and the access code you set.
3. Use the browser menu → **"Add to Home Screen"** (or **"Install app"**) —
   it now behaves like a normal app icon.
4. On Windows/Mac, open the same URL in Chrome or Edge and click the install
   icon in the address bar for the same effect.

## Data you get in the Sheet

- **Clients** — name, phone, email, address
- **Drivers** — name, phone, license, pay type, base pay
- **Trips** — date, client, driver, car, start/end KM (**KM run** is
  calculated automatically), income, fuel cost, driver expense, other
  expense, and **total expense / profit / margin %** — all calculated
  automatically so no one has to do the math by hand
- **Expenses** — general business costs not tied to one trip (insurance,
  maintenance, etc.)

The Dashboard tab in the app totals all of this into income, expense,
profit, margin, total fuel spend and total KM run across the whole business.

## Adding a car/vehicle list later

Right now cars are just a free-text label on each trip (e.g. "Swift -
TN09AB1234"). If you want per-car reporting (which car earns the most, which
one costs the most in fuel), say so and I'll add a proper Cars tab and
dropdown — same pattern as Clients/Drivers.

## Security note

The access-code check is intentionally simple — good enough to keep casual
strangers out, not a bank-grade login. If you want individual owner logins
(so you know who entered what), that's a reasonable next step.
