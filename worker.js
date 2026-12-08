// Ravindex MCP relay (Cloudflare Worker). See README.md next to this file.
// Some AI assistants' servers cannot reach api.ravindex.com directly from where they run; this Worker
// runs on Cloudflare and passes every MCP request to the API as is, and its answer back.
// RELAY_KEY (an optional Worker secret, the same value as the API's relay key) lets the API count its
// per-client limit by the caller's own address (X-Ravindex-Relay-Client) instead of Cloudflare's.
const UPSTREAM = 'https://api.ravindex.com/mcp';

const SITE = 'https://ravindex.com';
// The site's own icons, read through Cloudflare (and kept a day) so the page needs nothing else.
const ICONS = { '/favicon.ico': '/favicon.ico', '/icon.png': '/apple-touch-icon.png' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (ICONS[pathname] && request.method === 'GET') {
      const icon = await fetch(SITE + ICONS[pathname], { cf: { cacheTtl: 86400, cacheEverything: true } }).catch(() => null);
      return icon?.ok
        ? new Response(icon.body, { headers: { 'content-type': icon.headers.get('content-type') ?? 'image/png', 'cache-control': 'public, max-age=86400' } })
        : new Response(null, { status: 404 });
    }
    if (pathname !== '/mcp' && pathname !== '/') {
      return new Response('Ravindex MCP: use /mcp', { status: 404 });
    }
    // A person or a crawler that opens the address gets a page that says what it is. An MCP client's GET asks
    // for text/event-stream (its stream), so that one still reaches the API (405: no stream).
    if ((request.method === 'GET' || request.method === 'HEAD') && !(request.headers.get('accept') ?? '').includes('text/event-stream')) {
      return new Response(request.method === 'HEAD' ? null : landingPage(url.origin + '/mcp'), {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
      });
    }

    const headers = new Headers(request.headers);
    for (const name of ['host', 'cookie', 'authorization', 'x-ravindex-relay-key', 'x-ravindex-relay-client']) {
      headers.delete(name);
    }
    const client = request.headers.get('cf-connecting-ip');
    if (env.RELAY_KEY && client) {
      headers.set('x-ravindex-relay-key', env.RELAY_KEY);
      headers.set('x-ravindex-relay-client', client);
    }

    const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
    let upstream;
    try {
      upstream = await fetch(UPSTREAM, {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: 'manual',
      });
    } catch {
      return Response.json(
        { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Ravindex is not reachable right now. Please try again shortly.' } },
        { status: 502, headers: { 'access-control-allow-origin': '*' } });
    }

    const out = new Headers(upstream.headers);
    out.delete('set-cookie');
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
};

/** Icons: LobeHub Icons (MIT, @lobehub/icons-static-svg), inline. The page a browser sees: what this address is and how to add it to an assistant (README.md). */
function landingPage(mcpUrl) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>راوی ایندکس برای دستیارهای هوش مصنوعی</title>
<meta name="description" content="آدرس اتصال راوی ایندکس به Claude، ChatGPT، Grok و Gemini">
<meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico">
<link rel="apple-touch-icon" href="/icon.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/vazirmatn@33.0.3/Vazirmatn-font-face.css">
<style>
  :root { --primary: #4a3aa7; --accent: #eda100; --text: #1f1d2b; --muted: #5d5a6e; --line: #e4e1f2; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Vazirmatn, Tahoma, sans-serif; color: var(--text); background: #f6f5fb; line-height: 1.9; }
  main { max-width: 560px; margin: 0 auto; padding: 32px 18px 48px; }
  header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
  header img { width: 52px; height: 52px; border-radius: 14px; }
  h1 { font-size: 20px; margin: 0; color: var(--primary); line-height: 1.5; }
  header p { margin: 0; font-size: 13px; color: var(--muted); }
  .card { background: #fff; border: 1px solid var(--line); border-radius: 16px; padding: 18px; margin-bottom: 14px; }
  .card h2 { font-size: 15px; margin: 0 0 6px; }
  .card p, .card li { font-size: 14px; color: var(--muted); margin: 0; }
  .card h2 { display: flex; align-items: center; gap: 8px; }
  .logo { display: inline-flex; width: 22px; height: 22px; flex: none; }
  .hint { font-size: 12px !important; margin-top: 6px !important; }
  .card ol { margin: 6px 0 0; padding-inline-start: 20px; list-style-type: persian; }
  .address { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
  .address code { flex: 1; direction: ltr; text-align: left; font-size: 13px; background: #f1effa; border-radius: 10px; padding: 10px 12px; overflow-wrap: anywhere; }
  button, .site { font-family: inherit; font-size: 14px; border: 0; border-radius: 10px; padding: 10px 16px; cursor: pointer; background: var(--primary); color: #fff; text-decoration: none; display: inline-block; }
  .site { display: block; text-align: center; margin-top: 18px; }
  .note { font-size: 12px; color: var(--muted); text-align: center; margin-top: 14px; }
  bdi { direction: ltr; unicode-bidi: isolate; }
</style>
</head>
<body>
<main>
  <header>
    <img src="/icon.png" alt="">
    <div>
      <h1>راوی ایندکس برای دستیارهای هوش مصنوعی</h1>
      <p>این آدرس برای دستیارهایی مثل Claude، ChatGPT، Grok و Gemini است، نه برای باز کردن در مرورگر.</p>
    </div>
  </header>

  <section class="card">
    <h2>چه کاری می‌کند؟</h2>
    <p>وقتی این آدرس را به دستیارت اضافه کنی، می‌توانی شاخص کل، حال و هوای بازار، قیمت نمادها، صندوق‌ها، سکه و طلا، دلار و خودرو را از او بپرسی و جواب را با همان عددهای راوی ایندکس و پیوند صفحهٔ هر کدام بگیری.</p>
    <div class="address"><code id="u">${mcpUrl}</code><button type="button" id="copy">کپی</button></div>
  </section>

  <section class="card">
    <h2><span class="logo"><svg height="22" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" xmlns="http://www.w3.org/2000/svg"><path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z" fill="#D97757" fill-rule="nonzero"></path></svg></span>اضافه کردن به Claude</h2>
    <ol>
      <li>در Claude به <bdi>Settings</bdi> و بعد <bdi>Connectors</bdi> برو.</li>
      <li><bdi>Add custom connector</bdi> را بزن و آدرس بالا را بچسبان.</li>
      <li>ورود لازم نیست؛ <bdi>Add</bdi> را بزن.</li>
    </ol>
  </section>

  <section class="card">
    <h2><span class="logo"><svg fill="currentColor" fill-rule="evenodd" height="22" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" xmlns="http://www.w3.org/2000/svg"><path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"></path></svg></span>اضافه کردن به ChatGPT</h2>
    <ol>
      <li>در ChatGPT به <bdi>Settings</bdi> و بعد <bdi>Apps &amp; Connectors</bdi> برو و در <bdi>Advanced</bdi> حالت <bdi>Developer mode</bdi> را روشن کن.</li>
      <li><bdi>Create</bdi> را بزن، آدرس بالا را بچسبان و <bdi>No authentication</bdi> را انتخاب کن.</li>
    </ol>
  </section>

  <section class="card">
    <h2><span class="logo"><svg fill="currentColor" fill-rule="evenodd" height="22" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" xmlns="http://www.w3.org/2000/svg"><path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"></path></svg></span>اضافه کردن به Grok</h2>
    <ol>
      <li>در Grok به <bdi>grok.com/connectors</bdi> برو و <bdi>New Connector</bdi> را بزن.</li>
      <li><bdi>Custom</bdi> را انتخاب کن و آدرس بالا را بچسبان.</li>
    </ol>
  </section>

  <section class="card">
    <h2><span class="logo"><svg height="22" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" xmlns="http://www.w3.org/2000/svg"><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="#3186FF"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-0-_R_0_)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-1-_R_0_)"></path><path d="M20.616 10.835a14.147 14.147 0 01-4.45-3.001 14.111 14.111 0 01-3.678-6.452.503.503 0 00-.975 0 14.134 14.134 0 01-3.679 6.452 14.155 14.155 0 01-4.45 3.001c-.65.28-1.318.505-2.002.678a.502.502 0 000 .975c.684.172 1.35.397 2.002.677a14.147 14.147 0 014.45 3.001 14.112 14.112 0 013.679 6.453.502.502 0 00.975 0c.172-.685.397-1.351.677-2.003a14.145 14.145 0 013.001-4.45 14.113 14.113 0 016.453-3.678.503.503 0 000-.975 13.245 13.245 0 01-2.003-.678z" fill="url(#lobe-icons-gemini-2-_R_0_)"></path><defs><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-0-_R_0_" x1="7" x2="11" y1="15.5" y2="12"><stop stop-color="#08B962"></stop><stop offset="1" stop-color="#08B962" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-1-_R_0_" x1="8" x2="11.5" y1="5.5" y2="11"><stop stop-color="#F94543"></stop><stop offset="1" stop-color="#F94543" stop-opacity="0"></stop></linearGradient><linearGradient gradientUnits="userSpaceOnUse" id="lobe-icons-gemini-2-_R_0_" x1="3.5" x2="17.5" y1="13.5" y2="12"><stop stop-color="#FABC12"></stop><stop offset=".46" stop-color="#FABC12" stop-opacity="0"></stop></linearGradient></defs></svg></span>اضافه کردن به Gemini</h2>
    <ol>
      <li>در نسخهٔ وب، <bdi>gemini.google.com</bdi>، به <bdi>Settings</bdi> و بعد <bdi>Connected Apps</bdi> برو (اگر نبود، از <bdi>Personal Intelligence</bdi>).</li>
      <li>در بخش <bdi>Custom apps</bdi> آدرس بالا را بچسبان. بعد از اتصال، در برنامهٔ گوشی Gemini هم کار می‌کند.</li>
    </ol>
    <p class="hint">فعلاً فقط با حساب شخصی گوگل اضافه می‌شود، نه حساب کاری یا دانشگاهی.</p>
  </section>

  <a class="site" href="${SITE}">رفتن به راوی ایندکس</a>
  <p class="note">داده‌ها فقط برای آگاهی است و توصیهٔ خرید یا فروش نیست.</p>
</main>
<script>
  document.getElementById('copy').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(document.getElementById('u').textContent); e.target.textContent = 'کپی شد'; }
    catch { e.target.textContent = 'کپی نشد؛ دستی انتخاب کن'; }
  });
</script>
</body>
</html>`;
}
