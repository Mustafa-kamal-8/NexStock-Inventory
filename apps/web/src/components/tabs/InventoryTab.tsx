import React from 'react';

interface InventoryTabProps {
    inventory: any[];
}

export const InventoryTab: React.FC<InventoryTabProps> = ({ inventory }) => {
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4">Product / SKU</th>
                            <th className="px-6 py-4">Warehouse</th>
                            <th className="px-6 py-4 text-right">Available</th>
                            <th className="px-6 py-4 text-right">Reserved</th>
                            <th className="px-6 py-4 text-right">Total</th>
                            <th className="px-6 py-4 text-center">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {inventory.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                    No inventory found matching your search.
                                </td>
                            </tr>
                        ) : (
                            inventory.map((item, i) => (
                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <p className="font-medium text-gray-900">{item.productName || 'Unknown Product'}</p>
                                        <p className="text-xs text-gray-400 mt-0.5">{item.sku}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                                            {item.warehouseName || 'Unknown'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-right font-medium text-gray-900">{item.availableQuantity}</td>
                                    <td className="px-6 py-4 text-right text-gray-500">{item.reservedQuantity}</td>
                                    <td className="px-6 py-4 text-right font-medium text-gray-900">{item.totalQuantity}</td>
                                    <td className="px-6 py-4 flex justify-center">
                                        {item.availableQuantity < 10 ? (
                                            <span className="inline-flex items-center px-2 py-1 bg-red-50 text-red-700 text-xs font-medium rounded-full ring-1 ring-inset ring-red-600/10">Low Stock</span>
                                        ) : (
                                            <span className="inline-flex items-center px-2 py-1 bg-green-50 text-green-700 text-xs font-medium rounded-full ring-1 ring-inset ring-green-600/20">In Stock</span>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
