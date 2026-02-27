import { eq, ilike, or } from 'drizzle-orm';
import { Hono } from 'hono';
import { db, schema } from '@inventory/database';

export const productsRouter = new Hono();

productsRouter.get('/', async (c) => {
    const search = c.req.query('search');
    let query = db.select().from(schema.products);

    if (search) {
        query.where(
            or(
                ilike(schema.products.name, `%${search}%`),
                ilike(schema.products.sku, `%${search}%`),
                ilike(schema.products.description, `%${search}%`)
            )
        );
    }

    const prods = await query.orderBy(schema.products.createdAt);
    return c.json({ success: true, data: prods });
});

productsRouter.post('/', async (c) => {
    const body = await c.req.json();
    try {
        const [newProd] = await db.insert(schema.products).values({
            sku: body.sku,
            name: body.name,
            description: body.description
        }).returning();
        return c.json({ success: true, data: newProd });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

productsRouter.put('/:id', async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json();
    try {
        const [updatedProd] = await db.update(schema.products)
            .set({
                sku: body.sku,
                name: body.name,
                description: body.description,
            })
            .where(eq(schema.products.id, id))
            .returning();

        if (!updatedProd) {
            return c.json({ success: false, error: 'Product not found' }, 404);
        }
        return c.json({ success: true, data: updatedProd });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});

productsRouter.delete('/:id', async (c) => {
    const id = c.req.param('id');
    try {
        const [deletedProd] = await db.delete(schema.products)
            .where(eq(schema.products.id, id))
            .returning();

        if (!deletedProd) {
            return c.json({ success: false, error: 'Product not found' }, 404);
        }
        return c.json({ success: true, data: deletedProd });
    } catch (e: any) {
        return c.json({ success: false, error: e.message }, 400);
    }
});
