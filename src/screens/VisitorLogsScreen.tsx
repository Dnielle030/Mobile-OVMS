import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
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
import { VisitorCard } from '../components/VisitorCard';
import { QRPassModal } from '../components/QRPassModal';
import { EditVisitorModal } from '../components/EditVisitorModal';
import { useAuth } from '../context/AuthContext';
import { getTodayIsoDate } from '../security/dataPrivacy';
import { VisitorFormInput } from '../security/validation';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { VisitStatus, VisitorRecord } from '../types';

const STATUS_FILTERS: Array<{ key: VisitStatus | 'ALL'; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'CHECKED_IN', label: 'Inside' },
  { key: 'CHECKED_OUT', label: 'Checked Out' },
  { key: 'PENDING_APPROVAL', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'ARCHIVED', label: 'Archived' },
];

export const VisitorLogsScreen: React.FC = () => {
  const { user, can } = useAuth();
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<VisitStatus | 'ALL'>('ALL');
  const [records, setRecords] = useState<VisitorRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [qrVisitor, setQrVisitor] = useState<VisitorRecord | null>(null);
  const [editingVisitor, setEditingVisitor] = useState<VisitorRecord | null>(null);

  const loadLogs = useCallback(async () => {
    if (!user) return;
    try {
      const list = await visitorService.getVisitors(user, {
        search,
        date: dateFilter,
        status: statusFilter,
      });
      setRecords(list);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }, [user, search, dateFilter, statusFilter]);

  useFocusEffect(
    useCallback(() => {
      void loadLogs();
    }, [loadLogs])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLogs();
    setRefreshing(false);
  };

  const handleSaveEdit = async (visitorId: string, updates: VisitorFormInput, reason: string) => {
    if (!user) return;
    await visitorService.editVisitorRecord(user, visitorId, updates, reason);
    Alert.alert('Updated', 'Authorized record edit saved and logged.');
    await loadLogs();
  };

  const handleArchive = (visitor: VisitorRecord) => {
    if (!user) return;
    Alert.alert(
      'Archive Visitor Record',
      `Move ${visitor.fullName} (${visitor.badgeCode}) to read-only archive?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          onPress: async () => {
            try {
              await visitorService.archiveSingleVisitor(user, visitor.id);
              await loadLogs();
            } catch (err) {
              Alert.alert('Archive Error', (err as Error).message);
            }
          },
        },
      ]
    );
  };

  const handleTimeOut = async (visitor: VisitorRecord) => {
    if (!user) return;
    try {
      await visitorService.checkOutVisitor(user, visitor.id, 'MANUAL');
      await loadLogs();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  const today = getTodayIsoDate();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Visitor Logs & Search"
        subtitle={
          can('visitor:view_unmasked_pii')
            ? 'Administrator View (Unmasked PII & Audit Edit)'
            : 'Staff View (Privacy-Masked Contact Info)'
        }
      />

      <View style={styles.filterPanel}>
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color={Colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, badge, host, department..."
            returnKeyType="search"
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.dateRow}>
          <TextInput
            style={styles.dateInput}
            value={dateFilter}
            onChangeText={setDateFilter}
            placeholder="Date YYYY-MM-DD (optional)"
          />
          <TouchableOpacity
            style={[styles.todayBtn, dateFilter === today && styles.todayBtnActive]}
            onPress={() => setDateFilter(dateFilter === today ? '' : today)}
          >
            <Text style={[styles.todayText, dateFilter === today && styles.todayTextActive]}>
              Today
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusScroll}>
          {STATUS_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.statusChip, statusFilter === f.key && styles.statusChipActive]}
              onPress={() => setStatusFilter(f.key)}
            >
              <Text
                style={[
                  styles.statusChipText,
                  statusFilter === f.key && styles.statusChipTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <VisitorCard
            visitor={item}
            viewer={user}
            onPressQr={setQrVisitor}
            onCheckOut={can('visitor:checkin_checkout') ? handleTimeOut : undefined}
            onEdit={can('visitor:edit') ? setEditingVisitor : undefined}
            onArchive={can('visitor:archive') ? handleArchive : undefined}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No visitor records match the current filters.</Text>
          </View>
        }
      />

      <QRPassModal
        visitor={qrVisitor}
        visible={Boolean(qrVisitor)}
        onClose={() => setQrVisitor(null)}
      />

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
  filterPanel: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 9,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  dateRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dateInput: {
    flex: 1,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  todayBtn: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Colors.neutralSoft,
  },
  todayBtnActive: {
    backgroundColor: Colors.primary,
  },
  todayText: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
  todayTextActive: { color: '#fff' },
  statusScroll: { flexGrow: 0 },
  statusChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.neutralSoft,
    marginRight: 8,
  },
  statusChipActive: { backgroundColor: Colors.primary },
  statusChipText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  statusChipTextActive: { color: '#fff' },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  empty: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
});
