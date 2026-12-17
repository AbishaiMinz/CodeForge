import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/database.js";
import { redisClient, connectRedis } from "./config/redis.js";

async function startServer(): Promise<void> {
    try {
        await connectRedis();

        const server = app.listen(env.PORT, () => {
            console.log(`CodeForge API running on port ${env.PORT}`);
        });

        let shuttingDown = false;

        const shutdown = () => {
            if (shuttingDown) return;
            shuttingDown = true;

            console.log("Shutting down CodeForge...");

            server.close(async () => {
                try {
                    if (redisClient.isOpen) {
                        await redisClient.quit();
                    }

                    await pool.end();

                    console.log("Connections closed successfully");
                    process.exit(0);

                } catch (error) {
                    console.error("Shutdown error:", error);
                    process.exit(1);
                }
            });
        };

        process.on("SIGTERM", shutdown);
        process.on("SIGINT", shutdown);

    } catch (error) {
        console.error("Failed to start CodeForge:", error);

        if (redisClient.isOpen) {
            await redisClient.quit();
        }

        await pool.end();
        process.exit(1);
    }
}

startServer();