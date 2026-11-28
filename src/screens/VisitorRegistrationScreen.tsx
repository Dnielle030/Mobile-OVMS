import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '../components/ScreenHeader';
import { QRPassModal } from '../components/QRPassModal';
import { useAuth } from '../context/AuthContext';
import { getTodayIsoDate } from '../security/dataPrivacy';
import { visitorService } from '../services/visitorService';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { VisitorRecord } from '../types';

const DEPARTMENTS = [
  'Administration',
  'Human Resources',
  'IT Department',
  'Finance',
  'Procurement',
  'Legal & Compliance',
  'Facilities',
];

export const VisitorRegistrationScreen: React.FC = () => {
  const { user } = useAuth();
  const route = useRoute<any>();
  const [mode, setMode] = useState<'MANUAL' | 'QR_SCAN'>(
    route.params?.initialMode === 'QR_SCAN' ? 'QR_SCAN' : 'MANUAL'
  );

  // Registration form fields
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [companyOrAddress, setCompanyOrAddress] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostEmployee, setHostEmployee] = useState('');
  const [department, setDepartment] = useState('Administration');
  const [arrivalDate, setArrivalDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdVisitor, setCreatedVisitor] = useState<VisitorRecord | null>(null);

  // QR Scanner fields
  const [permission, requestPermission] = useCameraPermissions();
  const [scannedLock, setScannedLock] = useState(false);
  const [manualQrInput, setManualQrInput] = useState('');
  const [quickPasses, setQuickPasses] = useState<VisitorRecord[]>([]);

  useEffect(() => {
    if (route.params?.initialMode === 'QR_SCAN') {
      setMode('QR_SCAN');
    }
  }, [route.params?.initialMode]);

  useEffect(() => {
    if (mode === 'QR_SCAN' && user) {
      visitorService
        .getVisitors(user)
        .then((list) =>
          setQuickPasses(
            list.filter((v) => v.status === 'APPROVED' || v.status === 'CHECKED_IN').slice(0, 4)
          )
        )
        .catch(() => undefined);
    }
  }, [mode, user]);

  const handleRegister = async () => {
    if (!user) return;
    setSubmitting(true);
    try {
      const record = await visitorService.registerVisitor(
        user,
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
        { requireApproval, checkInMethod: 'MANUAL' }
      );

      setFullName('');
      setContactNumber('');
      setCompanyOrAddress('');
      setPurpose('');
      setHostEmployee('');
      setNotes('');
      setCreatedVisitor(record);

      Alert.alert(
        requireApproval ? 'Approval Request Submitted' : 'Visitor Checked In',
        requireApproval
          ? `${record.fullName} (${record.badgeCode}) is awaiting Admin approval.`
          : `${record.fullName} (${record.badgeCode}) is now recorded inside the office.`
      );
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQrPayload = async (payload: string) => {
    if (!user || scannedLock) return;
    setScannedLock(true);
    try {
      const res = await visitorService.processQrScan(user, payload);
      setManualQrInput('');
      Alert.alert(
        res.action === 'CHECKED_IN' ? 'QR Check-In Recorded' : 'QR Time-Out Recorded',
        `${res.visitor.fullName} (${res.visitor.badgeCode}) — ${res.action.replace('_', ' ')}`
      );
      const list = await visitorService.getVisitors(user);
      setQuickPasses(
        list.filter((v) => v.status === 'APPROVED' || v.status === 'CHECKED_IN').slice(0, 4)
      );
    } catch (err) {
      Alert.alert('QR Verification Failed', (err as Error).message);
    } finally {
      setTimeout(() => setScannedLock(false), 1200);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader
        title="Visitor Check-In"
        subtitle="Manual Registration & Signed QR Pass Scanner"
      />

      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, mode === 'MANUAL' && styles.segmentActive]}
          onPress={() => setMode('MANUAL')}
        >
          <Ionicons
            name="clipboard-outline"
            size={16}
            color={mode === 'MANUAL' ? '#fff' : Colors.textSecondary}
          />
          <Text style={[styles.segmentText, mode === 'MANUAL' && styles.segmentTextActive]}>
            Manual Registration
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentBtn, mode === 'QR_SCAN' && styles.segmentActive]}
          onPress={() => setMode('QR_SCAN')}
        >
          <Ionicons
            name="qr-code-outline"
            size={16}
            color={mode === 'QR_SCAN' ? '#fff' : Colors.textSecondary}
          />
          <Text style={[styles.segmentText, mode === 'QR_SCAN' && styles.segmentTextActive]}>
            QR Check-In / Out
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'MANUAL' ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.label}>Visitor Full Name *</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="e.g., Maria Clara Reyes"
            />

            <Text style={styles.label}>Contact Number *</Text>
            <TextInput
              style={styles.input}
              value={contactNumber}
              onChangeText={setContactNumber}
              placeholder="e.g., 09171234567"
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Company / Address</Text>
            <TextInput
              style={styles.input}
              value={companyOrAddress}
              onChangeText={setCompanyOrAddress}
              placeholder="Optional organization or home city"
            />

            <Text style={styles.label}>Purpose of Visit *</Text>
            <TextInput
              style={styles.input}
              value={purpose}
              onChangeText={setPurpose}
              placeholder="e.g., Contract signing / Consultation"
            />

            <Text style={styles.label}>Employee to Visit *</Text>
            <TextInput
              style={styles.input}
              value={hostEmployee}
              onChangeText={setHostEmployee}
              placeholder="e.g., Dir. Lourdes Bautista"
            />

            <Text style={styles.label}>Department *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipsScroll}
            >
              {DEPARTMENTS.map((dept) => (
                <TouchableOpacity
                  key={dept}
                  style={[styles.chip, department === dept && styles.chipActive]}
                  onPress={() => setDepartment(dept)}
                >
                  <Text style={[styles.chipText, department === dept && styles.chipTextActive]}>
                    {dept}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Arrival Date (YYYY-MM-DD) *</Text>
            <TextInput
              style={styles.input}
              value={arrivalDate}
              onChangeText={setArrivalDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.label}>Security / Belongings Notes</Text>
            <TextInput
              style={styles.input}
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional ID presented or equipment tag"
            />

            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>Require Admin Approval First</Text>
                <Text style={styles.switchSub}>
                  Enable for restricted areas or pre-registered guests.
                </Text>
              </View>
              <Switch value={requireApproval} onValueChange={setRequireApproval} />
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.disabledBtn]}
              onPress={handleRegister}
              disabled={submitting}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text style={styles.submitText}>
                {submitting
                  ? 'Validating & Saving...'
                  : requireApproval
                  ? 'Submit for Approval'
                  : 'Register & Record Time-In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Camera QR Scanner</Text>
            {permission?.granted ? (
              <View style={styles.cameraWrap}>
                <CameraView
                  style={styles.camera}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={({ data }) => {
                    if (data) void handleQrPayload(data);
                  }}
                />
                <View style={styles.scanFrame} />
              </View>
            ) : (
              <View style={styles.permissionBox}>
                <Ionicons name="camera-outline" size={34} color={Colors.primary} />
                <Text style={styles.permissionText}>
                  Camera permission enables live scanning of signed OVMS QR passes.
                </Text>
                <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
                  <Text style={styles.permissionBtnText}>Grant Camera Access</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.label}>Or Paste Signed QR Payload (Emulator / Fallback)</Text>
            <TextInput
              style={styles.input}
              value={manualQrInput}
              onChangeText={setManualQrInput}
              placeholder="OVMS1|vis_...|V-2026-...|SIGNATURE"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.verifyQrBtn}
              onPress={() => void handleQrPayload(manualQrInput)}
            >
              <Ionicons name="shield-checkmark-outline" size={17} color="#fff" />
              <Text style={styles.submitText}>Verify Signature & Toggle Check-In/Out</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardHeading}>Active / Approved Passes (Quick Scan Test)</Text>
            {quickPasses.length === 0 ? (
              <Text style={styles.emptySub}>No active or approved QR passes right now.</Text>
            ) : (
              quickPasses.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.quickPassRow}
                  onPress={() => void handleQrPayload(item.qrPayload)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.quickPassName}>{item.fullName}</Text>
                    <Text style={styles.quickPassMeta}>
                      {item.badgeCode} • {item.status}
                    </Text>
                  </View>
                  <Text style={styles.quickPassAction}>
                    {item.status === 'CHECKED_IN' ? 'Scan Out' : 'Scan In'}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      )}

      <QRPassModal
        visitor={createdVisitor}
        visible={Boolean(createdVisitor)}
        onClose={() => setCreatedVisitor(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  segmentWrap: {
    flexDirection: 'row',
    margin: Spacing.lg,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 6,
  },
  segmentActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: '#fff',
  },
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.md,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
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
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.textPrimary,
    backgroundColor: Colors.surfaceMuted,
  },
  chipsScroll: {
    marginVertical: Spacing.xs,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.neutralSoft,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#fff',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  switchTextWrap: { flex: 1, paddingRight: Spacing.md },
  switchTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  switchSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  submitBtn: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    paddingVertical: 13,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  verifyQrBtn: {
    marginTop: Spacing.md,
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  disabledBtn: { opacity: 0.7 },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  cameraWrap: {
    height: 220,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: Spacing.md,
    position: 'relative',
  },
  camera: { flex: 1 },
  scanFrame: {
    position: 'absolute',
    top: '20%',
    left: '25%',
    width: '50%',
    height: '60%',
    borderWidth: 2,
    borderColor: '#38BDF8',
    borderRadius: Radius.md,
  },
  permissionBox: {
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    marginBottom: Spacing.md,
  },
  permissionText: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSecondary,
    marginVertical: Spacing.sm,
  },
  permissionBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: 9,
    borderRadius: Radius.sm,
  },
  permissionBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  emptySub: { fontSize: 12, color: Colors.textSecondary },
  quickPassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  quickPassName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  quickPassMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  quickPassAction: { fontSize: 12, fontWeight: '700', color: Colors.accent },
});
