import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, Alert, Switch } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Download, Upload, Users, Moon, RotateCcw, Info, ReceiptText } from 'lucide-react-native';
import { addMember, exportBackupJson, getGroup, getMembers, resetDatabase, restoreBackupJson, setMemberActive } from '../../src/data/database';
import { useTheme } from '../../src/theme';

export default function Settings() {
  const router = useRouter();
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const { mode, colors, setMode } = useTheme();
  const [newName, setNewName] = useState('');

  const load = useCallback(async () => { setGroup(await getGroup()); setMembers(await getMembers()); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const backup = async () => {
    try {
      const json = await exportBackupJson();
      const file = new File(Paths.cache, `hisab-backup-${Date.now()}.json`);
      file.write(json);
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Share Hisab backup' });
    } catch (error: any) { Alert.alert('Backup failed', error.message); }
  };

  const restore = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: false });
      if (picked.canceled) return;
      const json = await new File(picked.assets[0].uri).text();
      Alert.alert('Restore backup?', 'All current Hisab data will be replaced by this backup.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', style: 'destructive', onPress: async () => {
          try {
            await restoreBackupJson(json); await load(); Alert.alert('Backup restored', 'Your Hisab data was restored.');
          } catch (error: any) { Alert.alert('Restore failed', error.message); }
        } },
      ]);
    } catch (error: any) { Alert.alert('Restore failed', error.message); }
  };

  const exportCsv = async () => {
    Alert.alert('Export CSV', 'Open the Expenses screen and use the device share menu to export filtered data.');
  };

  const reset = () => Alert.alert('Reset all data?', 'This permanently removes the group, members, expenses, and settlements.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: async () => { await resetDatabase(); setGroup(null); setMembers([]); router.replace('/onboarding'); } }]);

  const add = async () => {
    if (!newName.trim()) return;
    await addMember(newName.trim(), [colors.primary, colors.success, colors.accent, colors.danger][members.length % 4]);
    setNewName(''); await load();
  };

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      <View style={[styles.profile, { backgroundColor: colors.brand }]}><View style={[styles.groupAvatar, { backgroundColor: colors.background }]}><Text style={[styles.groupAvatarText, { color: colors.brand }]}>{group?.name?.slice(0, 1) ?? 'H'}</Text></View><View><Text style={styles.groupName}>{group?.name ?? 'Hisab'}</Text><Text style={styles.groupMeta}>{members.length} members</Text></View></View>

      <Text style={[styles.section, { color: colors.text }]}>Members</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>{members.map((member) => <View key={member.id} style={[styles.memberRow, { borderBottomColor: colors.border }]}><View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.avatar}</Text></View><Text style={[styles.memberName, { color: colors.text }]}>{member.name}</Text><Text style={[styles.status, { color: member.is_active ? colors.success : colors.danger }]}>{member.is_active ? 'Active' : 'Inactive'}</Text><Switch value={!!member.is_active} onValueChange={async (active) => { await setMemberActive(member.id, active); await load(); }} trackColor={{ false: colors.border, true: colors.primarySoft }} thumbColor={member.is_active ? colors.primary : colors.secondary} /></View>)}
        <View style={styles.addRow}><TextInput style={[styles.memberInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]} placeholder="New member name" placeholderTextColor={colors.secondary} value={newName} onChangeText={setNewName} /><Pressable style={[styles.addButton, { backgroundColor: colors.accent }]} onPress={add}><Users size={18} color={colors.brand} /></Pressable></View>
      </View>

      <Text style={[styles.section, { color: colors.text }]}>Preferences</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}><View style={[styles.settingRow, { borderBottomColor: colors.border }]}><View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}><Moon size={19} color={colors.primary} /></View><Text style={[styles.settingText, { color: colors.text }]}>Dark theme</Text><Switch value={mode === 'dark'} onValueChange={(value) => setMode(value ? 'dark' : 'light')} trackColor={{ false: colors.border, true: colors.primarySoft }} thumbColor={mode === 'dark' ? colors.primary : colors.secondary} /></View></View>

      <Text style={[styles.section, { color: colors.text }]}>Data</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Pressable style={[styles.settingRow, { borderBottomColor: colors.border }]} onPress={backup}><View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}><Download size={19} color={colors.primary} /></View><Text style={[styles.settingText, { color: colors.text }]}>Export backup</Text></Pressable>
        <Pressable style={[styles.settingRow, { borderBottomColor: colors.border }]} onPress={restore}><View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}><Upload size={19} color={colors.primary} /></View><Text style={[styles.settingText, { color: colors.text }]}>Restore backup</Text></Pressable>
        <Pressable style={[styles.settingRow, { borderBottomColor: colors.border }]} onPress={exportCsv}><View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}><ReceiptText size={19} color={colors.primary} /></View><Text style={[styles.settingText, { color: colors.text }]}>Export CSV</Text></Pressable>
      </View>

      <Pressable style={[styles.resetRow, { backgroundColor: colors.surface }]} onPress={reset}><RotateCcw size={19} color={colors.danger} /><Text style={[styles.resetText, { color: colors.danger }]}>Reset application data</Text></Pressable>
      <View style={styles.appInfo}><Info size={16} color={colors.secondary} /><Text style={[styles.appInfoText, { color: colors.secondary }]}>Hisab 2.0 • Works offline • NPR</Text></View>
      <Text style={[styles.credit, { color: colors.secondary }]}>By Sumit Chapagain</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F5EA', paddingHorizontal: 18 }, title: { color: '#193A2B', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 16 }, profile: { minHeight: 88, borderRadius: 22, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 }, groupAvatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginRight: 14 }, groupAvatarText: { fontSize: 20, fontWeight: '800' }, groupName: { color: '#FBF3E4', fontSize: 18, fontWeight: '800' }, groupMeta: { color: '#E7DDC2', marginTop: 3 }, section: { color: '#193A2B', fontSize: 16, fontWeight: '800', marginTop: 22, marginBottom: 10 }, card: { borderRadius: 22, paddingHorizontal: 14, paddingVertical: 4 }, memberRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 }, avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, avatarText: { color: '#fff', fontWeight: '800' }, memberName: { flex: 1, fontWeight: '700' }, status: { fontSize: 11, marginRight: 8 }, addRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center' }, memberInput: { flex: 1, height: 46, borderRadius: 15, borderWidth: 1, paddingHorizontal: 14 }, addButton: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginLeft: 9 }, settingRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 }, settingIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, settingText: { flex: 1, fontWeight: '700' }, resetRow: { minHeight: 60, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 }, resetText: { fontWeight: '800' }, appInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18 }, appInfoText: { fontSize: 12 }, credit: { fontSize: 12, textAlign: 'center', marginTop: 6 },
});
