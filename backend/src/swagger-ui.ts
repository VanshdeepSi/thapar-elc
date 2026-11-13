export function renderSwaggerUi(openapiUrl = '/openapi.json'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ELC Portal API Documentation · Swagger UI</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css" />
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
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function() {
      window.ui = SwaggerUIBundle({
        url: "${openapiUrl}",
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
}
