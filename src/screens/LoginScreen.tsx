import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
<<<<<<< HEAD
=======
  KeyboardAvoidingView,
  Platform,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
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

export const LoginScreen: React.FC = () => {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
<<<<<<< HEAD
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signIn(username, password);
    } catch (err) {
      Alert.alert('Authentication Failed', (err as Error).message);
    } finally {
      setLoading(false);
=======
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await signIn(username, password);
    } catch (err) {
      const msg = (err as Error).message;
      setErrorMessage(msg);
      Alert.alert('Authentication Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (role: 'RECEPTIONIST' | 'ADMIN') => {
    setErrorMessage(null);
    if (role === 'ADMIN') {
      setUsername('admin');
      setPassword('Admin@2026');
    } else {
      setUsername('receptionist');
      setPassword('Staff@2026');
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
<<<<<<< HEAD
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <View style={styles.logo}>
            <Ionicons name="shield-checkmark" size={34} color="#fff" />
          </View>
          <Text style={styles.title}>Campus Hub & Visitor Security</Text>
          <Text style={styles.subtitle}>
            Visitor Management • Book Reviews • BSIT 3-6 Schedule & Attendance
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In (RBAC Protected)</Text>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="admin, receptionist, or student"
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

          <Text style={styles.demoTitle}>Quick Demo Role Accounts</Text>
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

            <TouchableOpacity
              style={[styles.demoBtn, { backgroundColor: Colors.violetSoft }]}
              onPress={() => {
                setUsername('student');
                setPassword('Student@2026');
              }}
            >
              <Text style={[styles.demoRole, { color: Colors.violet }]}>
                Student — Harvie Marcelo (BSIT 3-6)
              </Text>
              <Text style={styles.demoCred}>student / Student@2026</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
=======
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.brandHeader}>
            <View style={styles.logoCircle}>
              <Ionicons name="shield-checkmark" size={36} color="#fff" />
            </View>
            <Text style={styles.appTitle}>Office Visitor Management</Text>
            <Text style={styles.appSubtitle}>
              Digital Logbook, QR Access & Information Assurance
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Authorized Personnel Sign In</Text>

            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Colors.danger} />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Username</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter staff username"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={18} color={Colors.textSecondary} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={Colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, submitting && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="log-in-outline" size={18} color="#fff" />
                  <Text style={styles.loginBtnText}>Sign In Securely</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.demoSection}>
              <Text style={styles.demoTitle}>Quick Demo Role Credentials</Text>
              <View style={styles.demoRow}>
                <TouchableOpacity
                  style={styles.demoBtn}
                  onPress={() => fillDemoCredentials('RECEPTIONIST')}
                >
                  <Text style={styles.demoBtnRole}>Receptionist</Text>
                  <Text style={styles.demoBtnSub}>receptionist / Staff@2026</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.demoBtn, styles.demoBtnAdmin]}
                  onPress={() => fillDemoCredentials('ADMIN')}
                >
                  <Text style={[styles.demoBtnRole, styles.demoBtnAdminText]}>Administrator</Text>
                  <Text style={styles.demoBtnSub}>admin / Admin@2026</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={styles.securityNote}>
            <Ionicons name="lock-closed" size={14} color={Colors.accent} />
            <Text style={styles.securityNoteText}>
              Protected by RBAC, salted password hashing, SecureStore tokens, and audit logging.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
<<<<<<< HEAD
  container: { flexGrow: 1, justifyContent: 'center', padding: Spacing.xl },
  brand: { alignItems: 'center', marginBottom: Spacing.xl },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
=======
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
<<<<<<< HEAD
  title: { fontSize: 21, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
=======
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
<<<<<<< HEAD
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: {
=======
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 6,
    marginTop: Spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
<<<<<<< HEAD
    paddingVertical: 10,
    marginTop: 4,
    backgroundColor: Colors.surfaceMuted,
  },
=======
    backgroundColor: Colors.surfaceMuted,
  },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.textPrimary,
  },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  loginBtn: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: Radius.sm,
<<<<<<< HEAD
    alignItems: 'center',
  },
  loginText: { color: '#fff', fontWeight: '700', fontSize: 15 },
=======
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  demoSection: {
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  demoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
<<<<<<< HEAD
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
=======
    marginBottom: Spacing.sm,
  },
  demoRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  demoBtn: {
    flex: 1,
    backgroundColor: Colors.accentSoft,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  demoBtnAdmin: {
    backgroundColor: Colors.primarySoft,
    borderColor: '#BFDBFE',
  },
  demoBtnRole: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  demoBtnAdminText: {
    color: Colors.primary,
  },
  demoBtnSub: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.lg,
  },
  securityNoteText: {
    fontSize: 11,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
});
