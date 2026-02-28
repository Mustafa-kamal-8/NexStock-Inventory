import React from 'react';
import { X } from 'lucide-react';
import { AsyncSelect } from './AsyncSelect';

interface EntityModalProps {
    isModalOpen: boolean;
    modalType: 'product' | 'warehouse' | 'transfer';
    editingItem: any;
    handleSaveEntity: (e: React.FormEvent) => void;
    closeModal: () => void;
}

export const EntityModal: React.FC<EntityModalProps> = ({
    isModalOpen, modalType, editingItem, handleSaveEntity, closeModal
}) => {
    if (!isModalOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 capitalize">
                        {modalType === 'transfer' ? 'Transfer Stock' : (editingItem ? `Edit ${modalType}` : `Add ${modalType}`)}
                    </h3>
                    <button type="button" onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleSaveEntity} className="p-6 space-y-4">
                    {modalType === 'product' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
                                <input required name="sku" defaultValue={editingItem?.sku} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input required name="name" defaultValue={editingItem?.name} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea name="description" defaultValue={editingItem?.description} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" rows={3}></textarea>
                            </div>
                        </>
                    )}
                    {modalType === 'warehouse' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input required name="name" defaultValue={editingItem?.name} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                                <input required name="location" defaultValue={editingItem?.location} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                            </div>
                        </>
                    )}
                    {modalType === 'transfer' && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
                                <AsyncSelect name="productId" endpoint="products" placeholder="Search by SKU or Name..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">From Warehouse</label>
                                <AsyncSelect name="fromWarehouseId" endpoint="warehouses" placeholder="Search Warehouse..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">To Warehouse</label>
                                <AsyncSelect name="toWarehouseId" endpoint="warehouses" placeholder="Search Warehouse..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity to Move</label>
                                <input required type="number" min="1" name="quantity" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                            </div>
                        </>
                    )}
                    <div className="pt-4 flex justify-end space-x-3">
                        <button type="button" onClick={closeModal} className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition">Cancel</button>
                        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition shadow-sm">
                            {modalType === 'transfer' ? 'Execute Transfer' : `Save ${modalType}`}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
