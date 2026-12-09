import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LeaveStatus, VisitStatus } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';

type AnyStatus = VisitStatus | LeaveStatus;

const MAP: Record<AnyStatus, { bg: string; text: string; label: string }> = {
  CHECKED_IN: { bg: Colors.successSoft, text: Colors.success, label: 'INSIDE' },
  CHECKED_OUT: { bg: Colors.neutralSoft, text: Colors.textSecondary, label: 'CHECKED OUT' },
<<<<<<< HEAD
  PENDING_APPROVAL: { bg: Colors.warningSoft, text: Colors.warning, label: 'AWAITING APPROVAL' },
=======
  PENDING_APPROVAL: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  AWAITING_CHECK_IN: { bg: Colors.warningSoft, text: Colors.warning, label: 'AWAITING CHECK-IN' },
>>>>>>> 83866fca33218636e77dcceb8dc45b8e6281d2f9
  PENDING: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  APPROVED: { bg: Colors.primarySoft, text: Colors.primary, label: 'APPROVED' },
  REJECTED: { bg: Colors.dangerSoft, text: Colors.danger, label: 'REJECTED' },
  ARCHIVED: { bg: '#E2E8F0', text: '#475569', label: 'ARCHIVED' },
};

export const StatusBadge: React.FC<{ status: AnyStatus }> = ({ status }) => {
  const cfg = MAP[status] ?? MAP.PENDING;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  text: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },
});
