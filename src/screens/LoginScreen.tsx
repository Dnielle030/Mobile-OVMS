import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { Colors, Radius, Spacing } from '../theme/tokens';

type Props = {
  /** Called when a visitor taps "Register as Visitor" (no login needed). */
  onVisitorRegister: () => void;
};

export const LoginScreen: React.FC<Props> = ({ onVisitorRegister }) => {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signIn(username, password);
    } catch (err) {
      Alert.alert('Authentication Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Ionicons name="shield-checkmark" size={34} color="#fff" />
          </View>
          <Text style={styles.title}>Office Visitor Management System</Text>
          <Text style={styles.subtitle}>
            Visitor Monitoring • RBAC Security • QR Visitor Pass
          </Text>
        </View>

        {/* Visitor entry: no account required */}
        <TouchableOpacity
  style={styles.visitorCta}
  onPress={() => {
    console.log('visitor button pressed');
    onVisitorRegister();
  }}
>
          <Ionicons name="qr-code-outline" size={22} color={Colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.visitorTitle}>I'm a Visitor</Text>
            <Text style={styles.visitorSub}>
              No account needed. Fill out a form and get your QR pass.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Staff Sign In (RBAC Protected)</Text>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="admin or receptionist"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            secureTextEntry
          />

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginText}>Sign In Securely</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.demoTitle}>Quick Demo Staff Accounts</Text>
          <View style={styles.demoCol}>
            <TouchableOpacity
              style={styles.demoBtn}
              onPress={() => {
                setUsername('receptionist');
                setPassword('Staff@2026');
              }}
            >
              <Text style={styles.demoRole}>Receptionist — Danielle Peradilla (DIT)</Text>
              <Text style={styles.demoCred}>receptionist / Staff@2026</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.demoBtn, { backgroundColor: Colors.primarySoft }]}
              onPress={() => {
                setUsername('admin');
                setPassword('Admin@2026');
              }}
            >
              <Text style={[styles.demoRole, { color: Colors.primary }]}>
                Administrator — Jonathan Coja (CEIT)
              </Text>
              <Text style={styles.demoCred}>admin / Admin@2026</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: Spacing.xl },
  brand: { alignItems: 'center', marginBottom: Spacing.xl },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: { fontSize: 21, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  visitorCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
    marginBottom: Spacing.lg,
  },
  visitorTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  visitorSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    marginTop: 4,
    backgroundColor: Colors.surfaceMuted,
  },
  loginBtn: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  loginText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  demoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  demoCol: { gap: Spacing.sm },
  demoBtn: {
    backgroundColor: Colors.accentSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
  },
  demoRole: { fontSize: 12, fontWeight: '700', color: Colors.accent },
  demoCred: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
});