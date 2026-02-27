import { Hono } from 'hono';
import { db, schema } from '@inventory/database';
import { desc, ilike, or } from 'drizzle-orm';

export const auditLogsRouter = new Hono();

auditLogsRouter.get('/', async (c) => {
    const search = c.req.query('search');
    try {
        let query = db.select()
            .from(schema.stockMovements);

        if (search) {
            query.where(
                or(
                    ilike(schema.stockMovements.movementType, `%${search}%`),
                    ilike(schema.stockMovements.referenceId, `%${search}%`)
                )
            );
        }

        const logs = await query.orderBy(desc(schema.stockMovements.createdAt)).limit(100);
        return c.json({ success: true, data: logs });
    } catch (err: any) {
        return c.json({ success: false, error: err.message }, 500);
    }
});
