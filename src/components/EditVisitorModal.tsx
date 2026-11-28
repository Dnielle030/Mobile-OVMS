import React, { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (visitor) {
      setFullName(visitor.fullName);
      setContactNumber(visitor.contactNumber);
      setPurpose(visitor.purpose);
      setHostEmployee(visitor.hostEmployee);
      setDepartment(visitor.department);
      setArrivalDate(visitor.arrivalDate);
      setReason('');
    }
  }, [visitor]);

  if (!visitor) return null;

  const handleSave = async () => {
    try {
      await onSave(
        visitor.id,
        {
          fullName,
          contactNumber,
          companyOrAddress: visitor.companyOrAddress,
          purpose,
          hostEmployee,
          department,
          arrivalDate,
          notes: visitor.notes,
        },
        reason
      );
      onClose();
    } catch (err) {
      Alert.alert('Validation / Auth Error', (err as Error).message);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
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
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: Spacing.lg },
  sheet: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg },
  title: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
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
});
