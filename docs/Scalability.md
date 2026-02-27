# Scalability Expectations & Optimizations

## Scale Targets
- **100+ Warehouses**
- **50,000+ SKUs**
- **1,000+ Inventory updates per second**
- **10 Million+ Inventory records**

## Horizontal Scaling Approach
Since the API is built using **Hono**, it can be deployed to Node.js clusters, AWS Lambda, or Cloudflare Workers. 
1. **Stateless APIs**: The Node.js/Hono servers hold no state in-memory (other than short-lived DB connection pools) allowing us to map requests across $N$ instances using a Load Balancer (like AWS ALB or NGINX).
2. **WebSocket/SSE Sticky Sessions**: For Real-time updates, pushing 1,000 updates/sec to clients requires an event broker. We would replace the native Node.js `EventEmitter` with **Redis Pub/Sub**. All horizontal API nodes will subscribe to Redis, and push SSE updates to their individually connected clients.

## Read/Write Optimization & Concurrency
The system guarantees **zero overselling** and handles 1k updates/s using:
1. **Row-level locking (Pessimistic concurrency)**: Using `SELECT ... FOR UPDATE` ensures that even if 10 threads attempt to reserve the exact same SKU in the exact same warehouse simultaneously, Postgres will queue the transactions sequentially for that exact row. Other SKUs are unaffected.
2. **Batch Inserts**: Audit logs (`stock_movements`) can be inserted efficiently using high-throughput batch statements if required, though Drizzle ORM transactions handle this cleanly today.

## Caching Strategy
To mitigate load on Postgres for the **50k+ SKUs**:
1. **Redis Caching for Read-Heavy Endpoints**: Read endpoints like `GET /api/products` or `GET /api/inventory` (when simply viewing stock levels without doing a checkout reservation) will be wrapped in a Redis cache.
2. **Cache Invalidation**: On every successful mutation (`ADJUST`, `TRANSFER`, `RESERVE`), the backend invalidates the specific `warehouse_id + product_id` cache key.
3. **Database Indexing**: The `inventory` table relies heavily on a composite unique index on `(warehouse_id, product_id)`. Without it, lookup iterations for 10 million rows would lag the API. The `stock_movements` table is indexed on `created_at` for lightning-fast historical partitioning.

## Data Sharding (For 10m+ Records)
When `stock_movements` surpasses tens of millions of records, we will implement **Table Partitioning** built into PostgreSQL, partitioning historical audit logs by `MONTH(created_at)`. Older partition tables can even be archived to cheaper storage.
