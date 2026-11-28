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
import { StatCard } from '../components/StatCard';
import { VisitorCard } from '../components/VisitorCard';
import { QRPassModal } from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { getTodayIsoDate } from '../security/dataPrivacy';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { VisitorRecord } from '../types';

export const ReceptionistDashboardScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedQrVisitor, setSelectedQrVisitor] = useState<VisitorRecord | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const list = await visitorService.getVisitors(user);
      setVisitors(list);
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
  const currentInside = visitors.filter((v) => v.status === 'CHECKED_IN');
  const todaysCount = visitors.filter((v) => v.arrivalDate === today).length;
  const pendingApprovals = visitors.filter((v) => v.status === 'PENDING_APPROVAL').length;
  const approvedWaiting = visitors.filter((v) => v.status === 'APPROVED');

  const handleCheckOut = async (visitor: VisitorRecord) => {
    if (!user) return;
    try {
      await visitorService.checkOutVisitor(user, visitor.id, 'MANUAL');
      Alert.alert('Checked Out', `${visitor.fullName} has been timed out.`);
      await loadData();
    } catch (err) {
      Alert.alert('Action Failed', (err as Error).message);
    }
  };

  const handleCheckIn = async (visitor: VisitorRecord) => {
    if (!user) return;
    try {
      await visitorService.checkInVisitor(user, visitor.id, 'MANUAL');
      Alert.alert('Checked In', `${visitor.fullName} is now inside the office.`);
      await loadData();
    } catch (err) {
      Alert.alert('Action Failed', (err as Error).message);
    }
  };

  const handleQrScan = async (payload: string) => {
    if (!user) return;
    try {
      const res = await visitorService.processQrScan(user, payload);
      setSelectedQrVisitor(null);
      Alert.alert(
        res.action === 'CHECKED_IN' ? 'QR Check-In Success' : 'QR Time-Out Success',
        `${res.visitor.fullName} (${res.visitor.badgeCode}) has been ${
          res.action === 'CHECKED_IN' ? 'checked in' : 'checked out'
        }.`
      );
      await loadData();
    } catch (err) {
      Alert.alert('QR Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Front Desk Dashboard"
        subtitle={`Welcome, ${user?.fullName ?? 'Staff'} • ${today}`}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.statsRow}>
          <StatCard
            label="Inside Office"
            value={currentInside.length}
            icon="people"
            tint={Colors.success}
            backgroundTint={Colors.successSoft}
          />
          <StatCard
            label="Today's Visits"
            value={todaysCount}
            icon="calendar-outline"
            tint={Colors.primary}
            backgroundTint={Colors.primarySoft}
          />
          <StatCard
            label="Pending Approval"
            value={pendingApprovals}
            icon="hourglass-outline"
            tint={Colors.warning}
            backgroundTint={Colors.warningSoft}
          />
        </View>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.primary }]}
            onPress={() => navigation.navigate('Register')}
          >
            <Ionicons name="person-add-outline" size={22} color="#fff" />
            <Text style={styles.quickBtnTitle}>Register Visitor</Text>
            <Text style={styles.quickBtnSub}>Manual entry or pass</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.accent }]}
            onPress={() => navigation.navigate('Register', { initialMode: 'QR_SCAN' })}
          >
            <Ionicons name="qr-code-outline" size={22} color="#fff" />
            <Text style={styles.quickBtnTitle}>QR Check-In / Out</Text>
            <Text style={styles.quickBtnSub}>Scan visitor badge</Text>
          </TouchableOpacity>
        </View>

        {approvedWaiting.length > 0 ? (
          <>
            <Text style={styles.sectionTitle}>
              Approved & Ready to Check In ({approvedWaiting.length})
            </Text>
            {approvedWaiting.map((v) => (
              <VisitorCard
                key={v.id}
                visitor={v}
                viewer={user}
                onCheckIn={handleCheckIn}
                onPressQr={setSelectedQrVisitor}
              />
            ))}
          </>
        ) : null}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Currently Inside ({currentInside.length})</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Current')}>
            <Text style={styles.seeAll}>View All</Text>
          </TouchableOpacity>
        </View>

        {currentInside.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No active visitors inside the office right now.</Text>
          </View>
        ) : (
          currentInside.slice(0, 4).map((v) => (
            <VisitorCard
              key={v.id}
              visitor={v}
              viewer={user}
              onCheckOut={handleCheckOut}
              onPressQr={setSelectedQrVisitor}
            />
          ))
        )}
      </ScrollView>

      <QRPassModal
        visitor={selectedQrVisitor}
        visible={Boolean(selectedQrVisitor)}
        onClose={() => setSelectedQrVisitor(null)}
        onSimulateScan={handleQrScan}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primaryLight,
    marginBottom: Spacing.sm,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  quickBtn: {
    flex: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  quickBtnTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: Spacing.sm,
  },
  quickBtnSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11,
    marginTop: 2,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
});
