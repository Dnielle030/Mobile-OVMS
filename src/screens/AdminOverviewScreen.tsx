import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { formatDuration } from '../security/dataPrivacy';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { ReportPeriod, VisitorReport } from '../types';

export const AdminOverviewScreen: React.FC = () => {
  const { user } = useAuth();
  const [period, setPeriod] = useState<ReportPeriod>('DAILY');
  const [report, setReport] = useState<VisitorReport | null>(null);
  const [campusSummary, setCampusSummary] = useState({
    schedules: 0,
    openTasks: 0,
    activePresent: 0,
    students: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(
    async (p: ReportPeriod) => {
      if (!user) return;
      try {
        const [rep, campus] = await Promise.all([
          hubService.generateReport(user, p),
          hubService.getCampusData(user),
        ]);
        setReport(rep);
        setCampusSummary({
          schedules: campus.schedules.length,
          openTasks: campus.tasks.filter((t) => t.status !== 'COMPLETED').length,
          activePresent: campus.attendance.filter((a) => !a.timeOut).length,
          students: campus.students.length,
        });
      } catch (err) {
        Alert.alert('Error', (err as Error).message);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      void loadOverview(period);
    }, [loadOverview, period])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOverview(period);
    setRefreshing(false);
  };

  const exportReport = async () => {
    if (!report) return;
    const text = [
      `VISITOR REPORT (${report.period})`,
      `Range: ${report.startDate} to ${report.endDate}`,
      `Total: ${report.totalVisitors} | Inside: ${report.currentlyInside} | Checked Out: ${report.checkedOutCount}`,
      `QR / Manual: ${report.qrCheckInCount} / ${report.manualCheckInCount}`,
      `Avg Stay: ${formatDuration(report.averageDurationMinutes)}`,
      ...report.byDepartment.map((d) => `- ${d.department}: ${d.count}`),
    ].join('\n');
    await Share.share({ message: text });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Admin Control Center"
        subtitle={`${user?.fullName ?? ''} (${user?.department ?? ''})`}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.sectionTitle}>Campus & BSIT 3-6 Summary</Text>
        <View style={styles.grid}>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{campusSummary.students}</Text>
            <Text style={styles.statLbl}>Students</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{campusSummary.activePresent}</Text>
            <Text style={styles.statLbl}>Active Time-Ins</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{campusSummary.openTasks}</Text>
            <Text style={styles.statLbl}>Open Tasks</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statVal}>{campusSummary.schedules}</Text>
            <Text style={styles.statLbl}>Schedule Slots</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.reportHead}>
            <View>
              <Text style={styles.cardTitle}>Visitor Reports</Text>
              <Text style={styles.cardSub}>
                {report ? `${report.startDate} → ${report.endDate}` : ''}
              </Text>
            </View>
            <TouchableOpacity style={styles.exportBtn} onPress={exportReport}>
              <Ionicons name="share-outline" size={16} color={Colors.primary} />
              <Text style={styles.exportText}>Export</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.periodRow}>
            {(['DAILY', 'WEEKLY', 'MONTHLY'] as ReportPeriod[]).map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.periodBtn, period === p && styles.periodActive]}
                onPress={() => {
                  setPeriod(p);
                  void loadOverview(p);
                }}
              >
                <Text style={[styles.periodText, period === p && styles.periodTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {report ? (
            <>
              <View style={styles.grid}>
                <View style={styles.metric}>
                  <Text style={styles.mVal}>{report.totalVisitors}</Text>
                  <Text style={styles.mLbl}>Total Visitors</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.mVal}>{report.currentlyInside}</Text>
                  <Text style={styles.mLbl}>Inside Now</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.mVal}>{formatDuration(report.averageDurationMinutes)}</Text>
                  <Text style={styles.mLbl}>Avg Stay</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.mVal}>
                    {report.qrCheckInCount}/{report.manualCheckInCount}
                  </Text>
                  <Text style={styles.mLbl}>QR / Manual</Text>
                </View>
              </View>

              <Text style={styles.subHead}>By Department</Text>
              {report.byDepartment.map((d) => (
                <View key={d.department} style={styles.deptRow}>
                  <Text style={styles.deptName}>{d.department}</Text>
                  <Text style={styles.deptCount}>{d.count}</Text>
                </View>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.md },
  statBox: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statVal: { fontSize: 22, fontWeight: '800', color: Colors.primary },
  statLbl: { fontSize: 12, color: Colors.textSecondary },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reportHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  cardTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  cardSub: { fontSize: 12, color: Colors.textSecondary },
  exportBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primarySoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: Radius.sm },
  exportText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  periodRow: { flexDirection: 'row', backgroundColor: Colors.surfaceMuted, padding: 4, borderRadius: Radius.sm, marginBottom: Spacing.md },
  periodBtn: { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 6 },
  periodActive: { backgroundColor: Colors.primary },
  periodText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  periodTextActive: { color: '#fff' },
  metric: { width: '48%', backgroundColor: Colors.surfaceMuted, borderRadius: Radius.sm, padding: Spacing.md },
  mVal: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  mLbl: { fontSize: 11, color: Colors.textSecondary },
  subHead: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.xs },
  deptRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: Colors.border },
  deptName: { fontSize: 13, color: Colors.textPrimary },
  deptCount: { fontSize: 13, fontWeight: '700', color: Colors.primary },
});
