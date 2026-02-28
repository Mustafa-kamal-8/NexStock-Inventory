import React from 'react';
import { Package, Activity, AlertCircle } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

interface OverviewTabProps {
    inventory: any[];
    inventoryByWarehouse: any[];
    movementsByDate: any[];
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ inventory, inventoryByWarehouse, movementsByDate }) => {
    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center space-x-4">
                    <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center">
                        <Package className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Total SKUs in Inventory</p>
                        <h3 className="text-2xl font-bold text-gray-900">{inventory.length || '--'}</h3>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center space-x-4">
                    <div className="h-12 w-12 rounded-full bg-indigo-50 flex items-center justify-center">
                        <Activity className="h-6 w-6 text-indigo-600" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Total Stock Items</p>
                        <h3 className="text-2xl font-bold text-gray-900">
                            {inventory.reduce((acc, curr) => acc + curr.totalQuantity, 0).toLocaleString()} <span className="text-sm font-normal text-gray-500">qty</span>
                        </h3>
                    </div>
                </div>
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center space-x-4">
                    <div className="h-12 w-12 rounded-full bg-rose-50 flex items-center justify-center">
                        <AlertCircle className="h-6 w-6 text-rose-600" />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">Critical Stock</p>
                        <h3 className="text-2xl font-bold text-gray-900">
                            {inventory.filter(i => i.availableQuantity < 10).length}
                        </h3>
                    </div>
                </div>
            </div>

            {/* Dashboard Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
                {/* Bar Chart: Inventory By Warehouse */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col h-[400px]">
                    <h3 className="text-lg font-bold text-gray-900 mb-6">Stock per Warehouse</h3>
                    <div className="flex-1 w-full h-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={inventoryByWarehouse} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                <RechartsTooltip cursor={{ fill: '#F3F4F6' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Bar dataKey="quantity" fill="#4F46E5" radius={[4, 4, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Area Chart: Movement Volume */}
                <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex flex-col h-[400px]">
                    <h3 className="text-lg font-bold text-gray-900 mb-6">Movement Volume (Last 7 Days)</h3>
                    <div className="flex-1 w-full h-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={movementsByDate} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                                <defs>
                                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6B7280', fontSize: 12 }} />
                                <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                <Area type="monotone" dataKey="volume" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};
