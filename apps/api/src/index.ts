import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import * as dotenv from 'dotenv'
import { inventoryEvents } from './sse'
import { inventoryRouter } from './routes/inventory'
import { productsRouter } from './routes/products'
import { warehousesRouter } from './routes/warehouses'
import { auditLogsRouter } from './routes/auditLogs'

dotenv.config()

const app = new Hono()

app.use('*', cors())

app.route('/api/inventory', inventoryRouter);
app.route('/api/products', productsRouter);
app.route('/api/warehouses', warehousesRouter);
app.route('/api/audit-logs', auditLogsRouter);

// SSE Endpoint for real-time dashboard updates
app.get('/api/events', (c) => {
    const stream = new ReadableStream({
        start(controller) {
            // Send initial headers/ping
            controller.enqueue('data: connected\n\n');

            const onUpdate = (data: any) => {
                controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
            };

            inventoryEvents.on('change', onUpdate);

            // Clean up when connection closes
            c.req.raw.signal.addEventListener('abort', () => {
                inventoryEvents.off('change', onUpdate);
                controller.close();
            });
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        }
    });
});

app.get('/', (c) => {
    return c.text('Inventory API Running')
})

const port = process.env.PORT ? parseInt(process.env.PORT) : 8000
console.log(`Server is running on port ${port}`)

serve({
    fetch: app.fetch,
    port
})
