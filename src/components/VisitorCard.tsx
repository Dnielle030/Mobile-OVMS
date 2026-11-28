import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PublicUser, VisitorRecord } from '../types';
import {
  computeStayDurationMinutes,
  formatDuration,
  formatTimeShort,
  getDisplayContact,
} from '../security/dataPrivacy';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { StatusBadge } from './StatusBadge';

interface VisitorCardProps {
  visitor: VisitorRecord;
  viewer: PublicUser | null;
  onPressQr?: (visitor: VisitorRecord) => void;
  onCheckOut?: (visitor: VisitorRecord) => void;
  onCheckIn?: (visitor: VisitorRecord) => void;
  onEdit?: (visitor: VisitorRecord) => void;
  onArchive?: (visitor: VisitorRecord) => void;
}

export const VisitorCard: React.FC<VisitorCardProps> = ({
  visitor,
  viewer,
  onPressQr,
  onCheckOut,
  onCheckIn,
  onEdit,
  onArchive,
}) => {
  const duration = computeStayDurationMinutes(visitor.timeIn, visitor.timeOut);
  const maskedOrFullContact = getDisplayContact(visitor, viewer);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.identity}>
          <Text style={styles.name}>{visitor.fullName}</Text>
          <Text style={styles.badgeCode}>
            {visitor.badgeCode} • {visitor.checkInMethod === 'QR_CODE' ? 'QR Pass' : 'Manual'}
          </Text>
        </View>
        <StatusBadge status={visitor.status} />
      </View>

      <View style={styles.metaGrid}>
        <View style={styles.metaRow}>
          <Ionicons name="business-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.metaText}>
            Visiting {visitor.hostEmployee} ({visitor.department})
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="document-text-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.metaText}>{visitor.purpose}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="call-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.metaText}>
            {maskedOrFullContact}
            {visitor.companyOrAddress ? ` • ${visitor.companyOrAddress}` : ''}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color={Colors.textSecondary} />
          <Text style={styles.metaText}>
            {visitor.arrivalDate} • In: {formatTimeShort(visitor.timeIn)} • Out:{' '}
            {formatTimeShort(visitor.timeOut)}
            {visitor.timeIn ? ` (${formatDuration(duration)})` : ''}
          </Text>
        </View>
      </View>

      {visitor.notes ? (
        <Text style={styles.notes}>Note: {visitor.notes}</Text>
      ) : null}

      <View style={styles.actionsRow}>
        {onPressQr ? (
          <TouchableOpacity
            style={[styles.btn, styles.secondaryBtn]}
            onPress={() => onPressQr(visitor)}
          >
            <Ionicons name="qr-code-outline" size={15} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>QR Pass</Text>
          </TouchableOpacity>
        ) : null}

        {onCheckIn && visitor.status === 'APPROVED' ? (
          <TouchableOpacity
            style={[styles.btn, styles.primaryBtn]}
            onPress={() => onCheckIn(visitor)}
          >
            <Ionicons name="enter-outline" size={15} color="#fff" />
            <Text style={styles.primaryBtnText}>Check In</Text>
          </TouchableOpacity>
        ) : null}

        {onCheckOut && visitor.status === 'CHECKED_IN' ? (
          <TouchableOpacity
            style={[styles.btn, styles.dangerBtn]}
            onPress={() => onCheckOut(visitor)}
          >
            <Ionicons name="exit-outline" size={15} color="#fff" />
            <Text style={styles.primaryBtnText}>Time Out</Text>
          </TouchableOpacity>
        ) : null}

        {onEdit && visitor.status !== 'ARCHIVED' ? (
          <TouchableOpacity
            style={[styles.btn, styles.neutralBtn]}
            onPress={() => onEdit(visitor)}
          >
            <Ionicons name="create-outline" size={15} color={Colors.textPrimary} />
            <Text style={styles.neutralBtnText}>Edit</Text>
          </TouchableOpacity>
        ) : null}

        {onArchive &&
        visitor.status !== 'CHECKED_IN' &&
        visitor.status !== 'ARCHIVED' ? (
          <TouchableOpacity
            style={[styles.btn, styles.neutralBtn]}
            onPress={() => onArchive(visitor)}
          >
            <Ionicons name="archive-outline" size={15} color={Colors.textSecondary} />
            <Text style={styles.neutralBtnText}>Archive</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  identity: {
    flex: 1,
    paddingRight: Spacing.sm,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  badgeCode: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  metaGrid: {
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  notes: {
    marginTop: Spacing.sm,
    fontSize: 12,
    color: Colors.warning,
    backgroundColor: Colors.warningSoft,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.sm,
  },
  primaryBtn: {
    backgroundColor: Colors.primaryLight,
  },
  dangerBtn: {
    backgroundColor: Colors.danger,
  },
  secondaryBtn: {
    backgroundColor: Colors.primarySoft,
  },
  neutralBtn: {
    backgroundColor: Colors.neutralSoft,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryBtnText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  neutralBtnText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
});
