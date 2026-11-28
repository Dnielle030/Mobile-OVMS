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
import { QRPassModal } from '../components/QRPassModal';
import { EditVisitorModal } from '../components/EditVisitorModal';
import { useAuth } from '../context/AuthContext';
import { formatTimeShort, getDisplayContact, getTodayIsoDate } from '../security/dataPrivacy';
import { VisitorFormInput } from '../security/validation';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { LeaveApplication, VisitorRecord } from '../types';

export const VisitorLogsApprovalsScreen: React.FC = () => {
  const { user, can } = useAuth();
  const [subTab, setSubTab] = useState<'LOGS' | 'APPROVALS'>('LOGS');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [qrVisitor, setQrVisitor] = useState<VisitorRecord | null>(null);
  const [editingVisitor, setEditingVisitor] = useState<VisitorRecord | null>(null);
  const [leaveReason, setLeaveReason] = useState('');

  const loadAll = useCallback(async () => {
    if (!user) return;
    try {
      const [vis, lvs] = await Promise.all([
        hubService.getVisitors(user, { search, date: dateFilter }),
        hubService.getLeaves(user),
      ]);
      setVisitors(vis);
      setLeaves(lvs);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }, [user, search, dateFilter]);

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

  const handleSaveEdit = async (id: string, updates: VisitorFormInput, reason: string) => {
    if (!user) return;
    await hubService.editVisitorRecord(user, id, updates, reason);
    Alert.alert('Saved', 'Authorized edit recorded in Activity Logs.');
    await loadAll();
  };

  const today = getTodayIsoDate();
  const pendingVisits = visitors.filter((v) => v.status === 'PENDING_APPROVAL');

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Visitor Logs & Approvals"
        subtitle={can('visitor:view_unmasked_pii') ? 'Admin Unmasked View' : 'Staff Masked Privacy View'}
      />

      <View style={styles.segRow}>
        <TouchableOpacity
          style={[styles.segBtn, subTab === 'LOGS' && styles.segActive]}
          onPress={() => setSubTab('LOGS')}
        >
          <Text style={[styles.segText, subTab === 'LOGS' && styles.segTextActive]}>
            All Records ({visitors.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, subTab === 'APPROVALS' && styles.segActive]}
          onPress={() => setSubTab('APPROVALS')}
        >
          <Text style={[styles.segText, subTab === 'APPROVALS' && styles.segTextActive]}>
            Approvals ({pendingVisits.length + leaves.filter((l) => l.status === 'PENDING').length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {subTab === 'LOGS' ? (
          <>
            <View style={styles.filterBox}>
              <TextInput
                style={styles.input}
                value={search}
                onChangeText={setSearch}
                placeholder="Search name, badge, host, department..."
              />
              <View style={styles.dateRow}>
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  value={dateFilter}
                  onChangeText={setDateFilter}
                  placeholder="Date YYYY-MM-DD"
                />
                <TouchableOpacity
                  style={styles.todayBtn}
                  onPress={() => setDateFilter(dateFilter === today ? '' : today)}
                >
                  <Text style={styles.todayText}>{dateFilter === today ? 'Clear' : 'Today'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {visitors.map((v) => (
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
                  Contact: {getDisplayContact(v, user)} • {v.arrivalDate} • In:{' '}
                  {formatTimeShort(v.timeIn)} / Out: {formatTimeShort(v.timeOut)}
                </Text>

                <View style={styles.actions}>
                  <TouchableOpacity style={styles.smBtn} onPress={() => setQrVisitor(v)}>
                    <Text style={styles.smBtnText}>QR Pass</Text>
                  </TouchableOpacity>
                  {can('visitor:checkin_checkout') && v.status === 'CHECKED_IN' ? (
                    <TouchableOpacity
                      style={[styles.smBtn, { backgroundColor: Colors.dangerSoft }]}
                      onPress={async () => {
                        if (!user) return;
                        await hubService.checkOutVisitor(user, v.id, 'MANUAL');
                        await loadAll();
                      }}
                    >
                      <Text style={[styles.smBtnText, { color: Colors.danger }]}>Time Out</Text>
                    </TouchableOpacity>
                  ) : null}
                  {can('visitor:edit') && v.status !== 'ARCHIVED' ? (
                    <TouchableOpacity style={styles.smBtn} onPress={() => setEditingVisitor(v)}>
                      <Text style={styles.smBtnText}>Edit</Text>
                    </TouchableOpacity>
                  ) : null}
                  {can('visitor:archive') && v.status !== 'CHECKED_IN' && v.status !== 'ARCHIVED' ? (
                    <TouchableOpacity
                      style={styles.smBtn}
                      onPress={async () => {
                        if (!user) return;
                        await hubService.archiveSingleVisitor(user, v.id);
                        await loadAll();
                      }}
                    >
                      <Text style={styles.smBtnText}>Archive</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            ))}
          </>
        ) : (
          <>
            <Text style={styles.secHeading}>Visit Approval Requests ({pendingVisits.length})</Text>
            {pendingVisits.length === 0 ? (
              <Text style={styles.empty}>No pending visit approvals.</Text>
            ) : (
              pendingVisits.map((v) => (
                <View key={v.id} style={styles.card}>
                  <View style={styles.rowTop}>
                    <Text style={styles.name}>{v.fullName}</Text>
                    <StatusBadge status={v.status} />
                  </View>
                  <Text style={styles.meta}>
                    {v.department} • Host: {v.hostEmployee} • {v.purpose}
                  </Text>
                  {can('approval:decide') ? (
                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={[styles.smBtn, { backgroundColor: Colors.success }]}
                        onPress={async () => {
                          if (!user) return;
                          await hubService.decideVisitApproval(user, v.id, 'APPROVED');
                          await loadAll();
                        }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Approve</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.smBtn, { backgroundColor: Colors.danger }]}
                        onPress={async () => {
                          if (!user) return;
                          await hubService.decideVisitApproval(user, v.id, 'REJECTED');
                          await loadAll();
                        }}
                      >
                        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Reject</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))
            )}

            <Text style={styles.secHeading}>Staff Leave Applications ({leaves.length})</Text>
            {!can('approval:decide') && user ? (
              <View style={styles.card}>
                <TextInput
                  style={styles.input}
                  value={leaveReason}
                  onChangeText={setLeaveReason}
                  placeholder="Submit leave reason..."
                />
                <TouchableOpacity
                  style={[styles.smBtn, { backgroundColor: Colors.primary, marginTop: 8 }]}
                  onPress={async () => {
                    try {
                      await hubService.submitLeave(user, {
                        leaveType: 'VACATION',
                        startDate: today,
                        endDate: today,
                        reason: leaveReason,
                      });
                      setLeaveReason('');
                      await loadAll();
                    } catch (err) {
                      Alert.alert('Error', (err as Error).message);
                    }
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Submit Leave</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {leaves.map((lv) => (
              <View key={lv.id} style={styles.card}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{lv.staffName} ({lv.department})</Text>
                  <StatusBadge status={lv.status} />
                </View>
                <Text style={styles.meta}>
                  {lv.leaveType} • {lv.startDate} to {lv.endDate} • {lv.reason}
                </Text>
                {can('approval:decide') && lv.status === 'PENDING' ? (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={[styles.smBtn, { backgroundColor: Colors.success }]}
                      onPress={async () => {
                        if (!user) return;
                        await hubService.decideLeave(user, lv.id, 'APPROVED');
                        await loadAll();
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.smBtn, { backgroundColor: Colors.danger }]}
                      onPress={async () => {
                        if (!user) return;
                        await hubService.decideLeave(user, lv.id, 'REJECTED');
                        await loadAll();
                      }}
                    >
                      <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <QRPassModal visitor={qrVisitor} visible={Boolean(qrVisitor)} onClose={() => setQrVisitor(null)} />
      <EditVisitorModal
        visitor={editingVisitor}
        visible={Boolean(editingVisitor)}
        onClose={() => setEditingVisitor(null)}
        onSave={handleSaveEdit}
      />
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
  filterBox: { gap: Spacing.sm, marginBottom: Spacing.md },
  dateRow: { flexDirection: 'row', gap: Spacing.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 8, backgroundColor: Colors.surface },
  todayBtn: { paddingHorizontal: 14, justifyContent: 'center', borderRadius: Radius.sm, backgroundColor: Colors.primarySoft },
  todayText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs, marginTop: Spacing.sm },
  smBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.sm, backgroundColor: Colors.neutralSoft, alignItems: 'center' },
  smBtnText: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  secHeading: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginVertical: Spacing.sm },
  empty: { fontSize: 12, color: Colors.textSecondary, marginBottom: Spacing.md },
});
