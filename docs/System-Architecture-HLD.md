# High Level Design (HLD) - Scalable Inventory Management System

## Overview
The Scalable Inventory Management System is designed to handle large-scale warehouse operations, supporting real-time inventory tracking, concurrency controls to prevent overselling, and tracking of detailed audit logs for all stock movements.

## Architecture Pattern
We will use a **Microservices-oriented architecture** (or highly modular monolith initially, scaling out to microservices) depending on deployment capabilities. Since the tech stack includes Hono, we can leverage Cloudflare Workers or serverless Node.js deployments to achieve instant horizontal scaling.

### Core Components
1. **API Gateway / Edge Router**: Routes requests to appropriate services, handles JWT authentication, and rate-limiting.
2. **Inventory Service**: Manages stock levels, reservations, stock adjustments, and transfers. This is the core transactional service.
3. **Product Catalog Service**: Manages SKUs, product metadata, categories, etc.
4. **Audit & Reporting Service**: Asynchronously consumes stock movement events to maintain an immutable audit log, and powers CSV exports.
5. **Real-Time Notification Service (WebSocket/SSE)**: Pushes live inventory updates to the Web Admin Dashboard.

## Data Flow
- **Stock Reservation (Checkout flow)**:
  1. Client sends reservation request for a SKU.
  2. Inventory Service begins a Postgres database transaction.
  3. Checks `available_quantity` (Quantity - Reserved Quantity).
  4. If sufficient, increments `reserved_quantity`.
  5. Commits transaction and emits a `StockReserved` event via Redis Pub/Sub or Kafka.
  6. Notification Service pushes updates to Admin Dashboard.

## Concurrency Handling Strategy
To prevent overselling and negative stock, we rely on **Optimistic Concurrency Control (OCC)** or **Pessimistic Locking (`SELECT ... FOR UPDATE`)** at the database level using Postgres. Given high throughput, row-level locks on the `inventory` table for a specific `product_id` and `warehouse_id` will ensure atomic updates during reservation and release.

## Tech Stack Mapping
- **Backend API**: Hono (Typescript) for blazingly fast edge or Node.js execution.
- **Database**: PostgreSQL (Relational integrity is crucial for inventory).
- **ORM**: Drizzle ORM for type-safe SQL queries.
- **Real-time**: SSE (Server-Sent Events) via Hono for Dashboard updates.
- **Frontend Admin**: React + TailwindCSS.
- **Mobile Warehouse App**: React Native.
