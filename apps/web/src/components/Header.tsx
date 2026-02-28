import React from 'react';
import { Search, Download, UploadCloud, Activity, Plus } from 'lucide-react';

interface HeaderProps {
    activeTab: 'overview' | 'inventory' | 'history' | 'products' | 'warehouses';
    search: string;
    setSearch: (search: string) => void;
    fileInputRef: React.RefObject<HTMLInputElement>;
    handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    downloadTemplate: () => void;
    exportCSV: () => void;
    openModal: (type: 'product' | 'warehouse' | 'transfer', item?: any) => void;
}

export const Header: React.FC<HeaderProps> = ({
    activeTab, search, setSearch, fileInputRef, handleFileUpload, downloadTemplate, exportCSV, openModal
}) => {
    return (
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 shrink-0">
            <h2 className="text-xl font-bold text-gray-800 capitalize transition-all whitespace-nowrap">
                {activeTab.replace('-', ' ')}
            </h2>

            {activeTab !== 'overview' && (
                <div className="flex-1 max-w-md mx-6 relative">
                    <Search className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder={`Search ${activeTab.replace('-', ' ')}...`}
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm text-gray-900 bg-gray-50/50 transition shadow-sm"
                    />
                </div>
            )}

            <div className="flex items-center space-x-4">
                {activeTab === 'inventory' && (
                    <div className="flex items-center space-x-2 relative">
                        <input
                            type="file"
                            accept=".csv"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={handleFileUpload}
                        />
                        <button onClick={downloadTemplate} className="flex items-center px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition shadow-sm">
                            <Download className="h-4 w-4 mr-2" /> Template
                        </button>
                        <button onClick={() => fileInputRef.current?.click()} className="flex items-center px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-lg text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition shadow-sm">
                            <UploadCloud className="h-4 w-4 mr-2" /> Upload CSV
                        </button>
                        <button onClick={() => openModal('transfer')} className="flex items-center px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg text-sm font-medium text-amber-700 hover:bg-amber-100 transition shadow-sm">
                            <Activity className="h-4 w-4 mr-2" /> Transfer Stock
                        </button>
                        <button onClick={exportCSV} className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition shadow-sm">
                            <Download className="h-4 w-4 mr-2" /> Export CSV
                        </button>
                    </div>
                )}
                {activeTab === 'products' && (
                    <button onClick={() => openModal('product')} className="flex items-center px-4 py-2 bg-indigo-600 rounded-lg text-sm font-medium text-white hover:bg-indigo-700 transition shadow-sm">
                        <Plus className="h-4 w-4 mr-2" /> Add Product
                    </button>
                )}
                {activeTab === 'warehouses' && (
                    <button onClick={() => openModal('warehouse')} className="flex items-center px-4 py-2 bg-indigo-600 rounded-lg text-sm font-medium text-white hover:bg-indigo-700 transition shadow-sm">
                        <Plus className="h-4 w-4 mr-2" /> Add Warehouse
                    </button>
                )}
                <div className="h-9 w-9 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center font-bold text-sm ring-2 ring-white">
                    AD
                </div>
            </div>
        </header>
    );
};
