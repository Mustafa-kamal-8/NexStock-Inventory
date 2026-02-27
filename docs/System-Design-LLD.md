# Low Level Design (LLD)

## Project Structure Overview (Monorepo)

We will use a monorepo setup (e.g., using Turborepo or npm workspaces) for shared types.

```
/practice_inventory
  /apps
    /api                 # Hono backend
    /web                 # React admin dashboard (Vite + TS)
    /mobile              # React Native app (Expo)
  /packages
    /database            # Drizzle ORM schema, migrations, connection
    /shared-types        # Shared DTOs, Zod validators
```

## API Design & Endpoints

### 1. Product Management
- `POST /api/products` - Create a new SKU
- `GET /api/products` - List products with pagination limits

### 2. Inventory Operations
- `GET /api/inventory/:warehouse_id` - Get stock levels (supports ?sku= filter)
- `POST /api/inventory/adjust` - Manual adjustments
  ```json
  {
    "warehouse_id": "uuid",
    "product_id": "uuid",
    "quantity_change": 10,  // Positive or negative
    "reason": "Restock"
  }
  ```
- `POST /api/inventory/transfer` - Move stock between warehouses
  ```json
  {
    "from_warehouse_id": "uuid",
    "to_warehouse_id": "uuid",
    "product_id": "uuid",
    "quantity": 50
  }
  ```

### 3. Order Fulfilment (Reservation)
- `POST /api/inventory/reserve`
  ```json
  {
    "order_id": "ord_123",
    "items": [
      { "product_id": "uuid", "warehouse_id": "uuid", "quantity": 2 }
    ]
  }
  ```
- `POST /api/inventory/release` - Free up reserved stock if order fails/cancels.
- `POST /api/inventory/commit` - Deduct from `total_quantity` and `reserved_quantity` once shipped.

### 4. Real-time Events & Audit
- `GET /api/events/inventory` (SSE Endpoint) - Emits server-sent events to connected admin clients.
- `GET /api/audit-logs` - View `stock_movements` table with pagination.
- `GET /api/audit-logs/export` - Triggers a streaming CSV response.

## Real-Time Push Mechanism
When Drizzle performs a successful mutation on the `inventory` table, a side effect is triggered:
```typescript
import { EventEmitter } from 'events';
export const inventoryEvents = new EventEmitter();

// After successful DB update:
inventoryEvents.emit('stock_updated', { warehouseId, productId, newAvailableQuantity });
```
The SSE endpoint simply listens to `inventoryEvents` and pushes patches down to the React dashboard.

## Concurrency Execution Flow
1. **Drizzle Transaction**: Use `db.transaction(async (tx) => { ... })`.
2. **Locking**: Row lock `FOR UPDATE` on `inventory` row. Check stock logic.
3. **Audit**: Insert record into `stock_movements` within the SAME transaction.
4. If everything passes, commit (`tx`). If an error throws, `tx` rolls back automatically in Drizzle.
