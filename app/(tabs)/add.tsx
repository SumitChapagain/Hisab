import { useCallback, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarDays, Check } from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';
import { addExpense, getActiveNepaliMonth, getGroup, getMembers } from '../../src/data/database';
import { gregorianDateFromNepali, gregorianDateString, nepaliDateLabel, shiftNepaliMonth, toNepali } from '../../src/utils/calendar';
import { rupeesToPaisa } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

const CATEGORIES = ['Groceries', 'Food', 'Household', 'Utilities', 'Transportation', 'Entertainment', 'Other'];
const ITEMS = ['Rice', 'Vegetables', 'Chicken', 'Meat', 'Eggs', 'Milk', 'Cooking Oil', 'Gas Cylinder', 'Drinking Water', 'Snacks', 'Fruits', 'Electricity', 'Internet', 'Cleaning Supplies', 'Other'];

export default function AddExpense() {
  const { colors } = useTheme();
  const [members, setMembers] = useState<any[]>([]);
  const [group, setGroup] = useState<any>(null);
  const [paidBy, setPaidBy] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [item, setItem] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDate, setShowDate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeMonth, setActiveMonth] = useState(() => {
    const current = toNepali(new Date());
    return { year: current.year, month: current.month };
  });

  useFocusEffect(useCallback(() => {
    let activeScreen = true;
    const current = toNepali(new Date());
    Promise.all([getGroup(), getMembers(true), getActiveNepaliMonth(current.year, current.month)]).then(([g, m, active]) => {
      if (!activeScreen) return;
      setGroup(g);
      setMembers(m);
      if (m.length) setPaidBy(m[0].id);
      setActiveMonth(active);
      const activeDate = gregorianDateFromNepali(active.year, active.month, 1);
      const currentNepali = toNepali(new Date());
      setDate(currentNepali.year === active.year && currentNepali.month === active.month ? new Date() : activeDate);
    });
    return () => { activeScreen = false; };
  }, []));

  const save = async () => {
    if (saving) return;
    if (!paidBy) return Alert.alert('Select purchaser', 'Choose who paid for this expense.');
    const paisa = rupeesToPaisa(amount);
    if (paisa <= 0) return Alert.alert('Invalid amount', 'Enter an amount greater than zero.');
    if (!item.trim()) return Alert.alert('Item required', 'Enter or choose an item name.');
    setSaving(true);
    try {
      const bs = toNepali(date);
      if (bs.year !== activeMonth.year || bs.month !== activeMonth.month) {
        setSaving(false);
        return Alert.alert('Date outside selected month', 'Choose a date within the active Nepali month.');
      }
      await addExpense({ group_id: group.id, paid_by: paidBy, item_name: item.trim(), amount_paisa: paisa, category, notes: notes.trim(), expense_date: gregorianDateString(date), bs_year: bs.year, bs_month: bs.month });
      setAmount(''); setItem(''); setNotes(''); setSaving(false);
      Alert.alert('Expense saved', `${item.trim()} was added successfully.`);
    } catch (error: any) { setSaving(false); Alert.alert('Could not save', error.message); }
  };

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={[styles.title, { color: colors.text }]}>Add expense</Text>
      <Text style={[styles.label, { color: colors.text }]}>Purchased by</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {members.map((member) => (
          <Pressable key={member.id} style={[styles.member, { backgroundColor: colors.surface, borderColor: colors.border }, paidBy === member.id && { borderColor: colors.primary, backgroundColor: colors.primarySoft }]} onPress={() => setPaidBy(member.id)}>
            <View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.avatar}</Text></View><Text style={[styles.memberName, { color: colors.text }]}>{member.name}</Text>{paidBy === member.id && <View style={styles.check}><Check size={12} color="#fff" /></View>}
          </Pressable>
        ))}
      </ScrollView>

      <Text style={[styles.label, { color: colors.text }]}>Amount</Text>
      <View style={[styles.amountRow, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.currency, { color: colors.primary }]}>रु</Text><TextInput style={[styles.amount, { color: colors.text }]} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.secondary} value={amount} onChangeText={setAmount} /></View>

      <Text style={[styles.label, { color: colors.text }]}>Item</Text>
      <TextInput style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholder="What was purchased?" placeholderTextColor={colors.secondary} value={item} onChangeText={setItem} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 4 }}>
        {ITEMS.filter((value) => value.toLowerCase().includes(item.toLowerCase())).slice(0, 8).map((value) => <Pressable key={value} style={styles.suggestion} onPress={() => setItem(value)}><Text style={styles.suggestionText}>{value}</Text></Pressable>)}
      </ScrollView>

      <Text style={[styles.label, { color: colors.text }]}>Category</Text>
      <View style={styles.categories}>{CATEGORIES.map((value) => <Pressable key={value} style={[styles.category, { backgroundColor: colors.surface, borderColor: colors.border }, category === value && { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={() => setCategory(value)}><Text style={[styles.categoryText, { color: colors.secondary }, category === value && styles.categoryTextActive]}>{value}</Text></Pressable>)}</View>

      <Text style={[styles.label, { color: colors.text }]}>Date</Text>
      <Pressable style={[styles.dateButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => setShowDate(true)}><CalendarDays size={20} color={colors.primary} /><Text style={[styles.dateText, { color: colors.text }]}>{nepaliDateLabel(date)}</Text></Pressable>
      {showDate && <DateTimePicker value={date} mode="date" minimumDate={gregorianDateFromNepali(activeMonth.year, activeMonth.month, 1)} maximumDate={(() => { const next = shiftNepaliMonth(activeMonth.year, activeMonth.month, 1); return new Date(gregorianDateFromNepali(next.year, next.month, 1).getTime() - 86400000); })()} onChange={(_, selected) => { setShowDate(false); if (selected) setDate(selected); }} />}

      <Text style={[styles.label, { color: colors.text }]}>Notes</Text>
      <TextInput style={[styles.input, styles.notes, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]} placeholder="Optional notes" placeholderTextColor={colors.secondary} value={notes} onChangeText={setNotes} multiline />
      <Pressable style={[styles.save, saving && { opacity: 0.7 }]} onPress={save}><Text style={styles.saveText}>{saving ? 'Saving...' : 'Save expense'}</Text></Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 18 }, title: { color: '#171923', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 18 }, label: { color: '#171923', fontSize: 14, fontWeight: '800', marginTop: 14, marginBottom: 8 },
  member: { width: 92, height: 92, borderRadius: 8, borderWidth: 1, borderColor: '#E7E9F2', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }, memberActive: { borderColor: '#5146E5', backgroundColor: '#F0EFFF' }, avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800' }, memberName: { color: '#171923', fontSize: 12, fontWeight: '700', marginTop: 5 }, check: { position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#16A36A', alignItems: 'center', justifyContent: 'center' },
  amountRow: { height: 72, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }, currency: { color: '#5146E5', fontSize: 24, fontWeight: '800', marginRight: 12 }, amount: { flex: 1, color: '#171923', fontSize: 30, fontWeight: '800' },
  input: { height: 52, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', paddingHorizontal: 14, fontSize: 16 }, suggestion: { height: 34, borderRadius: 17, backgroundColor: '#ECEEFE', paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }, suggestionText: { color: '#5146E5', fontSize: 12, fontWeight: '700' }, categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, category: { height: 38, borderRadius: 19, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', paddingHorizontal: 12, justifyContent: 'center' }, categoryActive: { backgroundColor: '#5146E5', borderColor: '#5146E5' }, categoryText: { color: '#777E90', fontSize: 12, fontWeight: '700' }, categoryTextActive: { color: '#fff' }, dateButton: { height: 52, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }, dateText: { color: '#171923', fontWeight: '700' }, notes: { height: 84, textAlignVertical: 'top', paddingTop: 12 }, save: { height: 56, borderRadius: 8, backgroundColor: '#5146E5', alignItems: 'center', justifyContent: 'center', marginTop: 18 }, saveText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
