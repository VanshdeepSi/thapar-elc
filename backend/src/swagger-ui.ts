export function renderSwaggerUi(): Response {
  const nonce = crypto.randomUUID()
  const cdn = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0'
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ELC Portal API Documentation · Swagger UI</title>
  <link rel="stylesheet" href="${cdn}/swagger-ui.css" crossorigin="anonymous" integrity="sha384-z/AtSaOHGn5MJ5auAHXUypohywlIWLBZo1jeGmhdpVIbCnFhxAH92cwdV41oyINc" />
  <link rel="icon" type="image/png" href="/favicon.png" />
  <style>
    html {
      box-sizing: border-box;
      overflow-y: scroll;
    }
    *, *:before, *:after {
      box-sizing: inherit;
    }
    body {
      margin: 0;
      background: #fafafa;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    .topbar {
      background-color: #0b1f3a !important;
      padding: 10px 0;
    }
    .topbar .wrapper {
      display: flex;
      align-items: center;
      justify-content: space-between;
      max-width: 1460px;
      margin: 0 auto;
      padding: 0 20px;
    }
    .custom-brand {
      color: #ffffff;
      font-weight: 700;
      font-size: 1.15rem;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .custom-links a {
      color: #93c5fd;
      text-decoration: none;
      margin-left: 15px;
      font-size: 0.9rem;
      font-weight: 500;
    }
    .custom-links a:hover {
      text-decoration: underline;
    }
    .swagger-ui .info .title {
      color: #0b1f3a;
    }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="wrapper">
      <a href="/" class="custom-brand">
        <span>⚡ ELC Summer Internship Portal API</span>
      </a>
      <div class="custom-links">
        <a href="/health" target="_blank">Health Check ↗</a>
        <a href="/openapi.json" target="_blank">Raw OpenAPI Spec ↗</a>
        <a href="https://elc.mlsctiet.com" target="_blank">ELC Portal ↗</a>
      </div>
    </div>
  </div>
  <div id="swagger-ui"></div>
  <script nonce="${nonce}" crossorigin="anonymous" integrity="sha384-fUpRgC19yPykTqzdrUbdAg8NTiu16NEKf9U12J+IJWCg8/1mEI8f2+PEIz60Wyd+" src="${cdn}/swagger-ui-bundle.js"></script>
  <script nonce="${nonce}" crossorigin="anonymous" integrity="sha384-My2aDM4r2Mbm3ybHcubKm9O9U8FEjvF/O5nGvE9YK5dzqOTbWEKa79RPJ1krdMaF" src="${cdn}/swagger-ui-standalone-preset.js"></script>
  <script nonce="${nonce}">
    window.onload = function() {
      window.ui = SwaggerUIBundle({
        url: "/openapi.json",
        validatorUrl: null,
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [
          SwaggerUIBundle.presets.apis,
          SwaggerUIStandalonePreset
        ],
        plugins: [
          SwaggerUIBundle.plugins.DownloadUrl
        ],
        layout: "BaseLayout"
      });
    };
  </script>
</body>
</html>`
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline' ${cdn}/swagger-ui.css; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`,
    },
  })
}
