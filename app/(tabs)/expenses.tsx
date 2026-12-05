import { useCallback, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Search, Trash2 } from 'lucide-react-native';
import { deleteExpense, getExpenses, getMembers } from '../../src/data/database';
import { formatNpr } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

export default function Expenses() {
  const { colors } = useTheme();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState<number | null>(null);
  const [sort, setSort] = useState<'newest' | 'oldest' | 'amount'>('newest');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const [expenseValue, memberValue] = await Promise.all([getExpenses(), getMembers()]);
    setExpenses(expenseValue); setMembers(memberValue); setRefreshing(false);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = expenses
    .filter((expense) => (!query || expense.item_name.toLowerCase().includes(query.toLowerCase())) && (!memberFilter || expense.paid_by === memberFilter))
    .sort((a, b) => sort === 'amount' ? b.amount_paisa - a.amount_paisa : sort === 'oldest' ? a.expense_date.localeCompare(b.expense_date) : b.expense_date.localeCompare(a.expense_date));

  const remove = (expense: any) => {
    Alert.alert('Delete expense?', `${expense.item_name} will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await deleteExpense(expense.id); await load(); } },
    ]);
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Expenses</Text>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}><Search size={18} color={colors.secondary} /><TextInput style={[styles.searchInput, { color: colors.text }]} placeholder="Search items" placeholderTextColor={colors.secondary} value={query} onChangeText={setQuery} /></View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
        <Pressable style={[styles.filter, { backgroundColor: colors.surface, borderColor: colors.border }, !memberFilter && { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={() => setMemberFilter(null)}><Text style={[styles.filterText, { color: colors.secondary }, !memberFilter && styles.filterTextActive]}>All members</Text></Pressable>
        {members.map((member) => <Pressable key={member.id} style={[styles.filter, { backgroundColor: colors.surface, borderColor: colors.border }, memberFilter === member.id && { backgroundColor: colors.primary, borderColor: colors.primary }]} onPress={() => setMemberFilter(member.id)}><Text style={[styles.filterText, { color: colors.secondary }, memberFilter === member.id && styles.filterTextActive]}>{member.name}</Text></Pressable>)}
      </ScrollView>
      <View style={styles.sortRow}>{(['newest', 'oldest', 'amount'] as const).map((value) => <Pressable key={value} style={[styles.sort, sort === value && { backgroundColor: colors.primarySoft }]} onPress={() => setSort(value)}><Text style={[styles.sortText, { color: sort === value ? colors.primary : colors.secondary }, sort === value && styles.sortTextActive]}>{value === 'amount' ? 'Highest amount' : value}</Text></Pressable>)}</View>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}>
        {filtered.length === 0 ? <View style={styles.empty}><Text style={[styles.emptyTitle, { color: colors.text }]}>No expenses found</Text><Text style={[styles.emptyText, { color: colors.secondary }]}>Add an expense or change your filters.</Text></View> : filtered.map((expense) => {
          const payer = members.find((member) => member.id === expense.paid_by);
          return <View key={expense.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}><View style={[styles.avatar, { backgroundColor: payer?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{payer?.avatar ?? '?'}</Text></View><View style={{ flex: 1 }}><Text style={[styles.item, { color: colors.text }]}>{expense.item_name}</Text><Text style={[styles.meta, { color: colors.secondary }]}>{payer?.name ?? 'Unknown'} • {expense.category} • {expense.expense_date}</Text></View><Text style={[styles.amount, { color: colors.text }]}>{formatNpr(expense.amount_paisa)}</Text><Pressable style={styles.delete} onPress={() => remove(expense)}><Trash2 size={17} color={colors.danger} /></Pressable></View>;
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 18 }, title: { color: '#171923', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 12 }, search: { height: 48, borderRadius: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, marginBottom: 10 }, searchInput: { flex: 1, paddingHorizontal: 8, fontSize: 15 }, filter: { height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7E9F2', paddingHorizontal: 12, justifyContent: 'center' }, filterActive: { backgroundColor: '#5146E5', borderColor: '#5146E5' }, filterText: { color: '#777E90', fontSize: 12, fontWeight: '700' }, filterTextActive: { color: '#fff' }, sortRow: { flexDirection: 'row', marginBottom: 8, gap: 6 }, sort: { paddingVertical: 7, paddingHorizontal: 9, borderRadius: 6 }, sortActive: { backgroundColor: '#ECEEFE' }, sortText: { color: '#777E90', fontSize: 12, textTransform: 'capitalize' }, sortTextActive: { color: '#5146E5', fontWeight: '800' },
  row: { minHeight: 74, backgroundColor: '#fff', borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, marginBottom: 8 }, avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 10 }, avatarText: { color: '#fff', fontWeight: '800' }, item: { color: '#171923', fontWeight: '800' }, meta: { color: '#777E90', fontSize: 11, marginTop: 3 }, amount: { color: '#171923', fontWeight: '800', marginLeft: 8 }, delete: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', marginLeft: 2 }, empty: { alignItems: 'center', paddingTop: 80 }, emptyTitle: { color: '#171923', fontSize: 18, fontWeight: '800' }, emptyText: { color: '#777E90', marginTop: 6 },
});
