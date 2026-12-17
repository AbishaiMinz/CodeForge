import express from "express";
import cors from "cors";
import { pool } from "./config/database.js";
import { redisClient } from "./config/redis.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
    res.json({
        name: "CodeForge API",
        version: "1.0.0",
        message: "Welcome to CodeForge"
    });
});

app.get("/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        const redisStatus = await redisClient.ping();

        res.status(200).json({
            status: "healthy",
            services: {
                api: "running",
                postgres: "connected",
                redis: redisStatus === "PONG"
                    ? "connected"
                    : "unhealthy"
            }
        });

    } catch (error) {
        console.error("Health check failed:", error);

        res.status(503).json({
            status: "unhealthy",
            message: "Service dependency unavailable"
        });
    }
});

export default app;