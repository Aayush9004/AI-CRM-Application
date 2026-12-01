import mongoose from "mongoose";
import { env } from "./env.js";

let memoryServer = null;

export const connectDB = async (customUri) => {
  const uri = customUri || env.mongoUri;

  if (!uri) {
    throw new Error("MongoDB URI is not defined in the environment variables");
  }

  mongoose.set("strictQuery", true);

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected to Atlas: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.warn(`\n[MongoDB] Atlas Connection Notice: ${error.message}`);
    
    // In development, if Atlas is blocking current IP, fall back to embedded development DB
    if (env.nodeEnv !== "production") {
      console.log("[MongoDB] Tip: Add your IP (or 0.0.0.0/0) to MongoDB Atlas -> Network Access -> IP Access List.");
      console.log("[MongoDB] Launching embedded development database so the app runs immediately...");

      try {
        const { MongoMemoryServer } = await import("mongodb-memory-server");
        memoryServer = await MongoMemoryServer.create();
        const fallbackUri = memoryServer.getUri();
        const conn = await mongoose.connect(fallbackUri);
        console.log(`[MongoDB] Connected to Development In-Memory DB: ${fallbackUri}`);

        // Auto-seed initial demo user and data
        const { autoSeedDemo } = await import("../utils/autoSeed.js");
        await autoSeedDemo();

        return conn;
      } catch (fallbackError) {
        console.error("[MongoDB] Fallback database failed:", fallbackError.message);
        throw error;
      }
    }

    throw error;
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("[MongoDB] Connection closed");
  }
  if (memoryServer) {
    await memoryServer.stop();
  }
};
