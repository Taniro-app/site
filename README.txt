TANIRO FREE PROTOTYPE
=====================
Files:
- index.html : page structure
- style.css : visual design
- app.js : chart, market feed, simulator, positions, stop loss/take profit, partial closes, local storage
- admin.js : local admin gate and mission editor

Run:
Open index.html in a modern browser with internet. CDN chart library and Binance public endpoints are required.

Important:
This is a FRONT-END PROTOTYPE, not production-secure. Admin login is browser-local and can be bypassed/modified by inspecting client code or local storage. Missions are saved only in the same browser and are not assigned to accounts or connected to rewards. User balances, orders, and positions can be manipulated client-side. Before public launch, implement server-side authentication, authorization, database storage, server-validated prices/trades, rate limiting, audit logging, and HTTPS. Do not collect payments or promise real rewards with this version.
