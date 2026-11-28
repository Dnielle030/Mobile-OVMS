import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { VisitorRecord } from '../types';
import { VisitorFormInput } from '../security/validation';
import { Colors, Radius, Spacing } from '../theme/tokens';

interface EditVisitorModalProps {
  visitor: VisitorRecord | null;
  visible: boolean;
  onClose: () => void;
  onSave: (visitorId: string, updates: VisitorFormInput, reason: string) => Promise<void>;
}

export const EditVisitorModal: React.FC<EditVisitorModalProps> = ({
  visitor,
  visible,
  onClose,
  onSave,
}) => {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [companyOrAddress, setCompanyOrAddress] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostEmployee, setHostEmployee] = useState('');
  const [department, setDepartment] = useState('');
  const [arrivalDate, setArrivalDate] = useState('');
  const [notes, setNotes] = useState('');
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visitor) {
      setFullName(visitor.fullName);
      setContactNumber(visitor.contactNumber);
      setCompanyOrAddress(visitor.companyOrAddress ?? '');
      setPurpose(visitor.purpose);
      setHostEmployee(visitor.hostEmployee);
      setDepartment(visitor.department);
      setArrivalDate(visitor.arrivalDate);
      setNotes(visitor.notes ?? '');
      setEditReason('');
    }
  }, [visitor]);

  if (!visitor) return null;

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await onSave(
        visitor.id,
        {
          fullName,
          contactNumber,
          companyOrAddress,
          purpose,
          hostEmployee,
          department,
          arrivalDate,
          notes,
        },
        editReason
      );
      onClose();
    } catch (err) {
      Alert.alert('Validation / Authorization Error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Edit Authorized Record</Text>
          <Text style={styles.subtitle}>
            Badge {visitor.badgeCode} • Changes are recorded in Activity Logs.
          </Text>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />

            <Text style={styles.label}>Contact Number *</Text>
            <TextInput
              style={styles.input}
              value={contactNumber}
              onChangeText={setContactNumber}
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Organization / Address</Text>
            <TextInput
              style={styles.input}
              value={companyOrAddress}
              onChangeText={setCompanyOrAddress}
            />

            <Text style={styles.label}>Purpose of Visit *</Text>
            <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} />

            <Text style={styles.label}>Employee to Visit *</Text>
            <TextInput style={styles.input} value={hostEmployee} onChangeText={setHostEmployee} />

            <Text style={styles.label}>Department *</Text>
            <TextInput style={styles.input} value={department} onChangeText={setDepartment} />

            <Text style={styles.label}>Arrival Date (YYYY-MM-DD) *</Text>
            <TextInput style={styles.input} value={arrivalDate} onChangeText={setArrivalDate} />

            <Text style={styles.label}>Notes</Text>
            <TextInput style={styles.input} value={notes} onChangeText={setNotes} />

            <Text style={styles.label}>Audit Reason for Edit *</Text>
            <TextInput
              style={[styles.input, styles.reasonInput]}
              value={editReason}
              onChangeText={setEditReason}
              placeholder="e.g., Corrected misspelled visitor surname"
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit} disabled={saving}>
              <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </TouchableOpacity>
          </View>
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
    padding: Spacing.lg,
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    maxHeight: '88%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  scroll: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
    marginTop: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    fontSize: 14,
    color: Colors.textPrimary,
    backgroundColor: Colors.surfaceMuted,
  },
  reasonInput: {
    borderColor: Colors.warning,
    backgroundColor: '#FFFBEB',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.neutralSoft,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  saveText: {
    color: '#fff',
    fontWeight: '700',
  },
});
