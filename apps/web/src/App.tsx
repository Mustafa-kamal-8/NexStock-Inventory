import React, { useState, useEffect, useRef } from 'react';
import { LayoutDashboard, Package, History, AlertCircle, Download, Search, Activity, UploadCloud, Box, Building2, Edit2, Trash2, Plus, X } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const AsyncSelect = ({ endpoint, placeholder, name }: any) => {
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [options, setOptions] = useState<any[]>([]);
    const [selected, setSelected] = useState<any>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: any) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) setOpen(false);
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        const handler = setTimeout(async () => {
            if (!search.trim()) { setOptions([]); return; }
            try {
                const res = await fetch(`http://localhost:8000/api/${endpoint}?search=${encodeURIComponent(search)}`);
                const json = await res.json();
                if (json.success) setOptions(json.data.slice(0, 10)); // Max 10 results for performant DOM
            } catch (e) { }
        }, 300);
        return () => clearTimeout(handler);
    }, [search, endpoint]);

    return (
        <div className="relative" ref={wrapperRef}>
            {selected ? (
                <div className="flex items-center justify-between w-full px-3 py-2 border border-green-300 bg-green-50 rounded-lg text-sm">
                    <span className="font-medium text-green-800 truncate">{selected.name} {selected.sku ? `(${selected.sku})` : ''}</span>
                    <button type="button" onClick={() => { setSelected(null); setSearch(''); }} className="text-green-600 hover:text-green-800"><X className="h-4 w-4" /></button>
                    <input type="hidden" name={name} value={selected.id} />
                </div>
            ) : (
                <>
                    <input
                        type="text"
                        required
                        placeholder={placeholder}
                        value={search}
                        onChange={e => { setSearch(e.target.value); setOpen(true); }}
                        onFocus={() => { if (search) setOpen(true); }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    {open && options.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                            {options.map(opt => (
                                <div
                                    key={opt.id}
                                    className="px-4 py-2 hover:bg-indigo-50 cursor-pointer border-b border-gray-50 last:border-0"
                                    onClick={() => { setSelected(opt); setOpen(false); }}
                                >
                                    <div className="text-sm font-medium text-gray-900">{opt.name}</div>
                                    {opt.sku && <div className="text-xs text-gray-500">{opt.sku || opt.location}</div>}
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default function App() {
    const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'history' | 'products' | 'warehouses'>('overview');
    const [inventory, setInventory] = useState<any[]>([]);
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [warehouses, setWarehouses] = useState<any[]>([]);

    const [search, setSearch] = useState('');
    const searchRef = useRef('');
    const [alerts, setAlerts] = useState<{ id: number, message: string }[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Modal state for Product/Warehouse Editing
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState<'product' | 'warehouse' | 'transfer'>('product');
    const [editingItem, setEditingItem] = useState<any>(null); // null = add new

    const playAlertSound = () => {
        try {
            const context = new (window.AudioContext || (window as any).webkitAudioContext)();
            const o = context.createOscillator();
            const g = context.createGain();
            o.connect(g);
            g.connect(context.destination);
            o.type = 'triangle';
            o.frequency.value = 800;
            g.gain.linearRampToValueAtTime(0, context.currentTime + 0.5);
            o.start(0);
            o.stop(context.currentTime + 0.5);
        } catch (e) { }
    };

    // Setup SSE and Initial Data
    useEffect(() => {
        fetchInventory();
        fetchProducts();
        fetchWarehouses();
        fetchAuditLogs(); // ensure we have audit logs for charts on load

        const eventSource = new EventSource('http://localhost:8000/api/events');
        eventSource.onmessage = (event) => {
            if (event.data === 'connected') return;
            try {
                const payload = JSON.parse(event.data);
                if (payload.type === 'ADJUST' || payload.type === 'TRANSFER' || payload.type === 'UPLOAD_SYNC') {
                    setAlerts(() => [{ id: Date.now(), message: `Stock update detected: ${payload.type}` }]);
                    playAlertSound();
                }
                fetchInventory();
                fetchAuditLogs();
            } catch (e) { console.error('Error parsing SSE', e) }
        };

        return () => eventSource.close();
    }, []);

    useEffect(() => {
        const handler = setTimeout(() => {
            if (searchRef.current !== search) {
                searchRef.current = search;
                if (activeTab === 'inventory') fetchInventory();
                if (activeTab === 'products') fetchProducts();
                if (activeTab === 'warehouses') fetchWarehouses();
                if (activeTab === 'history') fetchAuditLogs();
            }
        }, 300);
        return () => clearTimeout(handler);
    }, [search, activeTab]);

    const fetchInventory = async () => {
        try {
            const res = await fetch(`http://localhost:8000/api/inventory?search=${encodeURIComponent(searchRef.current)}`);
            const json = await res.json();
            if (json.success) setInventory(json.data);
        } catch (e) { console.error(e); }
    };

    const fetchProducts = async () => {
        try {
            const res = await fetch(`http://localhost:8000/api/products?search=${encodeURIComponent(searchRef.current)}`);
            const json = await res.json();
            if (json.success) setProducts(json.data);
        } catch (e) { console.error(e); }
    };

    const fetchWarehouses = async () => {
        try {
            const res = await fetch(`http://localhost:8000/api/warehouses?search=${encodeURIComponent(searchRef.current)}`);
            const json = await res.json();
            if (json.success) setWarehouses(json.data);
        } catch (e) { console.error(e); }
    };

    const fetchAuditLogs = async () => {
        try {
            const res = await fetch(`http://localhost:8000/api/audit-logs?search=${encodeURIComponent(searchRef.current)}`);
            const json = await res.json();
            if (json.success) setAuditLogs(json.data);
        } catch (e) { console.error(e); }
    };

    const handleSaveEntity = async (e: React.FormEvent) => {
        e.preventDefault();
        const formData = new FormData(e.target as HTMLFormElement);
        const data = Object.fromEntries(formData);

        try {
            if (modalType === 'transfer') {
                const res = await fetch(`http://localhost:8000/api/inventory/transfer`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        productId: data.productId,
                        fromWarehouseId: data.fromWarehouseId,
                        toWarehouseId: data.toWarehouseId,
                        quantity: Number(data.quantity)
                    })
                });
                const json = await res.json();
                if (json.success) {
                    closeModal();
                    fetchInventory(); // this gets updated through SSE anyway, but safe to call
                } else {
                    alert(`Error: ${json.error}`);
                }
                return;
            }

            let endpoint = `http://localhost:8000/api/${modalType}s`;
            let method = 'POST';

            if (editingItem?.id) {
                endpoint += `/${editingItem.id}`;
                method = 'PUT';
            }

            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const json = await res.json();
            if (json.success) {
                closeModal();
                if (modalType === 'product') fetchProducts();
                if (modalType === 'warehouse') fetchWarehouses();
            } else {
                alert(`Error: ${json.error}`);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDeleteEntity = async (type: 'product' | 'warehouse', id: string) => {
        if (!confirm(`Are you sure you want to delete this ${type}?`)) return;
        try {
            const res = await fetch(`http://localhost:8000/api/${type}s/${id}`, {
                method: 'DELETE'
            });
            const json = await res.json();
            if (json.success) {
                if (type === 'product') fetchProducts();
                if (type === 'warehouse') fetchWarehouses();
            } else {
                alert(`Failed to delete: ${json.error}`);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const openModal = (type: 'product' | 'warehouse' | 'transfer', item: any = null) => {
        setModalType(type);
        setEditingItem(item);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingItem(null);
    };

    const exportCSV = () => {
        const header = ['SKU', 'Product', 'Warehouse', 'Total Qty', 'Reserved', 'Available'].join(',');
        const rows = inventory.map(item => [
            item.sku,
            `"${item.productName}"`,
            `"${item.warehouseName}"`,
            item.totalQuantity,
            item.reservedQuantity,
            item.availableQuantity
        ].join(','));

        const csvContent = "data:text/csv;charset=utf-8," + [header, ...rows].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "inventory_export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const downloadTemplate = () => {
        const header = "SKU,Warehouse Name,Total Quantity,Reserved Quantity,Reason (Optional)";
        const sampleProduct = products.length > 0 ? products[0].sku : "EXAMPLE-SKU-123";
        const sampleWarehouse = warehouses.length > 0 ? warehouses[0].name : "Main Warehouse";
        const sampleRow = `${sampleProduct},${sampleWarehouse},150,20,Physical Audit Sync`;

        const csvContent = "data:text/csv;charset=utf-8," + [header, sampleRow].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "upload_template.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('http://localhost:8000/api/inventory/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                alert(`Upload success: ${data.message}\nErrors: ${data.errors?.length || 0}`);
            } else {
                alert(`Upload failed: ${data.error}`);
            }
        } catch (err) {
            console.error(err);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Derived Data for Charts
    const warehouseDataMap: Record<string, number> = {};
    inventory.forEach(item => {
        const wName = item.warehouseName || 'Unknown';
        warehouseDataMap[wName] = (warehouseDataMap[wName] || 0) + item.totalQuantity;
    });
    const inventoryByWarehouse = Object.keys(warehouseDataMap).map(name => ({
        name,
        quantity: warehouseDataMap[name]
    }));

    const dateDataMap: Record<string, number> = {};
    [...auditLogs].reverse().forEach(log => {
        const dateStr = new Date(log.createdAt).toLocaleDateString();
        dateDataMap[dateStr] = (dateDataMap[dateStr] || 0) + log.quantity;
    });
    const movementsByDate = Object.keys(dateDataMap).slice(-7).map(date => ({
        date,
        volume: dateDataMap[date]
    }));

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
            {/* Sidebar */}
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

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden">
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

                <div className="flex-1 overflow-auto p-8">
                    {/* Overview Tab */}
                    {activeTab === 'overview' && (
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
                    )}

                    {/* Products Tab */}
                    {activeTab === 'products' && (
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
                    )}

                    {/* Warehouses Tab */}
                    {activeTab === 'warehouses' && (
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-gray-600">
                                    <thead className="bg-gray-50/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-100">
                                        <tr>
                                            <th className="px-6 py-4">ID (Primary Key)</th>
                                            <th className="px-6 py-4">Name</th>
                                            <th className="px-6 py-4">Location</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {warehouses.length === 0 ? (
                                            <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No warehouses found. Add some!</td></tr>
                                        ) : (
                                            warehouses.map((item, i) => (
                                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                                    <td className="px-6 py-4 font-mono text-xs text-indigo-600 bg-indigo-50/50">{item.id}</td>
                                                    <td className="px-6 py-4 font-medium text-gray-900">{item.name}</td>
                                                    <td className="px-6 py-4">{item.location}</td>
                                                    <td className="px-6 py-4">
                                                        {item.isActive
                                                            ? <span className="px-2 py-1 bg-green-50 text-green-700 text-xs rounded-full">Active</span>
                                                            : <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">Inactive</span>
                                                        }
                                                    </td>
                                                    <td className="px-6 py-4 text-right space-x-3">
                                                        <button onClick={() => openModal('warehouse', item)} className="text-indigo-600 hover:text-indigo-900"><Edit2 className="h-4 w-4 inline" /></button>
                                                        <button onClick={() => handleDeleteEntity('warehouse', item.id)} className="text-red-600 hover:text-red-900"><Trash2 className="h-4 w-4 inline" /></button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Inventory Tab */}
                    {activeTab === 'inventory' && (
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
                    )}

                    {/* History Tab */}
                    {activeTab === 'history' && (
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-500">
                            <div className="p-6 border-b border-gray-100">
                                <h3 className="text-lg font-bold text-gray-900">Recent Movements</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-gray-600">
                                    <thead className="bg-gray-50/50 text-xs uppercase font-semibold text-gray-500 border-b border-gray-100">
                                        <tr>
                                            <th className="px-6 py-4">Date</th>
                                            <th className="px-6 py-4">Type</th>
                                            <th className="px-6 py-4">Ref</th>
                                            <th className="px-6 py-4">Product ID</th>
                                            <th className="px-6 py-4 text-right">Qty</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {auditLogs.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-gray-500">No audit logs found.</td>
                                            </tr>
                                        ) : (
                                            auditLogs.map((log, i) => (
                                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                                    <td className="px-6 py-4 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-md">
                                                            {log.movementType}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">{log.referenceId || '--'}</td>
                                                    <td className="px-6 py-4 font-mono text-xs">{log.productId.slice(0, 8)}...</td>
                                                    <td className="px-6 py-4 text-right font-medium text-gray-900">{log.quantity}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                </div>
            </main >

            {/* Modal for Create/Edit */}
            {
                isModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="flex items-center justify-between p-6 border-b border-gray-100">
                                <h3 className="text-lg font-semibold text-gray-900 capitalize">
                                    {modalType === 'transfer' ? 'Transfer Stock' : (editingItem ? `Edit ${modalType}` : `Add ${modalType}`)}
                                </h3>
                                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition"><X className="h-5 w-5" /></button>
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
                )}
        </div>
    );
}
