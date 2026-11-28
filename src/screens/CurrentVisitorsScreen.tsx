import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { VisitorCard } from '../components/VisitorCard';
import { QRPassModal } from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { visitorService } from '../services/visitorService';
import { Colors, Spacing } from '../theme/tokens';
import { VisitorRecord } from '../types';

export const CurrentVisitorsScreen: React.FC = () => {
  const { user } = useAuth();
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [qrVisitor, setQrVisitor] = useState<VisitorRecord | null>(null);

  const loadCurrent = useCallback(async () => {
    if (!user) return;
    try {
      const list = await visitorService.getCurrentVisitors(user);
      setVisitors(list);
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void loadCurrent();
    }, [loadCurrent])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCurrent();
    setRefreshing(false);
  };

  const handleTimeOut = (visitor: VisitorRecord) => {
    if (!user) return;
    Alert.alert(
      'Confirm Visitor Time-Out',
      `Record departure time for ${visitor.fullName} (${visitor.badgeCode})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Record Time-Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await visitorService.checkOutVisitor(user, visitor.id, 'MANUAL');
              await loadCurrent();
            } catch (err) {
              Alert.alert('Error', (err as Error).message);
            }
          },
        },
      ]
    );
  };

  const handleQrCheckout = async (payload: string) => {
    if (!user) return;
    try {
      const res = await visitorService.processQrScan(user, payload);
      setQrVisitor(null);
      Alert.alert('Time-Out Recorded', `${res.visitor.fullName} signed out via QR pass.`);
      await loadCurrent();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Current Visitors"
        subtitle={`${visitors.length} guest(s) actively inside the office`}
      />

      <FlatList
        data={visitors}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        renderItem={({ item }) => (
          <VisitorCard
            visitor={item}
            viewer={user}
            onCheckOut={handleTimeOut}
            onPressQr={setQrVisitor}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Office Floor Clear</Text>
            <Text style={styles.emptySub}>
              All registered visitors have checked out.
            </Text>
          </View>
        }
      />

      <QRPassModal
        visitor={qrVisitor}
        visible={Boolean(qrVisitor)}
        onClose={() => setQrVisitor(null)}
        onSimulateScan={handleQrCheckout}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  list: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  empty: {
    marginTop: Spacing.xxl,
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: 13, color: Colors.textSecondary, marginTop: 4 },
});
