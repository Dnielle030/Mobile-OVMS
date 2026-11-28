import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { VisitorRecord } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { StatusBadge } from './StatusBadge';

<<<<<<< HEAD
export const QRPassModal: React.FC<{
  visitor: VisitorRecord | null;
  visible: boolean;
  onClose: () => void;
  onScanAction?: (payload: string) => void;
}> = ({ visitor, visible, onClose, onScanAction }) => {
  if (!visitor) return null;
=======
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

>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Digital Visitor Pass</Text>
<<<<<<< HEAD
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.qrWrap}>
            <QRCode value={visitor.qrPayload} size={170} color={Colors.textPrimary} />
          </View>
          <Text style={styles.name}>{visitor.fullName}</Text>
          <Text style={styles.meta}>
            {visitor.badgeCode} • {visitor.department}
          </Text>
          <View style={{ marginTop: 6 }}>
            <StatusBadge status={visitor.status} />
          </View>
          <View style={styles.payloadBox}>
            <Text style={styles.payloadLbl}>Signed QR Payload</Text>
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
            <Text style={styles.payloadText} selectable>
              {visitor.qrPayload}
            </Text>
          </View>
<<<<<<< HEAD
          {onScanAction && (visitor.status === 'APPROVED' || visitor.status === 'CHECKED_IN') ? (
            <TouchableOpacity style={styles.scanBtn} onPress={() => onScanAction(visitor.qrPayload)}>
              <Text style={styles.scanText}>
                {visitor.status === 'CHECKED_IN' ? 'Scan QR to Time Out' : 'Scan QR to Check In'}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
=======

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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
<<<<<<< HEAD
    backgroundColor: 'rgba(15,23,42,0.55)',
=======
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
<<<<<<< HEAD
    maxWidth: 360,
=======
    maxWidth: 380,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
<<<<<<< HEAD
  header: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.md },
  title: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  qrWrap: { padding: Spacing.md, backgroundColor: '#fff', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  name: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, marginTop: Spacing.md },
  meta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  payloadBox: {
    width: '100%',
    backgroundColor: Colors.surfaceMuted,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
<<<<<<< HEAD
  payloadLbl: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary },
  payloadText: { fontSize: 11, color: Colors.textPrimary, fontFamily: 'monospace', marginTop: 2 },
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  scanBtn: {
    width: '100%',
    marginTop: Spacing.md,
    backgroundColor: Colors.accent,
<<<<<<< HEAD
    paddingVertical: 11,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  scanText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  closeBtn: {
    width: '100%',
    marginTop: Spacing.sm,
    backgroundColor: Colors.neutralSoft,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  closeText: { color: Colors.textPrimary, fontWeight: '600' },
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
});
