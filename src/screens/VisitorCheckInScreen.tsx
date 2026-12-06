import React, { useEffect, useRef, useState } from 'react';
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
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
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

export const VisitorCheckInScreen: React.FC = () => {
  const { user } = useAuth();
  const route = useRoute<any>();
  const [mode, setMode] = useState<'MANUAL' | 'QR_SCAN'>(
    route.params?.initialMode === 'QR_SCAN' ? 'QR_SCAN' : 'MANUAL'
  );

  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [companyOrAddress, setCompanyOrAddress] = useState('');
  const [purpose, setPurpose] = useState('');
  const [hostEmployee, setHostEmployee] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('DIT');
  const [arrivalDate, setArrivalDate] = useState(getTodayIsoDate());
  const [notes, setNotes] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [createdVisitor, setCreatedVisitor] = useState<VisitorRecord | null>(null);

  const [permission, requestPermission] = useCameraPermissions();
  const scanLock = useRef(false);
  const [scanned, setScanned] = useState<{
    visitor: VisitorRecord;
    nextAction: 'CHECK_IN' | 'CHECK_OUT' | null;
    reason?: string;
  } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [manualQr, setManualQr] = useState('');
  const [quickPasses, setQuickPasses] = useState<VisitorRecord[]>([]);

  useEffect(() => {
    if (route.params?.initialMode === 'QR_SCAN') setMode('QR_SCAN');
  }, [route.params?.initialMode]);

  const loadQrPasses = async () => {
    if (!user) return;
    const list = await hubService.getVisitors(user);
    setQuickPasses(list.filter((v) => v.status === 'APPROVED' || v.status === 'CHECKED_IN').slice(0, 5));
  };

  useEffect(() => {
    if (mode === 'QR_SCAN' && user) {
      loadQrPasses().catch(() => undefined);
    }
  }, [mode, user]);

  const handleRegister = async () => {
    if (!user) return;
    try {
      const record = await hubService.registerVisitor(
        user,
        { fullName, contactNumber, companyOrAddress, purpose, hostEmployee, department, arrivalDate, notes },
        { requireApproval, checkInMethod: 'MANUAL' }
      );
      setFullName('');
      setContactNumber('');
      setCompanyOrAddress('');
      setPurpose('');
      setHostEmployee('');
      setNotes('');
      setCreatedVisitor(record);
    } catch (err) {
      Alert.alert('Validation Error', (err as Error).message);
    }
  };

  // Step 1: scanning only LOOKS UP the visitor. Nothing is checked in/out yet.
  const handleQr = async (payload: string) => {
    if (!user || scanLock.current) return;
    scanLock.current = true;
    try {
      const res = await hubService.lookupVisitorByQr(user, payload);
      setManualQr('');
      setScanned(res);
    } catch (err) {
      const unlock = () => {
        scanLock.current = false;
      };
      Alert.alert('QR Error', (err as Error).message, [{ text: 'OK', onPress: unlock }], {
        onDismiss: unlock,
      });
    }
  };

  const resetScan = () => {
    setScanned(null);
    scanLock.current = false;
  };

  // Step 2: the receptionist taps Check In or Check Out.
  const confirmAction = async () => {
    if (!user || !scanned || !scanned.nextAction) return;
    setProcessing(true);
    try {
      const { visitor, nextAction } = scanned;
      if (nextAction === 'CHECK_IN') {
        await hubService.checkInVisitor(user, visitor.id, 'QR_CODE');
      } else {
        await hubService.checkOutVisitor(user, visitor.id, 'QR_CODE');
      }
      Alert.alert(
        nextAction === 'CHECK_IN' ? 'Checked In' : 'Checked Out',
        `${visitor.fullName} (${visitor.badgeCode})`
      );
      await loadQrPasses();
    } catch (err) {
      Alert.alert('Error', (err as Error).message);
    } finally {
      setProcessing(false);
      resetScan();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Visitor Registration & QR" subtitle="Manual Log & Signed QR Pass" />
      <View style={styles.segRow}>
        <TouchableOpacity
          style={[styles.segBtn, mode === 'MANUAL' && styles.segActive]}
          onPress={() => setMode('MANUAL')}
        >
          <Text style={[styles.segText, mode === 'MANUAL' && styles.segTextActive]}>Manual Entry</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, mode === 'QR_SCAN' && styles.segActive]}
          onPress={() => setMode('QR_SCAN')}
        >
          <Text style={[styles.segText, mode === 'QR_SCAN' && styles.segTextActive]}>QR Check-In / Out</Text>
        </TouchableOpacity>
      </View>

      {mode === 'MANUAL' ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <Text style={styles.label}>Visitor Full Name *</Text>
            <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="e.g., Johhny Science" />
            <Text style={styles.label}>Contact Number *</Text>
            <TextInput style={styles.input} value={contactNumber} onChangeText={setContactNumber} placeholder="09171234567" keyboardType="phone-pad" />
            <Text style={styles.label}>Company / Organization</Text>
            <TextInput style={styles.input} value={companyOrAddress} onChangeText={setCompanyOrAddress} placeholder="Optional" />
            <Text style={styles.label}>Purpose of Visit *</Text>
            <TextInput style={styles.input} value={purpose} onChangeText={setPurpose} placeholder="e.g., Lab inspection" />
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
            <Text style={styles.label}>Security Notes</Text>
            <TextInput style={styles.input} value={notes} onChangeText={setNotes} placeholder="Optional ID/equipment tag" />

            <View style={styles.switchRow}>
              <Text style={styles.switchLbl}>Require Admin Approval First</Text>
              <Switch value={requireApproval} onValueChange={setRequireApproval} />
            </View>

            <TouchableOpacity style={styles.submitBtn} onPress={handleRegister}>
              <Text style={styles.submitText}>
                {requireApproval ? 'Submit for Approval' : 'Register & Record Time-In'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            {scanned ? (
              <View style={styles.confirmBox}>
                <View style={styles.confirmTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.confirmName}>{scanned.visitor.fullName}</Text>
                    <Text style={styles.confirmMeta}>
                      {scanned.visitor.badgeCode} • {scanned.visitor.department}
                    </Text>
                  </View>
                  <StatusBadge status={scanned.visitor.status} />
                </View>
                <Text style={styles.confirmMeta}>Host: {scanned.visitor.hostEmployee}</Text>
                <Text style={styles.confirmMeta}>Purpose: {scanned.visitor.purpose}</Text>

                {scanned.nextAction ? (
                  <TouchableOpacity
                    style={[
                      styles.submitBtn,
                      { backgroundColor: scanned.nextAction === 'CHECK_IN' ? Colors.success : Colors.danger },
                      processing && { opacity: 0.6 },
                    ]}
                    onPress={() => void confirmAction()}
                    disabled={processing}
                  >
                    <Text style={styles.submitText}>
                      {scanned.nextAction === 'CHECK_IN' ? 'Check In' : 'Check Out'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.confirmWarn}>{scanned.reason}</Text>
                )}

                <TouchableOpacity style={styles.cancelBtn} onPress={resetScan} disabled={processing}>
                  <Text style={styles.cancelText}>Cancel / Scan Another</Text>
                </TouchableOpacity>
              </View>
            ) : permission?.granted ? (
              <View style={styles.camWrap}>
                <CameraView
                  style={{ flex: 1 }}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                  onBarcodeScanned={({ data }) => {
                    if (data) void handleQr(data);
                  }}
                />
              </View>
            ) : (
              <View style={styles.permBox}>
                <Ionicons name="camera-outline" size={32} color={Colors.primary} />
                <Text style={styles.permText}>Grant camera access to scan OVMS QR passes.</Text>
                <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
                  <Text style={styles.submitText}>Allow Camera</Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.label}>Or Paste Signed QR Payload</Text>
            <TextInput
              style={styles.input}
              value={manualQr}
              onChangeText={setManualQr}
              placeholder="OVMS1|vis_...|V-2026-...|SIG"
              autoCapitalize="none"
            />
            <TouchableOpacity style={[styles.submitBtn, { backgroundColor: Colors.accent }]} onPress={() => void handleQr(manualQr)}>
              <Text style={styles.submitText}>Verify & Process QR</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.quickHeading}>Registered Visitors (Ready / Inside)</Text>
            {quickPasses.map((p) => (
              <TouchableOpacity key={p.id} style={styles.passRow} onPress={() => void handleQr(p.qrPayload)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.passName}>{p.fullName}</Text>
                  <Text style={styles.passMeta}>{p.badgeCode} • {p.department} • {p.status}</Text>
                </View>
                <Text style={styles.passAction}>{p.status === 'CHECKED_IN' ? 'Scan Out' : 'Scan In'}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}

      <QRPassModal visitor={createdVisitor} visible={Boolean(createdVisitor)} onClose={() => setCreatedVisitor(null)} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  segRow: { flexDirection: 'row', margin: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.surface, borderRadius: Radius.sm, padding: 4, borderWidth: 1, borderColor: Colors.border },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segActive: { backgroundColor: Colors.primary },
  segText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  segTextActive: { color: '#fff' },
  content: { padding: Spacing.lg, paddingTop: Spacing.xs, paddingBottom: Spacing.xxl },
  card: { backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md },
  label: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, paddingHorizontal: Spacing.md, paddingVertical: 9, marginTop: 4, backgroundColor: Colors.surfaceMuted },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.neutralSoft, marginRight: 6 },
  chipActive: { backgroundColor: Colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  chipTextActive: { color: '#fff' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.md },
  switchLbl: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  submitBtn: { marginTop: Spacing.md, backgroundColor: Colors.primary, paddingVertical: 12, borderRadius: Radius.sm, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  confirmBox: { padding: Spacing.md, backgroundColor: Colors.surfaceMuted, borderRadius: Radius.md, marginBottom: Spacing.md },
  confirmTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: Spacing.xs },
  confirmName: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  confirmMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 3 },
  confirmWarn: { fontSize: 13, fontWeight: '700', color: Colors.danger, marginTop: Spacing.md },
  cancelBtn: { marginTop: Spacing.sm, paddingVertical: 10, alignItems: 'center', borderRadius: Radius.sm, backgroundColor: Colors.neutralSoft },
  cancelText: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  camWrap: { height: 210, borderRadius: Radius.md, overflow: 'hidden', marginBottom: Spacing.md },
  permBox: { alignItems: 'center', padding: Spacing.lg, backgroundColor: Colors.surfaceMuted, borderRadius: Radius.md, marginBottom: Spacing.md },
  permText: { fontSize: 12, color: Colors.textSecondary, marginVertical: Spacing.sm, textAlign: 'center' },
  permBtn: { backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radius.sm },
  quickHeading: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginBottom: Spacing.sm },
  passRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: Colors.border },
  passName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  passMeta: { fontSize: 11, color: Colors.textSecondary },
  passAction: { fontSize: 12, fontWeight: '700', color: Colors.accent },
});