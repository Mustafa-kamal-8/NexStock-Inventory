const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:12345678@localhost:5432/inventoryy'
});

async function testConnection() {
    try {
        await client.connect();
        console.log("Connected successfully to database");
        const res = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log("Tables in database:");
        res.rows.forEach(r => console.log(`- ${r.table_name}`));
    } catch (e) {
        console.error("Connection error:", e);
    } finally {
        await client.end();
    }
}

testConnection();
