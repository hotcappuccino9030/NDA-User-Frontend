require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const frontendDirectory = path.join(__dirname, "dist");

app.get("/", (request, response) => {
  const indexFile = path.join(frontendDirectory, "index.html");
  if (!fs.existsSync(indexFile)) {
    response.status(503).send("Frontend build not found. Run npm run build first.");
    return;
  }
  response.sendFile(indexFile);
});

app.get("/config.js", (request, response) => {
  const backendPort = Number(process.env.BACKEND_PORT) || 4173;
  const apiBaseUrl = process.env.API_BASE_URL || `http://${request.hostname}:${backendPort}`;
  response.type("application/javascript").send(
    `window.NDA_API_BASE_URL = ${JSON.stringify(apiBaseUrl)};`,
  );
});

app.use(express.static(frontendDirectory));

app.use((request, response) => {
  response.status(404).send("Frontend resource not found");
});

if (require.main === module) {
  const port = Number(process.env.FRONTEND_PORT) || 5173;
  app.listen(port, "127.0.0.1", () => {
    console.log(`NDA frontend running at http://127.0.0.1:${port}`);
  });
}

module.exports = app;
