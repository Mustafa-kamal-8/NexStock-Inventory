import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Login } from './src/components/Login';
import { InventoryItem } from './src/components/InventoryItem';
import { ActionModal } from './src/components/ActionModal';

const API_URL = 'http://localhost:8000/api';

export default function App() {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('admin');

    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [actionType, setActionType] = useState<string | null>(null);
    const [adjustQty, setAdjustQty] = useState('');
    const [transferWarehouse, setTransferWarehouse] = useState('');

    const handleLogin = () => {
        if (username === 'admin' && password === 'admin') {
            setIsLoggedIn(true);
            fetchInventory();
        } else {
            Alert.alert('Error', 'Invalid credentials');
        }
    };

    const fetchInventory = async () => {
        try {
            const res = await fetch(`${API_URL}/inventory`);
            const json = await res.json();
            if (json.success) setInventory(json.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Network Error', 'Check API connection.');
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async () => {
        if (!selectedItem || !actionType) return;

        let endpoint = '';
        let payload: any = {};
        const qty = parseInt(adjustQty) || 0;

        if (actionType === 'ADD') {
            endpoint = '/inventory/adjust';
            payload = { warehouseId: selectedItem.warehouseId, productId: selectedItem.productId, quantityChange: qty, reason: 'Mobile Restock' };
        } else if (actionType === 'REDUCE') {
            endpoint = '/inventory/adjust';
            payload = { warehouseId: selectedItem.warehouseId, productId: selectedItem.productId, quantityChange: -Math.abs(qty), reason: 'Mobile Reduction' };
        } else if (actionType === 'DAMAGED') {
            endpoint = '/inventory/adjust';
            payload = { warehouseId: selectedItem.warehouseId, productId: selectedItem.productId, quantityChange: -Math.abs(qty), reason: 'Damaged Stock' };
        } else if (actionType === 'TRANSFER') {
            endpoint = '/inventory/transfer';
            payload = { fromWarehouseId: selectedItem.warehouseId, toWarehouseId: transferWarehouse, productId: selectedItem.productId, quantity: qty };
        }

        try {
            const res = await fetch(`${API_URL}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                Alert.alert('Success', 'Stock updated successfully!');
                setSelectedItem(null);
                setActionType(null);
                setAdjustQty('');
                setTransferWarehouse('');
                fetchInventory();
            } else {
                Alert.alert('Failed', data.error);
            }
        } catch (err) {
            Alert.alert('Error', 'Failed to communicate with API.');
        }
    };

    if (!isLoggedIn) {
        return (
            <Login
                username={username}
                setUsername={setUsername}
                password={password}
                setPassword={setPassword}
                handleLogin={handleLogin}
            />
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Warehouse Handheld</Text>
                <TouchableOpacity onPress={fetchInventory}><Text style={{ color: '#fff' }}>Refresh</Text></TouchableOpacity>
            </View>

            {loading ? (
                <Text style={styles.loadingText}>Connecting to inventory API...</Text>
            ) : (
                <FlatList
                    data={inventory}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <InventoryItem item={item} onPress={() => setSelectedItem(item)} />
                    )}
                    contentContainerStyle={styles.listContainer}
                />
            )}

            <ActionModal
                visible={!!selectedItem}
                selectedItem={selectedItem}
                actionType={actionType}
                setActionType={setActionType}
                adjustQty={adjustQty}
                setAdjustQty={setAdjustQty}
                transferWarehouse={transferWarehouse}
                setTransferWarehouse={setTransferWarehouse}
                handleAction={handleAction}
                onClose={() => { setSelectedItem(null); setActionType(null); }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: '#0f172a', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
    listContainer: { padding: 16 },
    loadingText: { textAlign: 'center', marginTop: 40, color: '#64748b' },
});
