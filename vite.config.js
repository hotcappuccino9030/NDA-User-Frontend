import { defineConfig, loadEnv } from "vite";

function runtimeConfigPlugin(apiBaseUrl, backendPort) {
  return {
    name: "nda-runtime-config",
    configureServer(server) {
      server.middlewares.use("/config.js", (request, response, next) => {
        if (request.method !== "GET") {
          next();
          return;
        }

        const hostname = new URL(`http://${request.headers.host}`).hostname;
        const resolvedApiBaseUrl = apiBaseUrl || `http://${hostname}:${backendPort}`;
        response.setHeader("Content-Type", "application/javascript");
        response.end(`window.NDA_API_BASE_URL = ${JSON.stringify(resolvedApiBaseUrl)};`);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendPort = Number(env.BACKEND_PORT) || 4173;

  return {
    plugins: [runtimeConfigPlugin(env.API_BASE_URL, backendPort)],
    publicDir: false,
    server: {
      host: "127.0.0.1",
      port: 5173,
      strictPort: true,
    },
  };
});
