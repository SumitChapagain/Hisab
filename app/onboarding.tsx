import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Trash2, ArrowRight } from 'lucide-react-native';
import { createGroup } from '../src/data/database';
import { useTheme } from '../src/theme';

export default function Onboarding() {
  const router = useRouter();
  const { colors } = useTheme();
  const [step, setStep] = useState(0);
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState([{ name: '', color: colors.primary }]);

  const addMember = () => {
    if (members.length >= 20) return;
    const palette = [colors.primary, colors.success, colors.accent, colors.danger, '#5B8291'];
    setMembers([...members, { name: '', color: palette[members.length % palette.length] }]);
  };

  const finish = async () => {
    const valid = members.filter((member) => member.name.trim());
    if (!groupName.trim()) return Alert.alert('Group name required', 'Enter a name for your group.');
    if (valid.length < 2) return Alert.alert('Add more members', 'A group needs at least 2 members.');
    await createGroup(groupName.trim(), description.trim(), valid);
    router.replace('/(tabs)');
  };

  if (step === 0) return (
    <View style={[styles.welcome, { backgroundColor: colors.brand }]}>
      <Image source={require('../assets/splash-icon.png')} style={styles.logo} resizeMode="contain" />
      <Text style={styles.brand}>Hisab</Text>
      <Text style={styles.tagline}>Every Expense. Every Share. Sorted.</Text>
      <Pressable style={[styles.primary, { backgroundColor: colors.accent }]} onPress={() => setStep(1)}><Text style={[styles.primaryText, { color: colors.brand }]}>Get started</Text><ArrowRight color={colors.brand} size={20} /></Pressable>
    </View>
  );

  if (step === 1) return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>STEP 1 OF 2</Text>
      <Text style={[styles.title, { color: colors.text }]}>Create your group</Text>
      <TextInput style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholder="Group name" placeholderTextColor={colors.secondary} value={groupName} onChangeText={setGroupName} />
      <TextInput style={[styles.input, styles.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholder="Description (optional)" placeholderTextColor={colors.secondary} value={description} onChangeText={setDescription} multiline />
      <Pressable style={[styles.primary, { backgroundColor: colors.accent }]} onPress={() => setStep(2)}><Text style={[styles.primaryText, { color: colors.brand }]}>Continue</Text><ArrowRight color={colors.brand} size={20} /></Pressable>
    </View>
  );

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <Text style={[styles.eyebrow, { color: colors.primary }]}>STEP 2 OF 2</Text>
      <Text style={[styles.title, { color: colors.text }]}>Add members</Text>
      <ScrollView style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        {members.map((member, index) => (
          <View key={index} style={[styles.memberRow, { backgroundColor: colors.surface }]}>
            <View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.name.slice(0, 1).toUpperCase() || '+'}</Text></View>
            <TextInput style={[styles.memberInput, { color: colors.text }]} placeholder={index === 0 ? 'Your name' : 'Friend name'} placeholderTextColor={colors.secondary} value={member.name} onChangeText={(name) => setMembers(members.map((item, i) => i === index ? { ...item, name } : item))} />
            {index > 0 && <Pressable onPress={() => setMembers(members.filter((_, i) => i !== index))}><Trash2 color={colors.secondary} size={20} /></Pressable>}
          </View>
        ))}
        <Pressable style={styles.addMember} onPress={addMember}><Plus size={18} color={colors.primary} /><Text style={[styles.addMemberText, { color: colors.primary }]}>Add member</Text></Pressable>
      </ScrollView>
      <Pressable style={[styles.primary, { backgroundColor: colors.accent }]} onPress={finish}><Text style={[styles.primaryText, { color: colors.brand }]}>Finish setup</Text><ArrowRight color={colors.brand} size={20} /></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { width: 240, height: 210 },
  brand: { color: '#FBF3E4', fontSize: 36, fontWeight: '800', marginTop: 18 }, tagline: { color: '#E7DDC2', fontSize: 16, marginTop: 8, marginBottom: 48 },
  page: { flex: 1, padding: 24, paddingTop: 72, alignItems: 'center' }, eyebrow: { alignSelf: 'flex-start', fontWeight: '700', marginBottom: 8 }, title: { alignSelf: 'flex-start', fontSize: 30, fontWeight: '800', marginBottom: 28 },
  input: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 14, fontSize: 16 }, textArea: { height: 108, textAlignVertical: 'top' },
  primary: { width: '100%', height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 'auto' }, primaryText: { fontSize: 16, fontWeight: '700' },
  memberRow: { width: '100%', minHeight: 68, flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 12, marginBottom: 12 }, avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800' }, memberInput: { flex: 1, paddingHorizontal: 12, fontSize: 16 }, addMember: { height: 50, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }, addMemberText: { fontWeight: '700' },
});
