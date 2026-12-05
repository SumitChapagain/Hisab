import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, Alert, Switch } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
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
      const uri = `${FileSystem.cacheDirectory}hisab-backup-${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(uri, json);
      await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Share Hisab backup' });
    } catch (error: any) { Alert.alert('Backup failed', error.message); }
  };

  const restore = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (picked.canceled) return;
      Alert.alert('Restore backup?', 'All current Hisab data will be replaced by this backup.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Restore', style: 'destructive', onPress: async () => {
          try {
            const json = await FileSystem.readAsStringAsync(picked.assets[0].uri);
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
    await addMember(newName.trim(), ['#5146E5', '#16A36A', '#F59E0B', '#EF4444'][members.length % 4]);
    setNewName(''); await load();
  };

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      <View style={[styles.profile, { backgroundColor: colors.primary }]}><View style={styles.groupAvatar}><Text style={styles.groupAvatarText}>{group?.name?.slice(0, 1) ?? 'H'}</Text></View><View><Text style={styles.groupName}>{group?.name ?? 'Hisab'}</Text><Text style={styles.groupMeta}>{members.length} members</Text></View></View>

      <Text style={[styles.section, { color: colors.text }]}>Members</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>{members.map((member) => <View key={member.id} style={styles.memberRow}><View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.avatar}</Text></View><Text style={styles.memberName}>{member.name}</Text><Text style={[styles.status, member.is_active ? { color: '#16A36A' } : { color: '#EF4444' }]}>{member.is_active ? 'Active' : 'Inactive'}</Text><Switch value={!!member.is_active} onValueChange={async (active) => { await setMemberActive(member.id, active); await load(); }} /></View>)}
        <View style={styles.addRow}><TextInput style={styles.memberInput} placeholder="New member name" value={newName} onChangeText={setNewName} /><Pressable style={styles.addButton} onPress={add}><Users size={18} color="#fff" /></Pressable></View>
      </View>

      <Text style={[styles.section, { color: colors.text }]}>Preferences</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}><View style={styles.settingRow}><View style={[styles.settingIcon, { backgroundColor: colors.primarySoft }]}><Moon size={19} color={colors.primary} /></View><Text style={[styles.settingText, { color: colors.text }]}>Dark theme</Text><Switch value={mode === 'dark'} onValueChange={(value) => setMode(value ? 'dark' : 'light')} /></View></View>

      <Text style={[styles.section, { color: colors.text }]}>Data</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Pressable style={styles.settingRow} onPress={backup}><View style={styles.settingIcon}><Download size={19} color="#5146E5" /></View><Text style={styles.settingText}>Export backup</Text></Pressable>
        <Pressable style={styles.settingRow} onPress={restore}><View style={styles.settingIcon}><Upload size={19} color="#5146E5" /></View><Text style={styles.settingText}>Restore backup</Text></Pressable>
        <Pressable style={styles.settingRow} onPress={exportCsv}><View style={styles.settingIcon}><ReceiptText size={19} color="#5146E5" /></View><Text style={styles.settingText}>Export CSV</Text></Pressable>
      </View>

      <Pressable style={[styles.resetRow, { backgroundColor: colors.surface }]} onPress={reset}><RotateCcw size={19} color={colors.danger} /><Text style={[styles.resetText, { color: colors.danger }]}>Reset application data</Text></Pressable>
      <View style={styles.appInfo}><Info size={16} color="#777E90" /><Text style={styles.appInfoText}>Hisab 1.0 • Works offline • NPR</Text></View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 18 }, title: { color: '#171923', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 14 }, profile: { height: 78, backgroundColor: '#5146E5', borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }, groupAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 12 }, groupAvatarText: { color: '#5146E5', fontSize: 20, fontWeight: '800' }, groupName: { color: '#fff', fontSize: 18, fontWeight: '800' }, groupMeta: { color: '#D9D6FF', marginTop: 3 }, section: { color: '#171923', fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 8 }, card: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 12 }, memberRow: { height: 62, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F1F6' }, avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 10 }, avatarText: { color: '#fff', fontWeight: '800' }, memberName: { flex: 1, color: '#171923', fontWeight: '700' }, status: { fontSize: 11, marginRight: 8 }, addRow: { height: 58, flexDirection: 'row', alignItems: 'center' }, memberInput: { flex: 1, height: 42, backgroundColor: '#F7F8FC', borderRadius: 8, paddingHorizontal: 12 }, addButton: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#5146E5', alignItems: 'center', justifyContent: 'center', marginLeft: 8 }, settingRow: { height: 58, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F1F6' }, settingIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0EFFF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }, settingText: { flex: 1, color: '#171923', fontWeight: '700' }, resetRow: { height: 56, borderRadius: 8, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 18 }, resetText: { color: '#EF4444', fontWeight: '800' }, appInfo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18 }, appInfoText: { color: '#777E90', fontSize: 12 },
});
