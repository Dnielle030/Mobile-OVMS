import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { StatusBadge } from '../components/StatusBadge';
import { QRPassModal } from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import {
  computeStayMinutes,
  formatDuration,
  formatTimeShort,
  getDisplayContact,
  getTodayIsoDate,
} from '../security/dataPrivacy';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { VisitorRecord } from '../types';

export const VisitorDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [qrVisitor, setQrVisitor] = useState<VisitorRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setVisitors(await hubService.getVisitors(user));
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const today = getTodayIsoDate();
  const inside = visitors.filter((v) => v.status === 'CHECKED_IN');
  const todayCount = visitors.filter((v) => v.arrivalDate === today).length;
<<<<<<< HEAD
  const pendingApproval = visitors.filter((v) => v.status === 'PENDING_APPROVAL');
=======
  const pendingCount = visitors.filter(
    (v) => v.status === 'PENDING_APPROVAL' || v.status === 'AWAITING_CHECK_IN'
  ).length;
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
  const approved = visitors.filter((v) => v.status === 'APPROVED');
  const awaitingCheckIn = visitors.filter((v) => v.status === 'AWAITING_CHECK_IN');

  const handleTimeOut = async (v: VisitorRecord) => {
    if (!user) return;
    try {
      await hubService.checkOutVisitor(user, v.id, 'MANUAL');
      Alert.alert('Time-Out Recorded', `${v.fullName} has been checked out.`);
      await loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleCheckIn = async (v: VisitorRecord) => {
    if (!user) return;
    try {
      await hubService.checkInVisitor(user, v.id, 'MANUAL');
      await loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Visitor Front Desk"
        subtitle={`${user?.fullName ?? ''} (${user?.department ?? ''}) • ${today}`}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: Colors.success }]}>{inside.length}</Text>
            <Text style={styles.statLbl}>Inside Office</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: Colors.primary }]}>{todayCount}</Text>
            <Text style={styles.statLbl}>Today's Visits</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statVal, { color: Colors.warning }]}>{pendingApproval.length}</Text>
            <Text style={styles.statLbl}>Pending</Text>
          </View>
        </View>

        <View style={styles.quickRow}>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.primary }]}
            onPress={() => navigation.navigate('CheckInQR')}
          >
            <Ionicons name="person-add-outline" size={20} color="#fff" />
            <Text style={styles.quickTitle}>Register Visitor</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.accent }]}
            onPress={() => navigation.navigate('CheckInQR', { initialMode: 'QR_SCAN' })}
          >
            <Ionicons name="qr-code-outline" size={20} color="#fff" />
            <Text style={styles.quickTitle}>QR Check-In / Out</Text>
          </TouchableOpacity>
        </View>

        {pendingApproval.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Awaiting Admin Approval ({pendingApproval.length})</Text>
            {pendingApproval.map((v) => (
              <View key={v.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{v.fullName}</Text>
                  <StatusBadge status={v.status} />
                </View>
                <Text style={styles.meta}>
                  {v.badgeCode} • {v.department} • Host: {v.hostEmployee}
                </Text>
                <Text style={styles.meta}>Purpose: {v.purpose}</Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.qrBtn} onPress={() => setQrVisitor(v)}>
                    <Text style={styles.qrText}>QR Pass</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {approved.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Approved & Ready ({approved.length})</Text>
            {approved.map((v) => (
              <View key={v.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{v.fullName}</Text>
                  <StatusBadge status={v.status} />
                </View>
                <Text style={styles.meta}>
                  {v.badgeCode} • {v.department} • Host: {v.hostEmployee}
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.inBtn} onPress={() => void handleCheckIn(v)}>
                    <Text style={styles.btnText}>Check In</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.qrBtn} onPress={() => setQrVisitor(v)}>
                    <Text style={styles.qrText}>QR Pass</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {awaitingCheckIn.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>Awaiting QR Check-In ({awaitingCheckIn.length})</Text>
            {awaitingCheckIn.map((v) => (
              <View key={v.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{v.fullName}</Text>
                  <StatusBadge status={v.status} />
                </View>
                <Text style={styles.meta}>
                  {v.badgeCode} • {v.department} • Host: {v.hostEmployee}
                </Text>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.qrBtn} onPress={() => setQrVisitor(v)}>
                    <Text style={styles.qrText}>QR Pass</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Currently Inside Office ({inside.length})</Text>
        {inside.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No visitors currently inside.</Text>
          </View>
        ) : (
          inside.map((v) => (
            <View key={v.id} style={styles.card}>
              <View style={styles.rowTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{v.fullName}</Text>
                  <Text style={styles.meta}>
                    {v.badgeCode} • {v.department} • Host: {v.hostEmployee}
                  </Text>
                </View>
                <StatusBadge status={v.status} />
              </View>
              <Text style={styles.meta}>Purpose: {v.purpose}</Text>
              <Text style={styles.meta}>
                Contact: {getDisplayContact(v, user)} • In: {formatTimeShort(v.timeIn)} (
                {formatDuration(computeStayMinutes(v.timeIn, null))})
              </Text>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.qrBtn} onPress={() => setQrVisitor(v)}>
                  <Text style={styles.qrText}>QR Pass</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.outBtn} onPress={() => void handleTimeOut(v)}>
                  <Text style={styles.btnText}>Time Out</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <QRPassModal
        visitor={qrVisitor}
        visible={Boolean(qrVisitor)}
        onClose={() => setQrVisitor(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  statsRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.md },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statVal: { fontSize: 22, fontWeight: '800' },
  statLbl: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  quickRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
  quickBtn: {
    flex: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  quickTitle: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  qrBtn: {
    flex: 1,
    backgroundColor: Colors.primarySoft,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  qrText: { color: Colors.primary, fontWeight: '700', fontSize: 12 },
  inBtn: {
    flex: 1,
    backgroundColor: Colors.primaryLight,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  outBtn: {
    flex: 1,
    backgroundColor: Colors.danger,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  emptyBox: { backgroundColor: Colors.surface, padding: Spacing.xl, borderRadius: Radius.md, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
});
