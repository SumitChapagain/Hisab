import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Plus, ReceiptText, Scale, ChartNoAxesColumnIncreasing } from 'lucide-react-native';
import { getGroup, getMembers, getExpenses, getActiveNepaliMonth } from '../../src/data/database';
import { monthLabel, toNepali } from '../../src/utils/calendar';
import { formatNpr } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

export default function Home() {
  const router = useRouter();
  const { colors } = useTheme();
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const current = toNepali(new Date());
  const [now, setNow] = useState<{ year: number; month: number }>({ year: current.year, month: current.month });

  const load = useCallback(async () => {
    setRefreshing(true);
    const active = await getActiveNepaliMonth(current.year, current.month);
    setNow(active);
    const [groupValue, memberValue, expenseValue] = await Promise.all([getGroup(), getMembers(true), getExpenses(active.year, active.month)]);
    setGroup(groupValue); setMembers(memberValue); setExpenses(expenseValue); setRefreshing(false);
  }, [current.year, current.month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = expenses.reduce((sum, expense) => sum + expense.amount_paisa, 0);
  const contributions = members.map((member) => ({
    ...member,
    total: expenses.filter((expense) => expense.paid_by === member.id).reduce((sum, expense) => sum + expense.amount_paisa, 0),
  })).sort((a, b) => b.total - a.total);

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}>
      <View style={styles.header}><View><Text style={styles.eyebrow}>{monthLabel(now.year, now.month)}</Text><Text style={[styles.title, { color: colors.text }]}>{group?.name ?? 'Hisab'}</Text></View><View style={styles.avatarSmall}><Text style={styles.avatarSmallText}>{group?.name?.slice(0, 1) ?? 'H'}</Text></View></View>
      <View style={styles.overview}>
        <Text style={styles.overviewLabel}>Monthly expenditure</Text><Text style={styles.overviewAmount}>{formatNpr(total)}</Text>
        <View style={styles.overviewStats}><View><Text style={styles.statValue}>{expenses.length}</Text><Text style={styles.statLabel}>Expenses</Text></View><View><Text style={styles.statValue}>{members.length}</Text><Text style={styles.statLabel}>Members</Text></View><View><Text style={styles.statValue}>{formatNpr(members.length ? Math.floor(total / members.length) : 0)}</Text><Text style={styles.statLabel}>Fair share</Text></View></View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Contributions</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>{contributions.map((member) => {
        const percent = total ? (member.total / total) * 100 : 0;
        return <View key={member.id} style={styles.memberRow}><View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.avatar || member.name[0]}</Text></View><View style={{ flex: 1 }}><View style={styles.memberLine}><Text style={[styles.memberName, { color: colors.text }]}>{member.name}</Text><Text style={[styles.memberAmount, { color: colors.text }]}>{formatNpr(member.total)}</Text></View><View style={[styles.progress, { backgroundColor: colors.border }]}><View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: member.color }]} /></View></View></View>; 
      })}</View>

      <View style={styles.sectionHead}><Text style={[styles.sectionTitle, { color: colors.text }]}>Recent expenses</Text><Pressable onPress={() => router.push('/(tabs)/expenses')}><Text style={[styles.link, { color: colors.primary }]}>View all</Text></Pressable></View>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>{expenses.length === 0 ? <Text style={styles.empty}>No expenses this month</Text> : expenses.slice(0, 5).map((expense) => {
        const payer = members.find((member) => member.id === expense.paid_by);
        return <Pressable key={expense.id} style={styles.expenseRow}><View style={[styles.categoryIcon, { backgroundColor: colors.primarySoft }]}><ReceiptText size={18} color={colors.primary} /></View><View style={{ flex: 1 }}><Text style={[styles.expenseName, { color: colors.text }]}>{expense.item_name}</Text><Text style={[styles.expenseMeta, { color: colors.secondary }]}>{payer?.name ?? 'Unknown'} • {expense.expense_date}</Text></View><Text style={[styles.expenseAmount, { color: colors.text }]}>{formatNpr(expense.amount_paisa)}</Text></Pressable>; 
      })}</View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick actions</Text>
      <View style={styles.actions}>
        <Pressable style={[styles.action, { backgroundColor: colors.surface }]} onPress={() => router.push('/(tabs)/add')}><Plus color={colors.primary} size={22}/><Text style={[styles.actionText, { color: colors.text }]}>Add expense</Text></Pressable>
        <Pressable style={[styles.action, { backgroundColor: colors.surface }]} onPress={() => router.push('/(tabs)/settlement')}><Scale color={colors.primary} size={22}/><Text style={[styles.actionText, { color: colors.text }]}>Settlement</Text></Pressable>
        <Pressable style={[styles.action, { backgroundColor: colors.surface }]} onPress={() => router.push('/(tabs)/expenses')}><ReceiptText color={colors.primary} size={22}/><Text style={[styles.actionText, { color: colors.text }]}>History</Text></Pressable>
        <Pressable style={[styles.action, { backgroundColor: colors.surface }]} onPress={() => router.push('/(tabs)/settings')}><ChartNoAxesColumnIncreasing color={colors.primary} size={22}/><Text style={[styles.actionText, { color: colors.text }]}>Reports</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7F8FC', paddingHorizontal: 18 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 58, paddingBottom: 18 }, eyebrow: { color: '#5146E5', fontWeight: '700', marginBottom: 4 }, title: { color: '#171923', fontSize: 28, fontWeight: '800' }, avatarSmall: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#171923', alignItems: 'center', justifyContent: 'center' }, avatarSmallText: { color: '#fff', fontWeight: '800' },
  overview: { backgroundColor: '#5146E5', borderRadius: 8, padding: 20 }, overviewLabel: { color: '#E8E6FF', fontSize: 14 }, overviewAmount: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 }, overviewStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, borderTopWidth: 1, borderTopColor: '#7067ED', paddingTop: 14 }, statValue: { color: '#fff', fontWeight: '800', fontSize: 16 }, statLabel: { color: '#D9D6FF', fontSize: 12, marginTop: 2 },
  sectionTitle: { color: '#171923', fontSize: 18, fontWeight: '800', marginTop: 22, marginBottom: 10 }, sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }, link: { color: '#5146E5', fontWeight: '700', marginBottom: 12 }, card: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 14 }, empty: { textAlign: 'center', color: '#777E90', paddingVertical: 24 },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }, avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 }, avatarText: { color: '#fff', fontWeight: '800' }, memberLine: { flexDirection: 'row', justifyContent: 'space-between' }, memberName: { color: '#171923', fontWeight: '700' }, memberAmount: { color: '#171923', fontWeight: '700' }, progress: { height: 5, backgroundColor: '#EDEFF7', borderRadius: 3, marginTop: 8 }, progressFill: { height: 5, borderRadius: 3 },
  expenseRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F1F6' }, categoryIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#F0EFFF', alignItems: 'center', justifyContent: 'center', marginRight: 10 }, expenseName: { color: '#171923', fontWeight: '700' }, expenseMeta: { color: '#777E90', fontSize: 12, marginTop: 3 }, expenseAmount: { color: '#171923', fontWeight: '800' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, action: { width: '48%', backgroundColor: '#fff', borderRadius: 8, padding: 14, gap: 8 }, actionText: { color: '#171923', fontWeight: '700' },
});
