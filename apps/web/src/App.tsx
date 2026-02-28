import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { OverviewTab } from './components/tabs/OverviewTab';
import { ProductsTab } from './components/tabs/ProductsTab';
import { WarehousesTab } from './components/tabs/WarehousesTab';
import { InventoryTab } from './components/tabs/InventoryTab';
import { HistoryTab } from './components/tabs/HistoryTab';
import { EntityModal } from './components/EntityModal';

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
            <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                fetchProducts={fetchProducts}
                fetchWarehouses={fetchWarehouses}
                fetchAuditLogs={fetchAuditLogs}
                inventory={inventory}
                alerts={alerts}
            />

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <Header
                    activeTab={activeTab}
                    search={search}
                    setSearch={setSearch}
                    fileInputRef={fileInputRef}
                    handleFileUpload={handleFileUpload}
                    downloadTemplate={downloadTemplate}
                    exportCSV={exportCSV}
                    openModal={openModal}
                />

                <div className="flex-1 overflow-auto p-8">
                    {activeTab === 'overview' && (
                        <OverviewTab
                            inventory={inventory}
                            inventoryByWarehouse={inventoryByWarehouse}
                            movementsByDate={movementsByDate}
                        />
                    )}

                    {activeTab === 'products' && (
                        <ProductsTab
                            products={products}
                            openModal={openModal}
                            handleDeleteEntity={handleDeleteEntity}
                        />
                    )}

                    {activeTab === 'warehouses' && (
                        <WarehousesTab
                            warehouses={warehouses}
                            openModal={openModal}
                            handleDeleteEntity={handleDeleteEntity}
                        />
                    )}

                    {activeTab === 'inventory' && (
                        <InventoryTab
                            inventory={inventory}
                        />
                    )}

                    {activeTab === 'history' && (
                        <HistoryTab
                            auditLogs={auditLogs}
                        />
                    )}
                </div>
            </main>

            <EntityModal
                isModalOpen={isModalOpen}
                modalType={modalType}
                editingItem={editingItem}
                handleSaveEntity={handleSaveEntity}
                closeModal={closeModal}
            />
        </div>
    );
}
