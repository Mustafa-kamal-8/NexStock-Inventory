import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';

interface ProductsTabProps {
    products: any[];
    openModal: (type: 'product' | 'warehouse' | 'transfer', item?: any) => void;
    handleDeleteEntity: (type: 'product' | 'warehouse', id: string) => void;
}

export const ProductsTab: React.FC<ProductsTabProps> = ({ products, openModal, handleDeleteEntity }) => {
    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                    <thead className="bg-gray-50/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-100">
                        <tr>
                            <th className="px-6 py-4">ID (Primary Key)</th>
                            <th className="px-6 py-4">SKU</th>
                            <th className="px-6 py-4">Name</th>
                            <th className="px-6 py-4">Description</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {products.length === 0 ? (
                            <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No products found. Add some!</td></tr>
                        ) : (
                            products.map((item, i) => (
                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-4 font-mono text-xs text-indigo-600 bg-indigo-50/50">{item.id}</td>
                                    <td className="px-6 py-4 font-medium text-gray-900">{item.sku}</td>
                                    <td className="px-6 py-4">{item.name}</td>
                                    <td className="px-6 py-4 text-gray-500 truncate max-w-xs">{item.description}</td>
                                    <td className="px-6 py-4 text-right space-x-3">
                                        <button onClick={() => openModal('product', item)} className="text-indigo-600 hover:text-indigo-900"><Edit2 className="h-4 w-4 inline" /></button>
                                        <button onClick={() => handleDeleteEntity('product', item.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-4 w-4 inline" /></button>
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
