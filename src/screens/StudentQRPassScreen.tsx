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
import QRCode from 'react-native-qrcode-svg';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatTimeShort } from '../security/dataPrivacy';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { DepartmentName, StudentVisitPref, VisitorRecord } from '../types';

const DEPARTMENTS: DepartmentName[] = [
  'DIT',
  'CEIT',
  'DIET',
  'IE',
  'Engineering',
  'Automotive',
  'Administration',
  'Library',
];

export const StudentQRPassScreen: React.FC = () => {
  const { user } = useAuth();
  const [badgeCode, setBadgeCode] = useState('');
  const [qrPayload, setQrPayload] = useState('');
  const [activeVisit, setActiveVisit] = useState<VisitorRecord | null>(null);
  const [recentVisits, setRecentVisits] = useState<VisitorRecord[]>([]);
  const [purpose, setPurpose] = useState('Office Consultation');
  const [hostEmployee, setHostEmployee] = useState('Jonathan Coja');
  const [department, setDepartment] = useState<DepartmentName>('DIT');
  const [refreshing, setRefreshing] = useState(false);

  const loadPass = useCallback(async () => {
    if (!user) return;
    try {
      const data = await hubService.getStudentQrPassData(user);
      setBadgeCode(data.badgeCode);
      setQrPayload(data.qrPayload);
      setActiveVisit(data.activeVisit);
      setRecentVisits(data.recentVisits);
      setPurpose(data.visitPref.purpose);
      setHostEmployee(data.visitPref.hostEmployee);
      setDepartment(data.visitPref.department);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadPass();
    }, [loadPass])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPass();
    setRefreshing(false);
  };

  const saveVisitDetails = async () => {
    if (!user) return;
    try {
      const pref: StudentVisitPref = { purpose, hostEmployee, department };
      await hubService.updateStudentVisitPref(user, pref);
      Alert.alert('Saved', 'Your office visit details are ready for QR scan.');
      await loadPass();
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Student Office QR Pass"
        subtitle={`${user?.fullName ?? ''} • ${user?.section ?? user?.department ?? ''}`}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.passCard}>
          <View style={styles.statusRow}>
            <View style={styles.badgePill}>
              <Ionicons name="id-card-outline" size={14} color={Colors.primary} />
              <Text style={styles.badgeText}>{badgeCode || 'STU-PASS'}</Text>
            </View>
            <View
              style={[
                styles.entryPill,
                { backgroundColor: activeVisit ? Colors.accentSoft : Colors.surfaceMuted },
              ]}
            >
              <Text
                style={[
                  styles.entryText,
                  { color: activeVisit ? Colors.accent : Colors.textSecondary },
                ]}
              >
                {activeVisit ? `CHECKED IN • ${formatTimeShort(activeVisit.timeIn)}` : 'READY TO SCAN'}
              </Text>
            </View>
          </View>

          <View style={styles.qrFrame}>
            {qrPayload ? <QRCode value={qrPayload} size={184} /> : null}
          </View>

          <Text style={styles.qrHint}>
            Present this signed QR pass to the Receptionist or Office Staff before entering. Scanning once checks you in; scanning again checks you out.
          </Text>
          <Text style={styles.payloadText} numberOfLines={1}>
            {qrPayload}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pre-Visit Office Details</Text>
          <Text style={styles.cardSub}>
            Set which department & person you are visiting before scanning at the desk.
          </Text>

          <Text style={styles.label}>Department</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
            {DEPARTMENTS.map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.chip, department === d && styles.chipActive]}
                onPress={() => setDepartment(d)}
              >
                <Text style={[styles.chipText, department === d && styles.chipTextActive]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Purpose of Visit</Text>
          <TextInput
            style={styles.input}
            value={purpose}
            onChangeText={setPurpose}
            placeholder="e.g., Grade consultation / Clearance"
          />

          <Text style={styles.label}>Staff / Faculty to Visit</Text>
          <TextInput
            style={styles.input}
            value={hostEmployee}
            onChangeText={setHostEmployee}
            placeholder="e.g., Jonathan Coja"
          />

          <TouchableOpacity style={styles.saveBtn} onPress={saveVisitDetails}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Update Pre-Visit Details</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>My Office Visit History ({recentVisits.length})</Text>
        {recentVisits.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No office visits recorded yet. Scan your QR pass at the front desk to check in.</Text>
          </View>
        ) : (
          recentVisits.map((v) => (
            <View key={v.id} style={styles.visitRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.visitPurpose}>{v.purpose}</Text>
                <Text style={styles.visitMeta}>
                  {v.department} • Host: {v.hostEmployee}
                </Text>
                <Text style={styles.visitTime}>
                  {v.arrivalDate} • In: {formatTimeShort(v.timeIn)} • Out: {formatTimeShort(v.timeOut)}
                </Text>
              </View>
              <StatusBadge status={v.status} />
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  passCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  statusRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  entryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  entryText: { fontSize: 11, fontWeight: '700' },
  qrFrame: {
    padding: Spacing.md,
    backgroundColor: '#fff',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  qrHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.md,
    lineHeight: 18,
  },
  payloadText: {
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 6,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  cardSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, marginBottom: Spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    marginTop: 4,
    backgroundColor: Colors.surfaceMuted,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceMuted,
    marginRight: 8,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  saveBtn: {
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
  visitRow: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  visitPurpose: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  visitMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  visitTime: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
});
