
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { pool } from "../config/database.js";

async function runMigrations(): Promise<void> {
    const client = await pool.connect();
    let lockAcquired = false;

    try {
        // Prevent multiple migration runners from executing concurrently.
        await client.query("SELECT pg_advisory_lock(847291)");
        lockAcquired = true;

        // Create the migration tracking table.
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                migration_name VARCHAR(255) PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);

        // Locate SQL migration files.
        const migrationsDirectory = join(process.cwd(), "migrations");

        const files = (await readdir(migrationsDirectory))
            .filter((file) => file.endsWith(".sql"))
            .sort();

        for (const file of files) {
            // Check whether this migration was already applied.
            const result = await client.query(
                `SELECT 1 FROM schema_migrations
                 WHERE migration_name = $1`,
                [file]
            );

            if (result.rowCount && result.rowCount > 0) {
                console.log(`Already applied: ${file}`);
                continue;
            }

            const sql = await readFile(
                join(migrationsDirectory, file),
                "utf8"
            );

            // Execute migration and tracking insert atomically.
            await client.query("BEGIN");

            try {
                await client.query(sql);

                await client.query(
                    `INSERT INTO schema_migrations (migration_name)
                     VALUES ($1)`,
                    [file]
                );

                await client.query("COMMIT");

                console.log(`Migration applied: ${file}`);
            } catch (error) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("Rollback failed:", rollbackError);
                }

                throw error;
            }
        }

        console.log("Migration process completed.");

    } finally {
        // Release the advisory lock before returning the connection.
        if (lockAcquired) {
            try {
                await client.query(
                    "SELECT pg_advisory_unlock(847291)"
                );
            } catch (error) {
                console.error("Failed to release migration lock:", error);
            }
        }

        client.release();
    }
}

async function main(): Promise<void> {
    try {
        await runMigrations();
    } catch (error) {
        console.error("Migration failed:", error);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

main();
