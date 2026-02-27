import { pgTable, uuid, varchar, text, timestamp, integer, boolean, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const products = pgTable('products', {
    id: uuid('id').defaultRandom().primaryKey(),
    sku: varchar('sku', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const warehouses = pgTable('warehouses', {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 255 }).notNull(),
    location: varchar('location', { length: 255 }).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const inventory = pgTable('inventory', {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id').notNull().references(() => products.id),
    warehouseId: uuid('warehouse_id').notNull().references(() => warehouses.id),
    totalQuantity: integer('total_quantity').default(0).notNull(),
    reservedQuantity: integer('reserved_quantity').default(0).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => {
    return {
        // Prevent multiple inventory records for the same product in the same warehouse
        productWarehouseIdx: uniqueIndex('product_warehouse_idx').on(table.productId, table.warehouseId),
    };
});

// Audit log
export const stockMovements = pgTable('stock_movements', {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id').notNull().references(() => products.id),
    fromWarehouseId: uuid('from_warehouse_id').references(() => warehouses.id),
    toWarehouseId: uuid('to_warehouse_id').references(() => warehouses.id),
    quantity: integer('quantity').notNull(),
    movementType: varchar('movement_type', { length: 50 }).notNull(), // ADD, REMOVE, TRANSFER, RESERVE, RELEASE
    status: varchar('status', { length: 50 }).default('COMPLETED').notNull(),
    referenceId: varchar('reference_id', { length: 255 }), // Order ID or adjustment note
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const productsRelations = relations(products, ({ many }) => ({
    inventory: many(inventory),
    movements: many(stockMovements),
}));

export const warehousesRelations = relations(warehouses, ({ many }) => ({
    inventory: many(inventory),
    movementsFrom: many(stockMovements, { relationName: 'fromWarehouse' }),
    movementsTo: many(stockMovements, { relationName: 'toWarehouse' }),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
    product: one(products, {
        fields: [inventory.productId],
        references: [products.id],
    }),
    warehouse: one(warehouses, {
        fields: [inventory.warehouseId],
        references: [warehouses.id],
    }),
}));
