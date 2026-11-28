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
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeShort } from '../security/dataPrivacy';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { PublicUser, RetentionPolicy, UserRole } from '../types';

export const StaffManagementScreen: React.FC = () => {
  const { user } = useAuth();
  const [staff, setStaff] = useState<PublicUser[]>([]);
  const [policy, setPolicy] = useState<RetentionPolicy | null>(null);
  const [retentionDaysInput, setRetentionDaysInput] = useState('90');
  const [refreshing, setRefreshing] = useState(false);

  // Create staff form
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Front Desk');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('RECEPTIONIST');

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [usersList, retPolicy] = await Promise.all([
        visitorService.getStaffUsers(user),
        visitorService.getRetentionPolicy(user),
      ]);
      setStaff(usersList);
      setPolicy(retPolicy);
      setRetentionDaysInput(String(retPolicy.retentionDays));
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

  const handleCreateStaff = async () => {
    if (!user) return;
    try {
      await visitorService.createStaffUser(user, {
        username,
        fullName,
        email,
        department,
        role,
        password,
      });
      setUsername('');
      setFullName('');
      setEmail('');
      setPassword('');
      Alert.alert('Account Created', 'New staff user saved with salted password hash.');
      await loadAll();
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    }
  };

  const handleToggleActive = async (target: PublicUser) => {
    if (!user) return;
    try {
      await visitorService.toggleStaffActive(user, target.id);
      await loadAll();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleToggleRole = async (target: PublicUser) => {
    if (!user) return;
    const nextRole: UserRole = target.role === 'ADMIN' ? 'RECEPTIONIST' : 'ADMIN';
    try {
      await visitorService.changeStaffRole(user, target.id, nextRole);
      await loadAll();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleRunRetention = async () => {
    if (!user) return;
    const days = Number.parseInt(retentionDaysInput, 10);
    try {
      const res = await visitorService.archiveOldVisitorRecords(user, days);
      Alert.alert(
        'Retention Policy Executed',
        `Archived ${res.archivedCount} visitor record(s) older than ${days} days.`
      );
      await loadAll();
    } catch (err) {
      Alert.alert('Retention Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Staff & Record Retention"
        subtitle="Account RBAC Controls & Visitor Archiving Policy"
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Record Retention & Archiving</Text>
          <Text style={styles.cardSub}>
            Archive completed visitor records older than the configured retention period. Active
            inside visitors are never archived.
          </Text>

          <View style={styles.retentionRow}>
            <TextInput
              style={[styles.input, styles.daysInput]}
              value={retentionDaysInput}
              onChangeText={setRetentionDaysInput}
              keyboardType="numeric"
              placeholder="Days"
            />
            <TouchableOpacity style={styles.archiveBtn} onPress={handleRunRetention}>
              <Ionicons name="archive-outline" size={17} color="#fff" />
              <Text style={styles.archiveBtnText}>Archive Old Records</Text>
            </TouchableOpacity>
          </View>

          {policy?.lastRunAt ? (
            <Text style={styles.policyNote}>
              Last run: {formatDateTimeShort(policy.lastRunAt)} ({policy.lastArchivedCount ?? 0}{' '}
              archived)
            </Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add Staff Account</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
          />
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="Username (e.g. juan.desk)"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Office Email"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            value={department}
            onChangeText={setDepartment}
            placeholder="Department"
          />
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min 8 chars, 1 uppercase, 1 digit)"
            secureTextEntry
          />

          <View style={styles.roleRow}>
            {(['RECEPTIONIST', 'ADMIN'] as UserRole[]).map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.roleChip, role === r && styles.roleChipActive]}
                onPress={() => setRole(r)}
              >
                <Text style={[styles.roleChipText, role === r && styles.roleChipTextActive]}>
                  {r}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.createBtn} onPress={handleCreateStaff}>
            <Ionicons name="person-add-outline" size={17} color="#fff" />
            <Text style={styles.createBtnText}>Create Staff Account</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Office Personnel Accounts ({staff.length})</Text>
        {staff.map((member) => (
          <View key={member.id} style={styles.staffCard}>
            <View style={styles.staffTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.staffName}>{member.fullName}</Text>
                <Text style={styles.staffMeta}>
                  @{member.username} • {member.department}
                </Text>
                <Text style={styles.staffMeta}>{member.email}</Text>
              </View>
              <View
                style={[
                  styles.statusTag,
                  member.isActive ? styles.activeTag : styles.inactiveTag,
                ]}
              >
                <Text
                  style={[
                    styles.statusTagText,
                    member.isActive ? styles.activeTagText : styles.inactiveTagText,
                  ]}
                >
                  {member.isActive ? 'ACTIVE' : 'DISABLED'}
                </Text>
              </View>
            </View>

            <View style={styles.staffActions}>
              <TouchableOpacity
                style={styles.smallBtn}
                onPress={() => void handleToggleRole(member)}
              >
                <Text style={styles.smallBtnText}>Role: {member.role}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.smallBtn, !member.isActive && styles.reactivateBtn]}
                onPress={() => void handleToggleActive(member)}
              >
                <Text style={styles.smallBtnText}>
                  {member.isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  cardSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.md },
  retentionRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  daysInput: { width: 84, marginBottom: 0, textAlign: 'center' },
  archiveBtn: {
    flex: 1,
    backgroundColor: Colors.accent,
    paddingVertical: 11,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  archiveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  policyNote: { fontSize: 11, color: Colors.textSecondary, marginTop: Spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: Colors.surfaceMuted,
    marginTop: Spacing.sm,
  },
  roleRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  roleChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    backgroundColor: Colors.neutralSoft,
    alignItems: 'center',
  },
  roleChipActive: { backgroundColor: Colors.primary },
  roleChipText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  roleChipTextActive: { color: '#fff' },
  createBtn: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  staffCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  staffTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  staffName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  staffMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  statusTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radius.full },
  activeTag: { backgroundColor: Colors.successSoft },
  inactiveTag: { backgroundColor: Colors.dangerSoft },
  statusTagText: { fontSize: 10, fontWeight: '800' },
  activeTagText: { color: Colors.success },
  inactiveTagText: { color: Colors.danger },
  staffActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  smallBtn: {
    flex: 1,
    backgroundColor: Colors.neutralSoft,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  reactivateBtn: { backgroundColor: Colors.successSoft },
  smallBtnText: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
});
