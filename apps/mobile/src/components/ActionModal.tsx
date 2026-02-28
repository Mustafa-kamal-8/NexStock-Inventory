import React from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface ActionModalProps {
    visible: boolean;
    selectedItem: any;
    actionType: string | null;
    setActionType: (type: string | null) => void;
    adjustQty: string;
    setAdjustQty: (qty: string) => void;
    transferWarehouse: string;
    setTransferWarehouse: (warehouse: string) => void;
    handleAction: () => void;
    onClose: () => void;
}

export const ActionModal: React.FC<ActionModalProps> = ({
    visible,
    selectedItem,
    actionType,
    setActionType,
    adjustQty,
    setAdjustQty,
    transferWarehouse,
    setTransferWarehouse,
    handleAction,
    onClose
}) => {
    return (
        <Modal visible={visible} animationType="slide" transparent={true}>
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

                    <TouchableOpacity style={[styles.scanButton, { backgroundColor: '#ef4444' }]} onPress={onClose}>
                        <Text style={styles.scanButtonText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20 },
    actionGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
    actionBtn: { width: '48%', backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 10 },
    activeActionBtn: { backgroundColor: '#c7d2fe', borderColor: '#4f46e5', borderWidth: 1 },
    actionBtnText: { color: '#475569', fontWeight: '600' },
    activeActionText: { color: '#4f46e5' },
    input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 16, marginBottom: 16 },
    scanButton: { backgroundColor: '#4f46e5', marginTop: 16, padding: 16, borderRadius: 12, alignItems: 'center' },
    scanButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
