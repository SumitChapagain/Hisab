import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Trash2, ArrowRight } from 'lucide-react-native';
import { createGroup } from '../src/data/database';

const COLORS = ['#5146E5', '#16A36A', '#F59E0B', '#EF4444', '#8B7CF6', '#0EA5E9'];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [members, setMembers] = useState([{ name: '', color: COLORS[0] }]);

  const addMember = () => {
    if (members.length >= 20) return;
    setMembers([...members, { name: '', color: COLORS[members.length % COLORS.length] }]);
  };

  const finish = async () => {
    const valid = members.filter((member) => member.name.trim());
    if (!groupName.trim()) return Alert.alert('Group name required', 'Enter a name for your group.');
    if (valid.length < 2) return Alert.alert('Add more members', 'A group needs at least 2 members.');
    await createGroup(groupName.trim(), description.trim(), valid);
    router.replace('/(tabs)');
  };

  if (step === 0) return (
    <View style={styles.welcome}>
      <View style={styles.logo}><Text style={styles.logoText}>ह</Text></View>
      <Text style={styles.brand}>Hisab</Text>
      <Text style={styles.tagline}>Every Expense. Every Share. Sorted.</Text>
      <Pressable style={styles.primary} onPress={() => setStep(1)}><Text style={styles.primaryText}>Get started</Text><ArrowRight color="#fff" size={20} /></Pressable>
    </View>
  );

  if (step === 1) return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>STEP 1 OF 2</Text>
      <Text style={styles.title}>Create your group</Text>
      <TextInput style={styles.input} placeholder="Group name" value={groupName} onChangeText={setGroupName} />
      <TextInput style={[styles.input, styles.textArea]} placeholder="Description (optional)" value={description} onChangeText={setDescription} multiline />
      <Pressable style={styles.primary} onPress={() => setStep(2)}><Text style={styles.primaryText}>Continue</Text><ArrowRight color="#fff" size={20} /></Pressable>
    </View>
  );

  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>STEP 2 OF 2</Text>
      <Text style={styles.title}>Add members</Text>
      <ScrollView style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        {members.map((member, index) => (
          <View key={index} style={styles.memberRow}>
            <View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.name.slice(0, 1).toUpperCase() || '+'}</Text></View>
            <TextInput style={styles.memberInput} placeholder={index === 0 ? 'Your name' : 'Friend name'} value={member.name} onChangeText={(name) => setMembers(members.map((item, i) => i === index ? { ...item, name } : item))} />
            {index > 0 && <Pressable onPress={() => setMembers(members.filter((_, i) => i !== index))}><Trash2 color="#777E90" size={20} /></Pressable>}
          </View>
        ))}
        <Pressable style={styles.addMember} onPress={addMember}><Plus size={18} color="#5146E5" /><Text style={styles.addMemberText}>Add member</Text></Pressable>
      </ScrollView>
      <Pressable style={styles.primary} onPress={finish}><Text style={styles.primaryText}>Finish setup</Text><ArrowRight color="#fff" size={20} /></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, backgroundColor: '#5146E5', alignItems: 'center', justifyContent: 'center', padding: 24 },
  logo: { width: 88, height: 88, borderRadius: 24, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#5146E5', fontSize: 48, fontWeight: '800' }, brand: { color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 18 }, tagline: { color: '#E8E6FF', fontSize: 16, marginTop: 8, marginBottom: 48 },
  page: { flex: 1, backgroundColor: '#F7F8FC', padding: 24, paddingTop: 72, alignItems: 'center' }, eyebrow: { alignSelf: 'flex-start', color: '#5146E5', fontWeight: '700', marginBottom: 8 }, title: { alignSelf: 'flex-start', color: '#171923', fontSize: 30, fontWeight: '800', marginBottom: 28 },
  input: { width: '100%', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E7E9F2', padding: 16, marginBottom: 12, fontSize: 16 }, textArea: { height: 100, textAlignVertical: 'top' },
  primary: { width: '100%', height: 56, borderRadius: 12, backgroundColor: '#5146E5', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, marginTop: 'auto' }, primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  memberRow: { width: '100%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 10, marginBottom: 10 }, avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800' }, memberInput: { flex: 1, paddingHorizontal: 12, fontSize: 16 }, addMember: { height: 48, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }, addMemberText: { color: '#5146E5', fontWeight: '700' },
});
