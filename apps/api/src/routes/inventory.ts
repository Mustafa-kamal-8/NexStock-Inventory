import { Hono } from 'hono';
import { db, schema } from '@inventory/database';
import { eq, and, or, ilike, sql } from 'drizzle-orm';
import { notifyInventoryChange } from '../sse';

export const inventoryRouter = new Hono();

// Get all inventory, optionally filtered by warehouse
inventoryRouter.get('/', async (c) => {
    const warehouseId = c.req.query('warehouseId');
    const search = c.req.query('search');

    try {
        let query = db.select({
            id: schema.inventory.id,
            productId: schema.inventory.productId,
            productName: schema.products.name,
            sku: schema.products.sku,
            warehouseId: schema.inventory.warehouseId,
            warehouseName: schema.warehouses.name,
            totalQuantity: schema.inventory.totalQuantity,
            reservedQuantity: schema.inventory.reservedQuantity,
            availableQuantity: sql<number>`${schema.inventory.totalQuantity} - ${schema.inventory.reservedQuantity}`.as('available_quantity'),
            updatedAt: schema.inventory.updatedAt
        })
            .from(schema.inventory)
            .leftJoin(schema.products, eq(schema.inventory.productId, schema.products.id))
            .leftJoin(schema.warehouses, eq(schema.inventory.warehouseId, schema.warehouses.id));

        const conditions = [];
        if (warehouseId) {
            conditions.push(eq(schema.inventory.warehouseId, warehouseId));
        }
        if (search) {
            conditions.push(
                or(
                    ilike(schema.products.name, `%${search}%`),
                    ilike(schema.products.sku, `%${search}%`),
                    ilike(schema.warehouses.name, `%${search}%`)
                )
            );
        }

        if (conditions.length > 0) {
            query.where(and(...conditions));
        }

        const items = await query;
        return c.json({ success: true, data: items });
    } catch (err: any) {
        return c.json({ success: false, error: err.message }, 500);
    }
});

// Adjust Stock (Manual)
inventoryRouter.post('/adjust', async (c) => {
    const body = await c.req.json();
    const { warehouseId, productId, quantityChange, reason } = body;

    if (!warehouseId || !productId || quantityChange === undefined) {
        return c.json({ success: false, error: "Missing fields" }, 400);
    }

    try {
        const result = await db.transaction(async (tx: any) => {
            // 1. Get current inventory with Row-Level Lock
            const [currentInv] = await tx.select()
                .from(schema.inventory)
                .where(
                    and(
                        eq(schema.inventory.warehouseId, warehouseId),
                        eq(schema.inventory.productId, productId)
                    )
                )
                // Pessimistic locking to prevent race conditions during updates
                .for('update');

            if (!currentInv) {
                // If it doesn't exist and change is positive, we create it
                if (quantityChange < 0) {
                    throw new Error("Cannot decrease stock for non-existent inventory.");
                }

                const [newInv] = await tx.insert(schema.inventory).values({
                    warehouseId,
                    productId,
                    totalQuantity: quantityChange,
                    reservedQuantity: 0
                }).returning();

                // Audit Log
                await tx.insert(schema.stockMovements).values({
                    productId,
                    toWarehouseId: warehouseId,
                    quantity: quantityChange,
                    movementType: 'ADD',
                    referenceId: reason || 'Initial Stock'
                });

                return newInv;
            }

            // Check for negative available stock
            const newTotal = currentInv.totalQuantity + quantityChange;
            if (newTotal - currentInv.reservedQuantity < 0) {
                throw new Error("Insufficient available stock for this reduction.");
            }

            // 2. Update Inventory
            const [updated] = await tx.update(schema.inventory)
                .set({
                    totalQuantity: sql`${schema.inventory.totalQuantity} + ${quantityChange}`,
                    updatedAt: new Date()
                })
                .where(eq(schema.inventory.id, currentInv.id))
                .returning();

            // 3. Insert Audit Log
            await tx.insert(schema.stockMovements).values({
                productId,
                fromWarehouseId: quantityChange < 0 ? warehouseId : null,
                toWarehouseId: quantityChange > 0 ? warehouseId : null,
                quantity: Math.abs(quantityChange),
                movementType: quantityChange > 0 ? 'ADD' : 'REMOVE',
                referenceId: reason || 'Manual Adjustment'
            });

            return updated;
        });

        notifyInventoryChange({ type: 'ADJUST', data: result });
        return c.json({ success: true, data: result });
    } catch (err: any) {
        return c.json({ success: false, error: err.message }, 400);
    }
});

// Reserve Stock (Optimistic/Pessimistic)
inventoryRouter.post('/reserve', async (c) => {
    const body = await c.req.json();
    const { orderId, items } = body; // items: [{productId, warehouseId, quantity}]

    try {
        const result = await db.transaction(async (tx: any) => {
            const updates = [];
            for (const item of items) {
                const { productId, warehouseId, quantity } = item;

                // Get and lock row
                const [inv] = await tx.select().from(schema.inventory)
                    .where(and(eq(schema.inventory.productId, productId), eq(schema.inventory.warehouseId, warehouseId)))
                    .for('update');

                if (!inv) throw new Error(`Inventory not found for Product ${productId}`);
                if (inv.totalQuantity - inv.reservedQuantity < quantity) {
                    throw new Error(`Insufficient stock for Product ${productId}`);
                }

                // Reserve
                const [updated] = await tx.update(schema.inventory)
                    .set({ reservedQuantity: sql`${schema.inventory.reservedQuantity} + ${quantity}` })
                    .where(eq(schema.inventory.id, inv.id))
                    .returning();

                // Log
                await tx.insert(schema.stockMovements).values({
                    productId,
                    fromWarehouseId: warehouseId,
                    quantity,
                    movementType: 'RESERVE',
                    referenceId: orderId
                });

                updates.push(updated);
            }
            return updates;
        });

        notifyInventoryChange({ type: 'RESERVE', data: result });
        return c.json({ success: true, data: result });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

// Transfer Stock
inventoryRouter.post('/transfer', async (c) => {
    const body = await c.req.json();
    const { fromWarehouseId, toWarehouseId, productId, quantity } = body;

    try {
        const result = await db.transaction(async (tx: any) => {
            // Source Inv Lock
            const [source] = await tx.select().from(schema.inventory)
                .where(and(eq(schema.inventory.productId, productId), eq(schema.inventory.warehouseId, fromWarehouseId)))
                .for('update');
            if (!source || (source.totalQuantity - source.reservedQuantity < quantity)) {
                throw new Error("Insufficient stock in source warehouse");
            }

            // Dest Inv Lock
            let [dest] = await tx.select().from(schema.inventory)
                .where(and(eq(schema.inventory.productId, productId), eq(schema.inventory.warehouseId, toWarehouseId)))
                .for('update');

            if (!dest) {
                // Create dest entry if missing
                [dest] = await tx.insert(schema.inventory).values({
                    warehouseId: toWarehouseId,
                    productId,
                    totalQuantity: 0,
                    reservedQuantity: 0
                }).returning();
            }

            // Execute transfer
            await tx.update(schema.inventory)
                .set({ totalQuantity: sql`${schema.inventory.totalQuantity} - ${quantity}` })
                .where(eq(schema.inventory.id, source.id));

            const [updatedDest] = await tx.update(schema.inventory)
                .set({ totalQuantity: sql`${schema.inventory.totalQuantity} + ${quantity}` })
                .where(eq(schema.inventory.id, dest.id))
                .returning();

            // Log movement
            await tx.insert(schema.stockMovements).values({
                productId,
                fromWarehouseId,
                toWarehouseId,
                quantity,
                movementType: 'TRANSFER',
                referenceId: 'Manual Transfer'
            });

            return updatedDest;
        });

        notifyInventoryChange({ type: 'TRANSFER', data: result });
        return c.json({ success: true, data: result });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

// Upload CSV Bulk Adjustments
inventoryRouter.post('/upload', async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'] as File;
        if (!file) throw new Error("No file uploaded");

        const text = await file.text();
        const lines = text.split('\n');

        let successCount = 0;
        let errors = [];

        for (const row of lines) {
            if (!row.trim() || row.startsWith('SKU')) continue; // skip empty and header

            try {
                // Expected format: SKU,WarehouseName,TotalQuantity,ReservedQuantity,Reason
                const cols = row.split(',').map(s => s.replace(/(^["']|["']$)/g, '').trim());
                const sku = cols[0];
                const warehouseName = cols[1];
                const totalQtyRaw = cols[2];
                const reservedQtyRaw = cols[3];
                const reason = cols.length > 4 ? cols.slice(4).join(',') : '';

                if (!sku || !warehouseName || !totalQtyRaw || !reservedQtyRaw) throw new Error(`Invalid row format: ${row}`);

                const newTotal = parseInt(totalQtyRaw);
                const newReserved = parseInt(reservedQtyRaw);
                if (isNaN(newTotal) || isNaN(newReserved)) throw new Error(`Invalid quantities in row: ${row}`);
                if (newReserved > newTotal) throw new Error(`Reserved cannot be greater than Total for SKU: ${sku}`);
                if (newTotal < 0 || newReserved < 0) throw new Error(`Negative quantities not allowed: ${row}`);

                const result = await db.transaction(async (tx: any) => {
                    // Find Product
                    const [product] = await tx.select().from(schema.products).where(eq(schema.products.sku, sku));
                    if (!product) throw new Error(`Product SKU not found: ${sku}`);

                    // Find Warehouse
                    const [warehouse] = await tx.select().from(schema.warehouses).where(eq(schema.warehouses.name, warehouseName));
                    if (!warehouse) throw new Error(`Warehouse not found: ${warehouseName}`);

                    const [currentInv] = await tx.select().from(schema.inventory).where(
                        and(eq(schema.inventory.warehouseId, warehouse.id), eq(schema.inventory.productId, product.id))
                    ).for('update');

                    let movedInv;
                    if (!currentInv) {
                        [movedInv] = await tx.insert(schema.inventory).values({
                            warehouseId: warehouse.id,
                            productId: product.id,
                            totalQuantity: newTotal,
                            reservedQuantity: newReserved
                        }).returning();

                        if (newTotal > 0) {
                            await tx.insert(schema.stockMovements).values({
                                productId: product.id,
                                toWarehouseId: warehouse.id,
                                quantity: newTotal,
                                movementType: 'ADD',
                                referenceId: reason || 'Initial Stock Upload'
                            });
                        }
                        if (newReserved > 0) {
                            await tx.insert(schema.stockMovements).values({
                                productId: product.id,
                                fromWarehouseId: warehouse.id,
                                quantity: newReserved,
                                movementType: 'RESERVE',
                                referenceId: reason || 'Initial Reserved Stock'
                            });
                        }
                    } else {
                        const diffTotal = newTotal - currentInv.totalQuantity;
                        const diffReserved = newReserved - currentInv.reservedQuantity;

                        if (diffTotal === 0 && diffReserved === 0) return currentInv;

                        [movedInv] = await tx.update(schema.inventory)
                            .set({ totalQuantity: newTotal, reservedQuantity: newReserved, updatedAt: new Date() })
                            .where(eq(schema.inventory.id, currentInv.id))
                            .returning();

                        if (diffTotal !== 0) {
                            await tx.insert(schema.stockMovements).values({
                                productId: product.id,
                                toWarehouseId: diffTotal > 0 ? warehouse.id : null,
                                fromWarehouseId: diffTotal < 0 ? warehouse.id : null,
                                quantity: Math.abs(diffTotal),
                                movementType: diffTotal > 0 ? 'ADD' : 'REMOVE',
                                referenceId: reason || 'CSV Sync Total Adjust'
                            });
                        }

                        if (diffReserved !== 0) {
                            await tx.insert(schema.stockMovements).values({
                                productId: product.id,
                                fromWarehouseId: warehouse.id,
                                quantity: Math.abs(diffReserved),
                                movementType: diffReserved > 0 ? 'RESERVE' : 'UNRESERVE',
                                referenceId: reason || 'CSV Sync Reserve Adjust'
                            });
                        }
                    }

                    return movedInv; // Must return something
                });
                successCount++;
            } catch (err: any) {
                errors.push({ row, error: err.message });
            }
        }

        notifyInventoryChange({ type: 'UPLOAD_SYNC', data: { rows: successCount } });
        return c.json({ success: true, message: `Processed ${successCount} entries.`, errors });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

