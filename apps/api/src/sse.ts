// Helper file for Real-Time SSE Updates
import { EventEmitter } from 'events';

export const inventoryEvents = new EventEmitter();

export const notifyInventoryChange = (payload: any) => {
    inventoryEvents.emit('change', payload);
};
