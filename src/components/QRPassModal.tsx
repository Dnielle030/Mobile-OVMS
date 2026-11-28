import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { VisitorRecord } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { StatusBadge } from './StatusBadge';

interface QRPassModalProps {
  visitor: VisitorRecord | null;
  visible: boolean;
  onClose: () => void;
  onSimulateScan?: (qrPayload: string) => void;
}

export const QRPassModal: React.FC<QRPassModalProps> = ({
  visitor,
  visible,
  onClose,
  onSimulateScan,
}) => {
  if (!visitor) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Digital Visitor Pass</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Close QR pass">
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.qrBox}>
            <QRCode value={visitor.qrPayload} size={180} color={Colors.textPrimary} />
          </View>

          <Text style={styles.visitorName}>{visitor.fullName}</Text>
          <Text style={styles.meta}>
            Badge {visitor.badgeCode} • {visitor.department}
          </Text>
          <View style={styles.statusWrap}>
            <StatusBadge status={visitor.status} />
          </View>

          <View style={styles.payloadBox}>
            <Text style={styles.payloadLabel}>Signed Payload (Integrity Verified)</Text>
            <Text style={styles.payloadText} selectable>
              {visitor.qrPayload}
            </Text>
          </View>

          {onSimulateScan &&
          (visitor.status === 'APPROVED' || visitor.status === 'CHECKED_IN') ? (
            <TouchableOpacity
              style={styles.scanBtn}
              onPress={() => onSimulateScan(visitor.qrPayload)}
            >
              <Ionicons name="scan-outline" size={18} color="#fff" />
              <Text style={styles.scanBtnText}>
                {visitor.status === 'CHECKED_IN'
                  ? 'Scan QR to Time Out'
                  : 'Scan QR to Check In'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  qrBox: {
    padding: Spacing.md,
    backgroundColor: '#fff',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  visitorName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  meta: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusWrap: {
    marginTop: Spacing.sm,
  },
  payloadBox: {
    width: '100%',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  payloadLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  payloadText: {
    fontSize: 11,
    color: Colors.textPrimary,
    fontFamily: 'monospace',
  },
  scanBtn: {
    width: '100%',
    marginTop: Spacing.md,
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  scanBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  closeBtn: {
    width: '100%',
    marginTop: Spacing.sm,
    paddingVertical: 11,
    borderRadius: Radius.sm,
    backgroundColor: Colors.neutralSoft,
    alignItems: 'center',
  },
  closeBtnText: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
});
