import { z } from "zod";

export const ProductSchema = z.object({
    id: z.string().uuid().optional(),
    sku: z.string().min(3),
    name: z.string().min(1),
    description: z.string().optional(),
});

export const WarehouseSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1),
    location: z.string().min(1),
    isActive: z.boolean().default(true),
});

export const StockAdjustmentSchema = z.object({
    warehouseId: z.string().uuid(),
    productId: z.string().uuid(),
    quantityChange: z.number().int(),
    reason: z.string().optional(),
});

export const StockTransferSchema = z.object({
    fromWarehouseId: z.string().uuid(),
    toWarehouseId: z.string().uuid(),
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    reason: z.string().optional(),
});

export const StockReserveSchema = z.object({
    orderId: z.string(),
    items: z.array(z.object({
        productId: z.string().uuid(),
        warehouseId: z.string().uuid(),
        quantity: z.number().int().positive(),
    }))
});
