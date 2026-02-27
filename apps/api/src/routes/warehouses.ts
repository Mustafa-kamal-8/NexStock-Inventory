import { eq, ilike, or } from 'drizzle-orm';
import { Hono } from 'hono';
import { db, schema } from '@inventory/database';

export const warehousesRouter = new Hono();

warehousesRouter.get('/', async (c) => {
    const search = c.req.query('search');
    let query = db.select().from(schema.warehouses);

    if (search) {
        query.where(
            or(
                ilike(schema.warehouses.name, `%${search}%`),
                ilike(schema.warehouses.location, `%${search}%`)
            )
        );
    }

    const w = await query.orderBy(schema.warehouses.createdAt);
    return c.json({ success: true, data: w });
});

warehousesRouter.post('/', async (c) => {
    const body = await c.req.json();
    try {
        const [newW] = await db.insert(schema.warehouses).values({
            name: body.name,
            location: body.location
        }).returning();
        return c.json({ success: true, data: newW });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

warehousesRouter.put('/:id', async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json();
    try {
        const [updatedW] = await db.update(schema.warehouses)
            .set({
                name: body.name,
                location: body.location,
            })
            .where(eq(schema.warehouses.id, id))
            .returning();

        if (!updatedW) {
            return c.json({ success: false, error: 'Warehouse not found' }, 404);
        }
        return c.json({ success: true, data: updatedW });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

warehousesRouter.delete('/:id', async (c) => {
    const id = c.req.param('id');
    try {
        const [deletedW] = await db.delete(schema.warehouses)
            .where(eq(schema.warehouses.id, id))
            .returning();

        if (!deletedW) {
            return c.json({ success: false, error: 'Warehouse not found' }, 404);
        }
        return c.json({ success: true, data: deletedW });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});
