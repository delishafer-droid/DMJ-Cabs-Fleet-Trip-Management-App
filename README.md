# DMJ Cabs: Fleet & Trip Management App

An installable web app (PWA) for a private cab company to manage trips, drivers, cars, expenses and profit from a phone or laptop.

## Features
- Role-based login: admins see everything; drivers see only their own trips (enforced with Postgres row-level security)
- Trips with halts, auto-generated trip IDs, and an end-trip form (KMs, fuel, FASTag, driver cost, fare, payment mode)
- Insights by day, week, month or year: profit, margin, KM run, fuel cost per km
- Reports for any period with CSV download and print / save as PDF
- Admin edit and delete for trips, drivers and cars; driver salary and paid status
- UPI fare QR code on trip end, with a Pending / Paid status the driver sees update live
- Installable PWA with light and dark mode

## Tech stack
Vanilla JavaScript, HTML/CSS, Supabase (PostgreSQL, Auth, Row Level Security), qrcode-generator, service worker, Netlify.

## Setup
1. Create a free project at supabase.com.
2. In the SQL Editor, run schema.sql (replace YOUR_EMAIL@example.com at the bottom with the owner's email).
3. In Authentication > Users, add the owner's login (Auto Confirm User). Optionally turn off public sign-ups.
4. Copy config.example.js to config.js and add your Supabase URL, anon key and UPI ID.
5. Host the folder on any static host (for example Netlify Drop) and install it from the browser.

Adding a driver: add them in the Drivers tab, then create the same email with a password in Supabase (Authentication > Users).

## Security notes
The Supabase anon key is designed to be public; access is controlled by row-level security. Never put the service_role key in the app. config.js is git-ignored.

## Limitations
- UPI "paid" status is confirmed manually by the admin (no payment gateway).
- Location is captured only while the app is open.
- Needs an internet connection.
