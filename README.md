# FNAT1K COIN

Telegram Mini App prototype with a dachshund tapper.

## Run locally

Open `index.html` in a browser.

## Deploy on Vercel (free Hobby for personal, non-commercial use)

1. Import this GitHub repository into Vercel.
2. Select the `Other` framework preset.
3. Leave the build command and output directory empty/default; this is a static HTML app.
4. Deploy.
5. Set the resulting HTTPS URL as the Telegram bot's Web App URL using BotFather.

## Current prototype limitations

- Progress is stored in this browser's localStorage only.
- It is not yet synced across devices or securely associated with Telegram accounts.
- Server-side validation, database persistence, and Telegram `initData` verification must be added before treating balances as authoritative.
- The in-game coins are fictional and have no cash value.
