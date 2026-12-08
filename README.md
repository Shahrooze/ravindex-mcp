# Ravindex MCP · MCP راوی ایندکس

داده‌های عمومی بازار سرمایهٔ ایران از [راوی ایندکس](https://ravindex.com) برای دستیارهای هوش مصنوعی
(Claude، ChatGPT، Grok، Gemini و هر برنامه‌ای که [MCP](https://modelcontextprotocol.io) را می‌فهمد):
قیمت نمادهای بورس و فرابورس، صندوق‌ها، سکه و طلا، دلار و ارزها، خودرو، رتبه‌بندی‌های روز، حال و هوای بازار،
و درس‌ها و برنامه‌های راوی. همه فقط‌خواندنی و بی‌نیاز به ورود. هر جواب پیوند صفحهٔ راوی ایندکس با همان عددها را دارد.

داده‌ها فقط برای آگاهی است و توصیهٔ خرید یا فروش نیست.

## اتصال

آدرس: **`https://mcp.ravindex.workers.dev/mcp`**

- **Claude**: ‏Settings ← Connectors ← Add custom connector، آدرس بالا را بچسبان.
- **ChatGPT** (نسخهٔ وب): ‏Settings ← Apps & Connectors ← Advanced ← Developer mode، بعد Create، آدرس بالا و No authentication.
- **Grok**: ‏grok.com/connectors ← New Connector ← Custom.
- **Gemini** (وب، حساب شخصی): ‏Settings ← Connected Apps ← Custom apps.

راهنمای تصویری: [ravindex.com/ai-connect](https://ravindex.com/ai-connect)

## این مخزن

`worker.js`: ‏Cloudflare Worker پشت `mcp.ravindex.workers.dev`، همان که الان کار می‌کند.

## The Worker

Passes MCP requests to `https://api.ravindex.com/mcp` and the answers back, for assistants whose servers
cannot reach the API directly. One file, `worker.js`, no build step and no packages. It keeps no state, so
Cloudflare may run any number of copies. Cookies and `Authorization` are dropped both ways.

Opened in a browser (any GET that does not ask for `text/event-stream`), `/` and `/mcp` show a short
Persian page: what the address is and how to add it to Claude, ChatGPT, Grok or Gemini. Any other path
answers `404`; when the API cannot be reached the relay answers `502` with a JSON-RPC error.

## Putting it up

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Start with Hello World** → **Deploy**.
2. **Edit code**, replace everything with `worker.js`, **Deploy**.
3. The address for an assistant: `https://<worker>.<account>.workers.dev/mcp`.

`RELAY_KEY` (optional secret) is only for Ravindex's own relay: with it the API counts its per-client limit
by the caller's address instead of Cloudflare's. A copy of this relay works without it.

## Contact

info@ravindex.com · [ravindex.com](https://ravindex.com)

License: MIT (see `LICENSE`).
