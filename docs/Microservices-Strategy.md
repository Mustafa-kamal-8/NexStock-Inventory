# Microservices Strategy

Although we can start with a modular monolith to reduce deployment complexity, this document outlines how the domains can be bounded and split into autonomous microservices for higher scale.

## Service Boundaries

### 1. Catalog Service
- **Responsibility**: Manages products, categories, SKU attributes, pricing metadata.
- **Data Model**: Owns the `products` table.
- **Integration**: Emits `ProductCreated` or `ProductUpdated` events.
- **Tech**: Hono + Postgres. Low write volume, extremely high read volume (can be cached heavily with Redis).

### 2. Inventory Service
- **Responsibility**: Manages stock levels, reservations, checking availability.
- **Data Model**: Owns the `inventory` table. Stores `product_id` as a reference (does not store product names/descriptions).
- **Integration**: Subscribes to `OrderPlaced` to attempt reservations. Emits `StockLevelChanged`, `ReservationSuccess`, `ReservationFailed`.
- **Concurrency**: Requires strict ACID properties. Uses Redis for distributed locking if operating across multiple instances, or relies entirely on Postgres row-level locks.

### 3. Warehouse Service
- **Responsibility**: Manages warehouse locations, capacities, zones/bins mapping.
- **Data Model**: Owns `warehouses` table and warehouse topological data.

### 4. Audit & Event Sourcing Service
- **Responsibility**: Tracks every historical movement of stock for accounting and debugging.
- **Data Model**: Owns `stock_movements`.
- **Integration**: Consumes `StockLevelChanged` events from Kafka/RabbitMQ to append to the log asynchronously (improves latency of the core Inventory Service).
- **Tech**: Could use ClickHouse or TimescaleDB for massive analytical queries and CSV exporting over time.

## Communication Patterns
- **Synchronous**: API Gateway -> Inventory Service (for real-time reservation requests).
- **Asynchronous**: Inventory Service -> Message Broker (Kafka/Redis Streams) -> Audit Service (for saving logs).

## Migration Path from Monolith
1. Inside the Hono API, create separate sub-routers (`/api/catalog`, `/api/inventory`).
2. Give each domain its own separate API routes and Drizzle schema files.
3. Break database out into multiple schemas or distinct databases.
4. Deploy the routers as separate Hono instances (e.g., separate Cloudflare Workers or Docker containers).
