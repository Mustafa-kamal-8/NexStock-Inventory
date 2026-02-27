import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, FlatList, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';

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
            // In iOS Simulator, localhost works. For Android Emulator use 10.0.2.2!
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
            <View style={styles.loginContainer}>
                <Text style={styles.headerTitle}>NexStock Mobile</Text>
                <TextInput style={styles.input} placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
                <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
                <TouchableOpacity style={styles.scanButton} onPress={handleLogin}>
                    <Text style={styles.scanButtonText}>Login</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.card} onPress={() => setSelectedItem(item)}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>{item.productName || 'Unknown Product'}</Text>
                <Text style={styles.warehouseBadge}>{item.warehouseName}</Text>
            </View>
            <Text style={styles.sku}>SKU: {item.sku}</Text>
            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{item.availableQuantity}</Text>
                    <Text style={styles.statLabel}>Available</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{item.reservedQuantity}</Text>
                    <Text style={styles.statLabel}>Reserved</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{item.totalQuantity}</Text>
                    <Text style={styles.statLabel}>Total</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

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
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContainer}
                />
            )}

            {/* Action Modal */}
            <Modal visible={!!selectedItem} animationType="slide" transparent={true}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Manage: {selectedItem?.productName}</Text>

                        <View style={styles.actionGrid}>
                            <TouchableOpacity style={[styles.actionBtn, actionType === 'ADD' && styles.activeActionBtn]} onPress={() => setActionType('ADD')}>
                                <Text style={[styles.actionBtnText, actionType === 'ADD' && styles.activeActionText]}>Add Stock</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, actionType === 'REDUCE' && styles.activeActionBtn]} onPress={() => setActionType('REDUCE')}>
                                <Text style={[styles.actionBtnText, actionType === 'REDUCE' && styles.activeActionText]}>Reduce</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, actionType === 'DAMAGED' && styles.activeActionBtn]} onPress={() => setActionType('DAMAGED')}>
                                <Text style={[styles.actionBtnText, actionType === 'DAMAGED' && styles.activeActionText]}>Damaged</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.actionBtn, actionType === 'TRANSFER' && styles.activeActionBtn]} onPress={() => setActionType('TRANSFER')}>
                                <Text style={[styles.actionBtnText, actionType === 'TRANSFER' && styles.activeActionText]}>Transfer</Text>
                            </TouchableOpacity>
                        </View>

                        {actionType && (
                            <>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Quantity"
                                    keyboardType="numeric"
                                    value={adjustQty}
                                    onChangeText={setAdjustQty}
                                />
                                {actionType === 'TRANSFER' && (
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Destination Warehouse ID (UUID)"
                                        value={transferWarehouse}
                                        onChangeText={setTransferWarehouse}
                                    />
                                )}
                                <TouchableOpacity style={styles.scanButton} onPress={handleAction}>
                                    <Text style={styles.scanButtonText}>Confirm {actionType}</Text>
                                </TouchableOpacity>
                            </>
                        )}

                        <TouchableOpacity style={[styles.scanButton, { backgroundColor: '#ef4444' }]} onPress={() => { setSelectedItem(null); setActionType(null); }}>
                            <Text style={styles.scanButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8fafc' },
    loginContainer: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f8fafc' },
    header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, backgroundColor: '#0f172a', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
    listContainer: { padding: 16 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    title: { fontSize: 16, fontWeight: '600', color: '#0f172a', flex: 1 },
    warehouseBadge: { fontSize: 12, fontWeight: '500', backgroundColor: '#e2e8f0', color: '#475569', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 16, overflow: 'hidden' },
    sku: { fontSize: 13, color: '#64748b', marginBottom: 16 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderRadius: 8, padding: 12 },
    statBox: { alignItems: 'center', flex: 1 },
    statValue: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
    statLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
    loadingText: { textAlign: 'center', marginTop: 40, color: '#64748b' },
    scanButton: { backgroundColor: '#4f46e5', marginTop: 16, padding: 16, borderRadius: 12, alignItems: 'center' },
    scanButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
    input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 16, marginBottom: 16 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20 },
    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
    actionBtn: { width: '48%', backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
    activeActionBtn: { backgroundColor: '#c7d2fe', borderColor: '#4f46e5', borderWidth: 1 },
    actionBtnText: { color: '#475569', fontWeight: '600' },
    activeActionText: { color: '#4f46e5' },
});
