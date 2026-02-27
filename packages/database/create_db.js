const { Client } = require('pg');

async function createDb() {
    const client = new Client({
        connectionString: "postgresql://postgres:12345678@localhost:5432/postgres",
    });

    try {
        await client.connect();
        console.log("Connected to default postgres database.");
        await client.query("CREATE DATABASE inventory");
        console.log("Database 'inventory' created successfully!");
    } catch (err) {
        if (err.code === '42P04') {
            console.log("Database 'inventory' already exists.");
        } else {
            console.error("Error creating database:", err);
        }
    } finally {
        await client.end();
    }
}

createDb();
