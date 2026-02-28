import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface LoginProps {
    username: string;
    setUsername: (text: string) => void;
    password: string;
    setPassword: (text: string) => void;
    handleLogin: () => void;
}

export const Login: React.FC<LoginProps> = ({ username, setUsername, password, setPassword, handleLogin }) => {
    return (
        <View style={styles.loginContainer}>
            <Text style={styles.headerTitle}>NexStock Mobile</Text>
            <TextInput
                style={styles.input}
                placeholder="Username"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
            />
            <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />
            <TouchableOpacity style={styles.scanButton} onPress={handleLogin}>
                <Text style={styles.scanButtonText}>Login</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    loginContainer: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#f8fafc' },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#0f172a', textAlign: 'center', marginBottom: 20 },
    input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 16, marginBottom: 16 },
    scanButton: { backgroundColor: '#4f46e5', marginTop: 16, padding: 16, borderRadius: 12, alignItems: 'center' },
    scanButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
