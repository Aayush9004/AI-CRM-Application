import app from "./app.js";
import { env, validateEnv } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";

const startServer = async () => {
  try {
    // 1. Validate environment configuration
    validateEnv();

    // 2. Connect to MongoDB before accepting requests
    await connectDB();

    // 3. Start Express server
    const server = app.listen(env.port, () => {
      console.log(`========================================`);
      console.log(`🚀 TTP CRM Backend Server is running!`);
      console.log(`📡 URL: http://localhost:${env.port}`);
      console.log(`📚 Swagger Docs: http://localhost:${env.port}/api-docs`);
      console.log(`🌍 Environment: ${env.nodeEnv}`);
      console.log(`========================================`);
    });

    // Graceful shutdown handling
    const handleShutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        console.log("[Server] HTTP server closed.");
        await disconnectDB();
        process.exit(0);
      });

      // Force shutdown if taking too long
      setTimeout(() => {
        console.error("[Server] Forcefully terminating after timeout.");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => handleShutdown("SIGTERM"));
    process.on("SIGINT", () => handleShutdown("SIGINT"));
  } catch (error) {
    console.error("[Fatal Error starting server]:", error.message);
    process.exit(1);
  }
};

startServer();
