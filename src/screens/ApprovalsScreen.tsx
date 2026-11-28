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
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { getTodayIsoDate } from '../security/dataPrivacy';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { LeaveApplication, VisitorRecord } from '../types';

export const ApprovalsScreen: React.FC = () => {
  const { user, can } = useAuth();
  const [tab, setTab] = useState<'VISITS' | 'LEAVES'>('VISITS');
  const [visits, setVisits] = useState<VisitorRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Staff leave submission form
  const [leaveType, setLeaveType] = useState<LeaveApplication['leaveType']>('VACATION');
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [endDate, setEndDate] = useState(getTodayIsoDate());
  const [reason, setReason] = useState('');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [allVisits, allLeaves] = await Promise.all([
        visitorService.getVisitors(user),
        visitorService.getLeaveApplications(user),
      ]);
      setVisits(
        allVisits.filter(
          (v) =>
            v.status === 'PENDING_APPROVAL' ||
            v.status === 'APPROVED' ||
            v.status === 'REJECTED'
        )
      );
      setLeaves(allLeaves);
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

  const handleVisitDecision = async (visitorId: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!user) return;
    try {
      await visitorService.decideVisitApproval(user, visitorId, decision);
      await loadData();
    } catch (err) {
      Alert.alert('Authorization / Action Error', (err as Error).message);
    }
  };

  const handleLeaveDecision = async (leaveId: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!user) return;
    try {
      await visitorService.decideLeaveApplication(user, leaveId, decision);
      await loadData();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const handleSubmitLeave = async () => {
    if (!user) return;
    try {
      await visitorService.submitLeaveApplication(user, {
        leaveType,
        startDate,
        endDate,
        reason,
      });
      setReason('');
      Alert.alert('Submitted', 'Your leave application has been queued for Admin review.');
      await loadData();
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    }
  };

  const isAdmin = can('approval:decide');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Approvals & Leave"
        subtitle={
          isAdmin
            ? 'Review Visit Requests & Staff Leave Applications'
            : 'View Visit Approvals & Submit Leave Requests'
        }
      />

      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'VISITS' && styles.segmentActive]}
          onPress={() => setTab('VISITS')}
        >
          <Text style={[styles.segmentText, tab === 'VISITS' && styles.segmentTextActive]}>
            Visit Approvals ({visits.filter((v) => v.status === 'PENDING_APPROVAL').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'LEAVES' && styles.segmentActive]}
          onPress={() => setTab('LEAVES')}
        >
          <Text style={[styles.segmentText, tab === 'LEAVES' && styles.segmentTextActive]}>
            Leave Applications ({leaves.filter((l) => l.status === 'PENDING').length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {tab === 'VISITS' ? (
          visits.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No visit approval requests found.</Text>
            </View>
          ) : (
            visits.map((v) => (
              <View key={v.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{v.fullName}</Text>
                    <Text style={styles.meta}>
                      {v.badgeCode} • Visiting {v.hostEmployee} ({v.department})
                    </Text>
                  </View>
                  <StatusBadge status={v.status} />
                </View>
                <Text style={styles.detail}>Purpose: {v.purpose}</Text>
                <Text style={styles.detail}>
                  Arrival Date: {v.arrivalDate} • Requested by {v.registeredByName}
                </Text>
                {v.notes ? <Text style={styles.notes}>Note: {v.notes}</Text> : null}

                {isAdmin && v.status === 'PENDING_APPROVAL' ? (
                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.approveBtn]}
                      onPress={() => void handleVisitDecision(v.id, 'APPROVED')}
                    >
                      <Text style={styles.actionText}>Approve Visit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.rejectBtn]}
                      onPress={() => void handleVisitDecision(v.id, 'REJECTED')}
                    >
                      <Text style={styles.actionText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))
          )
        ) : (
          <>
            {!isAdmin ? (
              <View style={styles.card}>
                <Text style={styles.formHeading}>Submit Staff Leave Application</Text>
                <View style={styles.typeRow}>
                  {(['VACATION', 'SICK', 'EMERGENCY'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[styles.typeChip, leaveType === t && styles.typeChipActive]}
                      onPress={() => setLeaveType(t)}
                    >
                      <Text style={[styles.typeText, leaveType === t && styles.typeTextActive]}>
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.dateRow}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={startDate}
                    onChangeText={setStartDate}
                    placeholder="Start YYYY-MM-DD"
                  />
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    value={endDate}
                    onChangeText={setEndDate}
                    placeholder="End YYYY-MM-DD"
                  />
                </View>
                <TextInput
                  style={styles.input}
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Reason for leave"
                />
                <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitLeave}>
                  <Text style={styles.actionText}>Submit Leave Request</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {leaves.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No leave applications submitted.</Text>
              </View>
            ) : (
              leaves.map((lv) => (
                <View key={lv.id} style={styles.card}>
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.title}>{lv.staffName}</Text>
                      <Text style={styles.meta}>
                        {lv.leaveType} • {lv.department}
                      </Text>
                    </View>
                    <StatusBadge status={lv.status} />
                  </View>
                  <Text style={styles.detail}>
                    Dates: {lv.startDate} to {lv.endDate}
                  </Text>
                  <Text style={styles.detail}>Reason: {lv.reason}</Text>
                  {lv.reviewedByName ? (
                    <Text style={styles.meta}>Reviewed by {lv.reviewedByName}</Text>
                  ) : null}

                  {isAdmin && lv.status === 'PENDING' ? (
                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.approveBtn]}
                        onPress={() => void handleLeaveDecision(lv.id, 'APPROVED')}
                      >
                        <Text style={styles.actionText}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.rejectBtn]}
                        onPress={() => void handleLeaveDecision(lv.id, 'REJECTED')}
                      >
                        <Text style={styles.actionText}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  segmentWrap: {
    flexDirection: 'row',
    margin: Spacing.lg,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 6,
  },
  segmentActive: { backgroundColor: Colors.primary },
  segmentText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xxl },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
  },
  title: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  detail: { fontSize: 13, color: Colors.textPrimary, marginTop: 4 },
  notes: {
    marginTop: 6,
    fontSize: 12,
    color: Colors.warning,
    backgroundColor: Colors.warningSoft,
    padding: 6,
    borderRadius: Radius.sm,
  },
  btnRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  actionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  approveBtn: { backgroundColor: Colors.success },
  rejectBtn: { backgroundColor: Colors.danger },
  actionText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  emptyBox: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
  formHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  typeRow: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.sm },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.neutralSoft,
  },
  typeChipActive: { backgroundColor: Colors.primary },
  typeText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  typeTextActive: { color: '#fff' },
  dateRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: Colors.surfaceMuted,
    marginBottom: Spacing.sm,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 11,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
});
