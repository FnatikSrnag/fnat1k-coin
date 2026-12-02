# FNAT1K COIN Portal

Separate static portal for the FNAT1K COIN Telegram Mini App.

## Deploy as a separate Vercel project

1. Import the existing GitHub repository: `FnatikSrnag/fnat1k-coin`.
2. Create a **new Vercel project** (do not change the existing FNAT1K COIN game project).
3. In Project Settings → Build and Deployment, set **Root Directory** to `portal`.
4. Framework preset: **Other**. No build command is required; the output is the root directory.
5. Deploy the project and copy its HTTPS URL.

## Connect it to Telegram

The portal uses Telegram Mini App `initData` and the existing Supabase Edge Function:
`/functions/v1/player-save` with action `leaderboard`.

To make the portal open as a Telegram Mini App, configure a separate Mini App entry in @BotFather (for example with `/newapp`) and set its Web App URL to the new Vercel URL. Keep the existing game Mini App and its URL unchanged. Use a short name such as `fnat1kportal` if Telegram allows it.

The portal does not accept a Telegram username as proof of identity. It only requests private player data after Telegram provides signed Mini App initData, which the existing Supabase Edge Function verifies with the bot token.

## Data

The portal currently reads the global leaderboard and the signed-in player's public game statistics from the existing `player-save` Edge Function. It does not write or change balances.
