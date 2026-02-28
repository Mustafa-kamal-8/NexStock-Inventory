import React from 'react';
import { LayoutDashboard, Package, History, AlertCircle, Activity, Box, Building2 } from 'lucide-react';

interface SidebarProps {
    activeTab: 'overview' | 'inventory' | 'history' | 'products' | 'warehouses';
    setActiveTab: (tab: 'overview' | 'inventory' | 'history' | 'products' | 'warehouses') => void;
    fetchProducts: () => void;
    fetchWarehouses: () => void;
    fetchAuditLogs: () => void;
    inventory: any[];
    alerts: { id: number, message: string }[];
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, fetchProducts, fetchWarehouses, fetchAuditLogs, inventory, alerts }) => {
    return (
        <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col">
            <div className="h-16 flex items-center px-6 border-b border-slate-800 shrink-0">
                <Activity className="h-6 w-6 text-indigo-400 mr-2" />
                <h1 className="text-lg font-bold text-white tracking-tight">NexStock</h1>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'overview' ? 'bg-indigo-600/10 text-indigo-400' : 'hover:bg-slate-800 hover:text-white'}`}
                >
                    <LayoutDashboard className="h-5 w-5 mr-3" /> Overview
                </button>
                <button
                    onClick={() => setActiveTab('inventory')}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'inventory' ? 'bg-indigo-600/10 text-indigo-400' : 'hover:bg-slate-800 hover:text-white'}`}
                >
                    <Package className="h-5 w-5 mr-3" /> Inventory
                </button>
                <button
                    onClick={() => { setActiveTab('products'); fetchProducts(); }}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'products' ? 'bg-indigo-600/10 text-indigo-400' : 'hover:bg-slate-800 hover:text-white'}`}
                >
                    <Box className="h-5 w-5 mr-3" /> Products
                </button>
                <button
                    onClick={() => { setActiveTab('warehouses'); fetchWarehouses(); }}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'warehouses' ? 'bg-indigo-600/10 text-indigo-400' : 'hover:bg-slate-800 hover:text-white'}`}
                >
                    <Building2 className="h-5 w-5 mr-3" /> Warehouses
                </button>
                <button
                    onClick={() => { setActiveTab('history'); fetchAuditLogs(); }}
                    className={`w-full flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-colors ${activeTab === 'history' ? 'bg-indigo-600/10 text-indigo-400' : 'hover:bg-slate-800 hover:text-white'}`}
                >
                    <History className="h-5 w-5 mr-3" /> Movement Logs
                </button>
            </nav>

            <div className="p-4 border-t border-slate-800">
                <div className="bg-slate-800/50 rounded-xl p-4 flex flex-col space-y-3">
                    <div className="flex items-start space-x-3">
                        <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                            <h4 className="text-sm font-medium text-white">System Alerts</h4>
                            <p className="text-xs text-slate-400 mt-1">
                                {inventory.filter(i => i.availableQuantity < 10).length} low stock items require attention.
                            </p>
                        </div>
                    </div>
                    {alerts.length > 0 && (
                        <div className="text-xs bg-red-500/10 text-red-400 p-2 rounded border border-red-500/20">
                            {alerts[0].message}
                        </div>
                    )}
                </div>
            </div>
        </aside>
    );
};
