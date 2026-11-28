import React, { useEffect, useState } from 'react';
<<<<<<< HEAD
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { DepartmentName, VisitorRecord } from '../types';
import { VisitorFormInput } from '../security/validation';
import { Colors, Radius, Spacing } from '../theme/tokens';

const DEPTS: DepartmentName[] = ['DIT', 'CEIT', 'DIET', 'IE', 'Engineering', 'Automotive', 'Administration'];

export const EditVisitorModal: React.FC<{
  visitor: VisitorRecord | null;
  visible: boolean;
  onClose: () => void;
  onSave: (id: string, updates: VisitorFormInput, reason: string) => Promise<void>;
}> = ({ visitor, visible, onClose, onSave }) => {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostEmployee, setHostEmployee] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('DIT');
  const [arrivalDate, setArrivalDate] = useState('');
  const [reason, setReason] = useState('');
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

  useEffect(() => {
    if (visitor) {
      setFullName(visitor.fullName);
      setContactNumber(visitor.contactNumber);
<<<<<<< HEAD
=======
      setCompanyOrAddress(visitor.companyOrAddress ?? '');
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
      setPurpose(visitor.purpose);
      setHostEmployee(visitor.hostEmployee);
      setDepartment(visitor.department);
      setArrivalDate(visitor.arrivalDate);
<<<<<<< HEAD
      setReason('');
=======
      setNotes(visitor.notes ?? '');
      setEditReason('');
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    }
  }, [visitor]);

  if (!visitor) return null;

<<<<<<< HEAD
  const handleSave = async () => {
=======
  const handleSubmit = async () => {
    setSaving(true);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    try {
      await onSave(
        visitor.id,
        {
          fullName,
          contactNumber,
<<<<<<< HEAD
          companyOrAddress: visitor.companyOrAddress,
=======
          companyOrAddress,
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
          purpose,
          hostEmployee,
          department,
          arrivalDate,
<<<<<<< HEAD
          notes: visitor.notes,
        },
        reason
      );
      onClose();
    } catch (err) {
      Alert.alert('Validation / Auth Error', (err as Error).message);
=======
          notes,
        },
        editReason
      );
      onClose();
    } catch (err) {
      Alert.alert('Validation / Authorization Error', (err as Error).message);
    } finally {
      setSaving(false);
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
<<<<<<< HEAD
          <Text style={styles.title}>Edit Authorized Record ({visitor.badgeCode})</Text>
          <ScrollView style={{ maxHeight: 390 }}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />
            <Text style={styles.label}>Contact Number</Text>
            <TextInput style={styles.input} value={contactNumber} onChangeText={setContactNumber} />
            <Text style={styles.label}>Purpose</Text>
            <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} />
            <Text style={styles.label}>Employee to Visit</Text>
            <TextInput style={styles.input} value={hostEmployee} onChangeText={setHostEmployee} />
            <Text style={styles.label}>Department</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
              {DEPTS.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.chip, department === d && styles.chipActive]}
                  onPress={() => setDepartment(d)}
                >
                  <Text style={[styles.chipText, department === d && styles.chipTextActive]}>{d}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text style={styles.label}>Arrival Date (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={arrivalDate} onChangeText={setArrivalDate} />
            <Text style={styles.label}>Audit Reason *</Text>
            <TextInput
              style={[styles.input, { borderColor: Colors.warning }]}
              value={reason}
              onChangeText={setReason}
              placeholder="Reason for edit (5+ chars)"
            />
          </ScrollView>
          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveText}>Save Edit</Text>
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
<<<<<<< HEAD
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: Spacing.lg },
  sheet: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg },
  title: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
<<<<<<< HEAD
    paddingVertical: 8,
    marginTop: 4,
    backgroundColor: Colors.surfaceMuted,
  },
  chip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  footer: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  cancelBtn: { flex: 1, paddingVertical: 11, borderRadius: Radius.sm, backgroundColor: Colors.neutralSoft, alignItems: 'center' },
  cancelText: { fontWeight: '600', color: Colors.textPrimary },
  saveBtn: { flex: 1, paddingVertical: 11, borderRadius: Radius.sm, backgroundColor: Colors.primary, alignItems: 'center' },
  saveText: { fontWeight: '700', color: '#fff' },
=======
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
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c
});
