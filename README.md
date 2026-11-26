# Carrom Elite online server

Pairs two players and forwards their moves. Runs free on Render.

## 1. Put it on GitHub
Create a new repository and upload everything in this folder: server.js, package.json, render.yaml, .gitignore and public/index.html.

## 2. Deploy on Render
Render dashboard > New > Blueprint > choose your repository > Apply.
(Or New > Web Service with build command `npm install`, start command `npm start`, instance type Free.)

When it finishes, open https://YOUR-NAME.onrender.com/health. You should see {"ok":true,...}.
Then open https://YOUR-NAME.onrender.com/ on two devices and press Play online > Quick match on both.

## 3. Keep it awake
A free Render service sleeps after 15 minutes without traffic and takes about a minute to wake up.
Create a free job at cron-job.org that opens https://YOUR-NAME.onrender.com/health every 10 minutes.
One always-on free service uses about 720 of your 750 free hours per month, so do not run a second free service in the same workspace.
A paid plan does not sleep.

## 4. Use it in the Playgama build
Unzip carrom-elite-playgama.zip, open index.html in a text editor, find the line `const SERVER_URL='';` near the top
and change it to `const SERVER_URL='wss://YOUR-NAME.onrender.com';`.
Zip index.html and playgama-bridge-config.json again (both at the top level of the zip, not inside a folder).
Playgama's checklist says to get the server host whitelisted for multiplayer, so ask their support to whitelist YOUR-NAME.onrender.com.

## Limits
- Not cheat-proof: the shooter's device reports each result.
- Render can restart a free service at any time. Players then see "Your opponent left the game".
