import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
<<<<<<< HEAD
import { LeaveStatus, TaskStatus, VisitStatus } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';

type AnyStatus = VisitStatus | LeaveStatus | TaskStatus;

const MAP: Record<AnyStatus, { bg: string; text: string; label: string }> = {
  CHECKED_IN: { bg: Colors.successSoft, text: Colors.success, label: 'INSIDE' },
  CHECKED_OUT: { bg: Colors.neutralSoft, text: Colors.textSecondary, label: 'CHECKED OUT' },
  PENDING_APPROVAL: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  PENDING: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  IN_PROGRESS: { bg: Colors.primarySoft, text: Colors.primary, label: 'IN PROGRESS' },
  APPROVED: { bg: Colors.primarySoft, text: Colors.primary, label: 'APPROVED' },
  COMPLETED: { bg: Colors.successSoft, text: Colors.success, label: 'COMPLETED' },
=======
import { LeaveStatus, VisitStatus } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';

type BadgeStatus = VisitStatus | LeaveStatus;

const STATUS_STYLES: Record<BadgeStatus, { bg: string; text: string; label: string }> = {
  CHECKED_IN: { bg: Colors.successSoft, text: Colors.success, label: 'INSIDE' },
  CHECKED_OUT: { bg: Colors.neutralSoft, text: Colors.neutralText, label: 'CHECKED OUT' },
  PENDING_APPROVAL: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  PENDING: { bg: Colors.warningSoft, text: Colors.warning, label: 'PENDING' },
  APPROVED: { bg: Colors.primarySoft, text: Colors.primary, label: 'APPROVED' },
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  REJECTED: { bg: Colors.dangerSoft, text: Colors.danger, label: 'REJECTED' },
  ARCHIVED: { bg: '#E2E8F0', text: '#475569', label: 'ARCHIVED' },
};

<<<<<<< HEAD
export const StatusBadge: React.FC<{ status: AnyStatus }> = ({ status }) => {
  const cfg = MAP[status] ?? MAP.PENDING;
=======
export const StatusBadge: React.FC<{ status: BadgeStatus }> = ({ status }) => {
  const cfg = STATUS_STYLES[status] ?? STATUS_STYLES.CHECKED_OUT;
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
<<<<<<< HEAD
  badge: { paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  text: { fontSize: 10, fontWeight: '800', letterSpacing: 0.3 },
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
});
