import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface InventoryItemProps {
    item: any;
    onPress: () => void;
}

export const InventoryItem: React.FC<InventoryItemProps> = ({ item, onPress }) => {
    return (
        <TouchableOpacity style={styles.card} onPress={onPress}>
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
};

const styles = StyleSheet.create({
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    title: { fontSize: 16, fontWeight: '600', color: '#0f172a', flex: 1 },
    warehouseBadge: { fontSize: 12, fontWeight: '500', backgroundColor: '#e2e8f0', color: '#475569', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 16, overflow: 'hidden' },
    sku: { fontSize: 13, color: '#64748b', marginBottom: 16 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8fafc', borderRadius: 8, padding: 12 },
    statBox: { alignItems: 'center', flex: 1 },
    statValue: { fontSize: 16, fontWeight: 'bold', color: '#0f172a' },
    statLabel: { fontSize: 11, color: '#64748b', marginTop: 2 },
});
