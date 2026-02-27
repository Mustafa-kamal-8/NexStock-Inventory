# Entity Relationship Diagram (ERD) & Database Schema

## Diagram

```mermaid
erDiagram
    WAREHOUSE {
        uuid id PK
        string name
        string location
        boolean is_active
        timestamp created_at
    }

    PRODUCT {
        uuid id PK
        string sku UK
        string name
        text description
        timestamp created_at
    }

    INVENTORY {
        uuid id PK
        uuid product_id FK
        uuid warehouse_id FK
        integer total_quantity
        integer reserved_quantity
        integer available_quantity "Computed: total - reserved"
        timestamp updated_at
    }

    STOCK_MOVEMENT {
        uuid id PK
        uuid product_id FK
        uuid from_warehouse_id FK
        uuid to_warehouse_id FK
        integer quantity
        string movement_type "Enum: IN, OUT, TRANSFER, ADJUSTMENT, RESERVATION, RELEASE"
        string status "Enum: PENDING, COMPLETED, FAILED"
        string reference_id "e.g., Order ID"
        uuid user_id "Who initiated"
        timestamp created_at
    }

    PRODUCT ||--o{ INVENTORY : "has stock in"
    WAREHOUSE ||--o{ INVENTORY : "stores"
    PRODUCT ||--o{ STOCK_MOVEMENT : "tracked by"
    WAREHOUSE ||--o{ STOCK_MOVEMENT : "source"
    WAREHOUSE ||--o{ STOCK_MOVEMENT : "destination"
```

## Tables Details

### 1. `products`
Stores immutable or slowly changing product metadata.
- `id` (UUID, Primary Key)
- `sku` (VARCHAR, Unique, Indexed)
- `name` (VARCHAR)
- `created_at` (TIMESTAMP)

### 2. `warehouses`
Physical locations where inventory is stored.
- `id` (UUID, Primary Key)
- `name` (VARCHAR)
- `location` (VARCHAR)

### 3. `inventory`
The aggregate state of stock. Queries here must be fast and transactional lock-safe.
- `id` (UUID, Primary Key)
- `product_id` (UUID, Foreign Key) -> `products(id)`
- `warehouse_id` (UUID, Foreign Key) -> `warehouses(id)`
- `total_quantity` (INT, Default 0) - Physical stock in warehouse.
- `reserved_quantity` (INT, Default 0) - Stock reserved for orders not yet shipped.
*Constraint: `total_quantity >= 0` and `reserved_quantity >= 0` and `reserved_quantity <= total_quantity`.*
*(Unique Constraint on `product_id` + `warehouse_id`)*

### 4. `stock_movements` (Audit Log)
An immutable append-only table to track *every* change to inventory.
- `id` (UUID, Primary Key)
- `product_id` (UUID)
- `from_warehouse_id` (UUID, Nullable)
- `to_warehouse_id` (UUID, Nullable)
- `quantity` (INT)
- `movement_type` (VARCHAR: e.g., 'ADD', 'REMOVE', 'RESERVE', 'TRANSFER')
- `reference_id` (VARCHAR) - Can be order ID or manual adjustment note.
- `created_at` (TIMESTAMP)

## Concurrency Note
When modifying `inventory`, the DB query will look similar to:
```sql
UPDATE inventory 
SET reserved_quantity = reserved_quantity + ?, updated_at = NOW() 
WHERE product_id = ? AND warehouse_id = ? 
  AND (total_quantity - reserved_quantity) >= ? 
RETURNING *;
```
If the query returns 0 rows, it means insufficient stock or concurrent depletion, preventing overselling.
