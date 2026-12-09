import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import { ScreenHeader } from '../components/ScreenHeader';
import { getTodayIsoDate } from '../security/dataPrivacy';
import { hubService } from '../services/hubService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { DepartmentName, VisitorRecord } from '../types';

const DEPARTMENTS: DepartmentName[] = [
  'DIT',
  'CEIT',
  'DIET',
  'IE',
  'Engineering',
  'Automotive',
  'Administration',
  'Library',
];

type Props = { onBack: () => void };

/** PUBLIC screen: no login. Visitor fills the form and gets a signed QR pass. */
export const VisitorSelfRegisterScreen: React.FC<Props> = ({ onBack }) => {
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [companyOrAddress, setCompanyOrAddress] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostEmployee, setHostEmployee] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('DIT');
  const [arrivalDate, setArrivalDate] = useState(getTodayIsoDate());
  const [submitting, setSubmitting] = useState(false);
  const [pass, setPass] = useState<VisitorRecord | null>(null);

  const reset = () => {
    setFullName('');
    setContactNumber('');
    setCompanyOrAddress('');
    setPurpose('');
    setHostEmployee('');
    setArrivalDate(getTodayIsoDate());
    setPass(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const record = await hubService.registerVisitorSelfService({
        fullName,
        contactNumber,
        companyOrAddress,
        purpose,
        hostEmployee,
        department,
        arrivalDate,
        notes: '',
      });
      setPass(record);
    } catch (err) {
      Alert.alert('Please check your details', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // ----- Result: generated QR pass -----
  if (pass) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Your Visitor QR Pass" subtitle="Awaiting Administrator Approval" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.passCard}>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: Spacing.md, alignItems: 'center', justifyContent: 'center' }}>
              <View style={styles.badgePill}>
                <Ionicons name="id-card-outline" size={14} color={Colors.primary} />
                <Text style={styles.badgeText}>{pass.badgeCode}</Text>
              </View>
              <View style={[styles.badgePill, { backgroundColor: Colors.warningSoft }]}>
                <Ionicons name="time-outline" size={14} color={Colors.warning} />
                <Text style={[styles.badgeText, { color: Colors.warning }]}>AWAITING APPROVAL</Text>
              </View>
            </View>

            <View style={styles.qrFrame}>
              <QRCode value={pass.qrPayload} size={200} />
            </View>

            <Text style={styles.passName}>{pass.fullName}</Text>
            <Text style={styles.passMeta}>
              {pass.department} • Host: {pass.hostEmployee}
            </Text>
            <Text style={styles.passMeta}>
              {pass.purpose} • {pass.arrivalDate}
            </Text>
            <Text style={styles.hint}>
              Your visit request is awaiting administrator approval before entry. Keep this QR pass open or
              take a screenshot—once approved, the receptionist will scan it to check you in and out.
            </Text>
          </View>

          <TouchableOpacity style={styles.submitBtn} onPress={onBack}>
            <Text style={styles.submitText}>Done</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.linkBtn} onPress={reset}>
            <Text style={styles.linkText}>Register another visitor</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ----- Form -----
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Visitor Registration" subtitle="No account needed • Get your QR pass" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.backRow} onPress={onBack}>
          <Ionicons name="chevron-back" size={16} color={Colors.primary} />
          <Text style={styles.linkText}>Back to Sign In</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="e.g., Juan Dela Cruz" />

          <Text style={styles.label}>Contact Number *</Text>
          <TextInput style={styles.input} value={contactNumber} onChangeText={setContactNumber} placeholder="09171234567" keyboardType="phone-pad" />

          <Text style={styles.label}>Company / Organization</Text>
          <TextInput style={styles.input} value={companyOrAddress} onChangeText={setCompanyOrAddress} placeholder="Optional" />

          <Text style={styles.label}>Purpose of Visit *</Text>
          <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} placeholder="e.g., Submit documents" />

          <Text style={styles.label}>Employee / Host to Visit *</Text>
          <TextInput style={styles.input} value={hostEmployee} onChangeText={setHostEmployee} placeholder="e.g., Jonathan Coja" />

          <Text style={styles.label}>Department *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
            {DEPARTMENTS.map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.chip, department === d && styles.chipActive]}
                onPress={() => setDepartment(d)}
              >
                <Text style={[styles.chipText, department === d && styles.chipTextActive]}>{d}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Arrival Date (YYYY-MM-DD) *</Text>
          <TextInput style={styles.input} value={arrivalDate} onChangeText={setArrivalDate} />

          <TouchableOpacity style={[styles.submitBtn, submitting && { opacity: 0.6 }]} onPress={handleSubmit} disabled={submitting}>
            <Text style={styles.submitText}>{submitting ? 'Generating…' : 'Generate My QR Pass'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  backRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm },
  linkBtn: { alignItems: 'center', marginTop: Spacing.md },
  linkText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 9, marginTop: 4, backgroundColor: Colors.surfaceMuted },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  submitBtn: { marginTop: Spacing.lg, backgroundColor: Colors.primary, paddingVertical: 13, borderRadius: Radius.sm, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  passCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  badgePill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.primarySoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  badgeText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  qrFrame: { padding: Spacing.md, backgroundColor: '#fff', borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border },
  passName: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.md },
  passMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3, textAlign: 'center' },
  hint: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: Spacing.md, lineHeight: 18 },
});