import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LeaveStatus, VisitStatus } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';

type BadgeStatus = VisitStatus | LeaveStatus;

const STATUS_STYLES: Record<BadgeStatus, { bg: string; text: string; label: string }> = {
  CHECKED_IN: { bg: Colors.successSoft, text: Colors.success, label: 'INSIDE' },
  CHECKED_OUT: { bg: Colors.neutralSoft, text: Colors.neutralText, label: 'CHECKED OUT' },
  PENDING_APPROVAL: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  PENDING: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  APPROVED: { bg: Colors.primarySoft, text: Colors.primary, label: 'APPROVED' },
  REJECTED: { bg: Colors.dangerSoft, text: Colors.danger, label: 'REJECTED' },
  ARCHIVED: { bg: '#E2E8F0', text: '#475569', label: 'ARCHIVED' },
};

export const StatusBadge: React.FC<{ status: BadgeStatus }> = ({ status }) => {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.CHECKED_OUT;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
