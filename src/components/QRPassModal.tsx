import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { VisitorRecord } from '../types';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { StatusBadge } from './StatusBadge';

export const QRPassModal: React.FC<{
  visitor: VisitorRecord | null;
  visible: boolean;
  onClose: () => void;
  onScanAction?: (payload: string) => void;
}> = ({ visitor, visible, onClose, onScanAction }) => {
  if (!visitor) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Digital Visitor Pass</Text>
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
            <Text style={styles.payloadText} selectable>
              {visitor.qrPayload}
            </Text>
          </View>
          {onScanAction && (visitor.status === 'APPROVED' || visitor.status === 'CHECKED_IN') ? (
            <TouchableOpacity style={styles.scanBtn} onPress={() => onScanAction(visitor.qrPayload)}>
              <Text style={styles.scanText}>
                {visitor.status === 'CHECKED_IN' ? 'Scan QR to Time Out' : 'Scan QR to Check In'}
              </Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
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
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  payloadLbl: { fontSize: 10, fontWeight: '700', color: Colors.textSecondary },
  payloadText: { fontSize: 11, color: Colors.textPrimary, fontFamily: 'monospace', marginTop: 2 },
  scanBtn: {
    width: '100%',
    marginTop: Spacing.md,
    backgroundColor: Colors.accent,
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
});
