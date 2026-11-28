import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeShort } from '../security/dataPrivacy';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { ActivityLog, DepartmentName, PublicUser, RetentionPolicy, UserRole } from '../types';

const DEPTS: DepartmentName[] = ['DIT', 'CEIT', 'DIET', 'IE', 'Engineering', 'Automotive'];

export const AdminAuditStaffScreen: React.FC = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<'AUDIT' | 'STAFF'>('AUDIT');
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [accounts, setAccounts] = useState<PublicUser[]>([]);
  const [policy, setPolicy] = useState<RetentionPolicy | null>(null);
  const [retentionDays, setRetentionDays] = useState('90');
  const [refreshing, setRefreshing] = useState(false);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('RECEPTIONIST');
  const [department, setDepartment] = useState<DepartmentName>('DIT');

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [auditLogs, usersList, ret] = await Promise.all([
        hubService.getActivityLogs(user),
        hubService.getUsers(user),
        hubService.getRetentionPolicy(user),
      ]);
      setLogs(auditLogs);
      setAccounts(usersList);
      setPolicy(ret);
      setRetentionDays(String(ret.retentionDays));
    } catch (err) {
      Alert.alert('Access Error', (err as Error).message);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

  const handleCreateAccount = async () => {
    if (!user) return;
    try {
      await hubService.createAccount(user, { username, fullName, email, department, role, password });
      setFullName('');
      setUsername('');
      setEmail('');
      setPassword('');
      Alert.alert('Account Created', 'User saved with salted password hash.');
      await loadAll();
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    }
  };

  const handleArchiveSweep = async () => {
    if (!user) return;
    try {
      const days = Number.parseInt(retentionDays, 10);
      const res = await hubService.archiveOldVisitors(user, days);
      Alert.alert('Retention Complete', `Archived ${res.archivedCount} visitor record(s).`);
      await loadAll();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Audit, Staff & Retention" subtitle="Activity Logs & Account RBAC" />

      <View style={styles.segRow}>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'AUDIT' && styles.segActive]}
          onPress={() => setTab('AUDIT')}
        >
          <Text style={[styles.segText, tab === 'AUDIT' && styles.segTextActive]}>
            Activity Logs ({logs.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'STAFF' && styles.segActive]}
          onPress={() => setTab('STAFF')}
        >
          <Text style={[styles.segText, tab === 'STAFF' && styles.segTextActive]}>
            Staff & Retention
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {tab === 'AUDIT' ? (
          logs.map((log) => (
            <View key={log.id} style={styles.card}>
              <View style={styles.rowTop}>
                <Text style={styles.actionPill}>{log.action}</Text>
                <Text style={styles.time}>{formatDateTimeShort(log.timestamp)}</Text>
              </View>
              <Text style={styles.summary}>{log.summary}</Text>
              <Text style={styles.meta}>
                Actor: {log.actorName} ({log.actorRole}) • {log.targetType}
              </Text>
            </View>
          ))
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Record Retention & Archiving</Text>
              <View style={styles.retRow}>
                <TextInput
                  style={[styles.input, { width: 80, textAlign: 'center', marginTop: 0 }]}
                  value={retentionDays}
                  onChangeText={setRetentionDays}
                  keyboardType="numeric"
                />
                <TouchableOpacity style={styles.archiveBtn} onPress={handleArchiveSweep}>
                  <Text style={styles.btnText}>Archive Records Older Than Days</Text>
                </TouchableOpacity>
              </View>
              {policy?.lastRunAt ? (
                <Text style={styles.meta}>
                  Last run: {formatDateTimeShort(policy.lastRunAt)} ({policy.lastArchivedCount ?? 0} archived)
                </Text>
              ) : null}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Create Account</Text>
              <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Full Name" />
              <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholder="Username" autoCapitalize="none" />
              <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" />
              <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password (8+ chars, 1 Upper, 1 Digit)" secureTextEntry />

              <View style={styles.chipRow}>
                {(['RECEPTIONIST', 'ADMIN', 'STUDENT'] as UserRole[]).map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.chip, role === r && styles.chipActive]}
                    onPress={() => setRole(r)}
                  >
                    <Text style={[styles.chipText, role === r && styles.chipTextActive]}>{r}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                {DEPTS.map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={[styles.chip, department === d && styles.chipActive]}
                    onPress={() => setDepartment(d)}
                  >
                    <Text style={[styles.chipText, department === d && styles.chipTextActive]}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity style={styles.createBtn} onPress={handleCreateAccount}>
                <Text style={styles.btnText}>Create Account</Text>
              </TouchableOpacity>
            </View>

            {accounts.map((acc) => (
              <View key={acc.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{acc.fullName}</Text>
                    <Text style={styles.meta}>
                      @{acc.username} • {acc.role} • {acc.department}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.toggleBtn, !acc.isActive && { backgroundColor: Colors.successSoft }]}
                    onPress={async () => {
                      if (!user) return;
                      try {
                        await hubService.toggleAccountActive(user, acc.id);
                        await loadAll();
                      } catch (err) {
                        Alert.alert('Error', (err as Error).message);
                      }
                    }}
                  >
                    <Text style={styles.toggleText}>{acc.isActive ? 'Deactivate' : 'Activate'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  segRow: { flexDirection: 'row', margin: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 4, borderWidth: 1, borderColor: Colors.border },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segActive: { backgroundColor: Colors.primary },
  segText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  segTextActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actionPill: { fontSize: 10, fontWeight: '800', color: Colors.primary, backgroundColor: Colors.primarySoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm },
  time: { fontSize: 11, color: Colors.textMuted },
  summary: { fontSize: 13, color: Colors.textPrimary, marginTop: 5 },
  meta: { fontSize: 11, color: Colors.textSecondary, marginTop: 4 },
  retRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  archiveBtn: { flex: 1, backgroundColor: Colors.accent, paddingVertical: 10, borderRadius: Radius.sm, alignItems: 'center' },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 8, marginTop: Spacing.sm, backgroundColor: Colors.surfaceMuted },
  chipRow: { flexDirection: 'row', gap: 6, marginTop: Spacing.sm },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  createBtn: { marginTop: Spacing.md, backgroundColor: Colors.primary, paddingVertical: 11, borderRadius: Radius.sm, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  name: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  toggleBtn: { backgroundColor: Colors.dangerSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.sm },
  toggleText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
});
