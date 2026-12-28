import app from "./app.js";

const port = Number.parseInt(process.env.PORT || "3000", 10);
const server = app.listen(port, () => {
  console.log(`Sara AI backend listening on http://localhost:${port}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
