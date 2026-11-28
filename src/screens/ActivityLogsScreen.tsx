import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeShort } from '../security/dataPrivacy';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { ActivityLog } from '../types';

const TARGET_FILTERS: Array<ActivityLog['targetType'] | 'ALL'> = [
  'ALL',
  'VISITOR',
  'SESSION',
  'STAFF',
  'LEAVE',
  'REPORT',
  'SYSTEM',
];

export const ActivityLogsScreen: React.FC = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filter, setFilter] = useState<ActivityLog['targetType'] | 'ALL'>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const loadLogs = useCallback(async () => {
    if (!user) return;
    try {
      const data = await visitorService.getActivityLogs(user);
      setLogs(data);
    } catch (err) {
      Alert.alert('Access Denied', (err as Error).message);
    }
  }, [user]);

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

  const filtered = filter === 'ALL' ? logs : logs.filter((l) => l.targetType === filter);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Security Activity Logs"
        subtitle="Immutable audit trail of registrations, edits & check-outs"
      />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TARGET_FILTERS.map((item) => (
            <TouchableOpacity
              key={item}
              style={[styles.chip, filter === item && styles.chipActive]}
              onPress={() => setFilter(item)}
            >
              <Text style={[styles.chipText, filter === item && styles.chipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.topRow}>
              <Text style={styles.action}>{item.action}</Text>
              <Text style={styles.time}>{formatDateTimeShort(item.timestamp)}</Text>
            </View>
            <Text style={styles.summary}>{item.summary}</Text>
            <Text style={styles.actor}>
              Actor: {item.actorName} ({item.actorRole}) • Target: {item.targetType}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No activity logs recorded for this category.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  filterBar: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.neutralSoft,
    marginRight: 8,
  },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: Spacing.sm,
  },
  action: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  time: { fontSize: 11, color: Colors.textMuted },
  summary: { fontSize: 13, color: Colors.textPrimary, fontWeight: '500', marginTop: 4 },
  actor: { fontSize: 11, color: Colors.textSecondary, marginTop: 6 },
  empty: { padding: Spacing.xl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
});
