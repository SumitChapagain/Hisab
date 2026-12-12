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

  const showDetails = (expense: any, payerName: string) => {
    Alert.alert(
      expense.item_name,
      `Amount: ${formatNpr(expense.amount_paisa)}\nCategory: ${expense.category}\nDate: ${expense.expense_date}\nPaid by: ${payerName}\n\nNote:\n${expense.notes?.trim() || 'No note added.'}`,
    );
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
          return (
            <View key={expense.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Pressable
                style={styles.expenseDetails}
                onPress={() => showDetails(expense, payer?.name ?? 'Unknown')}
                accessibilityRole="button"
                accessibilityLabel={`View details for ${expense.item_name}`}
              >
                <View style={[styles.avatar, { backgroundColor: payer?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{payer?.avatar ?? '?'}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.item, { color: colors.text }]}>{expense.item_name}</Text>
                  <Text style={[styles.meta, { color: colors.secondary }]}>{payer?.name ?? 'Unknown'} • {expense.category} • {expense.expense_date}</Text>
                </View>
                <Text style={[styles.amount, { color: colors.text }]}>{formatNpr(expense.amount_paisa)}</Text>
              </Pressable>
              <Pressable style={styles.delete} onPress={() => remove(expense)} accessibilityRole="button" accessibilityLabel={`Delete ${expense.item_name}`}>
                <Trash2 size={17} color={colors.danger} />
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F5EA', paddingHorizontal: 18 }, title: { color: '#193A2B', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 16 }, search: { height: 58, borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginBottom: 14 }, searchInput: { flex: 1, paddingHorizontal: 10, fontSize: 15 }, filter: { height: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 15, justifyContent: 'center' }, filterActive: { backgroundColor: '#075C3B', borderColor: '#075C3B' }, filterText: { fontSize: 12, fontWeight: '700' }, filterTextActive: { color: '#fff' }, sortRow: { flexDirection: 'row', marginBottom: 10, gap: 6 }, sort: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: 16 }, sortActive: { backgroundColor: '#E4EFE7' }, sortText: { fontSize: 12, textTransform: 'capitalize' }, sortTextActive: { color: '#075C3B', fontWeight: '800' },
  row: { minHeight: 82, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, marginBottom: 10 }, expenseDetails: { flex: 1, minHeight: 82, flexDirection: 'row', alignItems: 'center' }, avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginRight: 12 }, avatarText: { color: '#fff', fontWeight: '800' }, item: { color: '#193A2B', fontWeight: '800' }, meta: { color: '#718174', fontSize: 11, marginTop: 4 }, amount: { color: '#193A2B', fontWeight: '800', marginLeft: 8 }, delete: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', marginLeft: 3 }, empty: { alignItems: 'center', paddingTop: 80 }, emptyTitle: { color: '#193A2B', fontSize: 18, fontWeight: '800' }, emptyText: { color: '#718174', marginTop: 6 },
});
