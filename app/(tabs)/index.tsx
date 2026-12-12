import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Plus, ReceiptText, Scale, Search, Settings, ChevronRight } from 'lucide-react-native';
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
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 32 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.accent} />}>
      <View style={[styles.hero, { backgroundColor: colors.brand }]}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{monthLabel(now.year, now.month)}</Text>
            <Text numberOfLines={1} style={styles.title}>{group?.name ?? 'Hisab'}</Text>
          </View>
          <Pressable style={styles.settingsButton} onPress={() => router.push('/(tabs)/settings')} accessibilityRole="button" accessibilityLabel="Open settings">
            <Settings size={21} color={colors.brand} />
          </Pressable>
        </View>

        <Text style={styles.overviewLabel}>MONTHLY EXPENDITURE</Text>
        <Text style={styles.overviewAmount}>{formatNpr(total)}</Text>
        <View style={styles.overviewStats}>
          <View style={styles.stat}><Text style={styles.statValue}>{expenses.length}</Text><Text style={styles.statLabel}>EXPENSES</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statValue}>{members.length}</Text><Text style={styles.statLabel}>MEMBERS</Text></View>
        </View>

        <Pressable style={[styles.searchBar, { backgroundColor: colors.surface }]} onPress={() => router.push('/(tabs)/expenses')} accessibilityRole="button" accessibilityLabel="Search expenses">
          <Search size={21} color={colors.primary} />
          <Text style={[styles.searchText, { color: colors.secondary }]}>Search your expenses</Text>
          <ChevronRight size={20} color={colors.secondary} />
        </Pressable>

        <View style={styles.shortcuts}>
          <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/add')}>
            <Plus size={17} color={colors.accent} /><Text style={styles.shortcutText}>Add</Text>
          </Pressable>
          <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/expenses')}>
            <ReceiptText size={17} color={colors.accent} /><Text style={styles.shortcutText}>History</Text>
          </Pressable>
          <Pressable style={styles.shortcut} onPress={() => router.push('/(tabs)/settlement')}>
            <Scale size={17} color={colors.accent} /><Text style={styles.shortcutText}>Settle</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.content}>
        <View style={[styles.shareCard, { backgroundColor: colors.accent }]}>
          <View style={styles.shareCopy}>
            <Text style={[styles.shareLabel, { color: colors.brand }]}>AVERAGE PER PERSON</Text>
            <Text style={[styles.shareAmount, { color: colors.brand }]}>{formatNpr(members.length ? Math.floor(total / members.length) : 0)}</Text>
            <Text style={[styles.shareMeta, { color: colors.brand }]}>{members.length} active {members.length === 1 ? 'member' : 'members'} in your group</Text>
          </View>
          <View style={[styles.shareIcon, { backgroundColor: colors.brand }]}><Scale size={22} color={colors.accent} /></View>
        </View>

        <View style={styles.sectionHead}>
          <View><Text style={[styles.sectionTitle, { color: colors.text }]}>Contributions</Text><Text style={[styles.sectionSubtitle, { color: colors.secondary }]}>Who's paid so far</Text></View>
          <Pressable style={[styles.seeAll, { borderColor: colors.border }]} onPress={() => router.push('/(tabs)/settlement')}>
            <Text style={[styles.link, { color: colors.primary }]}>See all</Text><ChevronRight size={17} color={colors.primary} />
          </Pressable>
        </View>
        {contributions.length === 0 ? <Text style={[styles.empty, { color: colors.secondary }]}>Add members to start tracking contributions.</Text> : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.contributionList}>
            {contributions.map((member) => {
              const percent = total ? (member.total / total) * 100 : 0;
              return (
                <View key={member.id} style={[styles.contributionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.avatar, { backgroundColor: member.color }]}><Text style={styles.avatarText}>{member.avatar || member.name[0]}</Text></View>
                  <Text numberOfLines={1} style={[styles.memberName, { color: colors.text }]}>{member.name}</Text>
                  <Text numberOfLines={1} style={[styles.memberAmount, { color: colors.text }]}>{formatNpr(member.total)}</Text>
                  <View style={[styles.progress, { backgroundColor: colors.border }]}><View style={[styles.progressFill, { width: `${percent}%`, backgroundColor: member.color }]} /></View>
                  <Text style={[styles.contributionPercent, { color: colors.secondary }]}>{Math.round(percent)}% of total</Text>
                </View>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.sectionHead}>
          <View><Text style={[styles.sectionTitle, { color: colors.text }]}>Recent expenses</Text><Text style={[styles.sectionSubtitle, { color: colors.secondary }]}>Latest group activity</Text></View>
          <Pressable style={[styles.seeAll, { borderColor: colors.border }]} onPress={() => router.push('/(tabs)/expenses')}>
            <Text style={[styles.link, { color: colors.primary }]}>See all</Text><ChevronRight size={17} color={colors.primary} />
          </Pressable>
        </View>
        {expenses.length === 0 ? <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.empty, { color: colors.secondary }]}>No expenses this month yet.</Text></View> : expenses.slice(0, 5).map((expense) => {
          const payer = members.find((member) => member.id === expense.paid_by);
          return (
            <Pressable key={expense.id} style={[styles.expenseRow, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => router.push('/(tabs)/expenses')}>
              <View style={[styles.categoryIcon, { backgroundColor: colors.primarySoft }]}><ReceiptText size={20} color={colors.primary} /></View>
              <View style={styles.expenseCopy}>
                <Text numberOfLines={1} style={[styles.expenseName, { color: colors.text }]}>{expense.item_name}</Text>
                <Text style={[styles.expenseMeta, { color: colors.secondary }]}>{payer?.name ?? 'Unknown'} · {expense.expense_date}</Text>
              </View>
              <Text style={[styles.expenseAmount, { color: colors.text }]}>{formatNpr(expense.amount_paisa)}</Text>
              <ChevronRight size={17} color={colors.secondary} />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  hero: { paddingHorizontal: 20, paddingBottom: 22, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 58, paddingBottom: 26 },
  headerCopy: { flex: 1, paddingRight: 16 },
  eyebrow: { color: '#E8C66D', fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 5 },
  title: { color: '#FBF3E4', fontSize: 28, fontWeight: '800' },
  settingsButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#F2BB3B', alignItems: 'center', justifyContent: 'center' },
  overviewLabel: { color: '#E1D8C0', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  overviewAmount: { color: '#F2BB3B', fontSize: 38, fontWeight: '800', marginTop: 5 },
  overviewStats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, paddingVertical: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#315B43' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: '#FBF3E4', fontSize: 15, fontWeight: '800' },
  statLabel: { color: '#C4D0C2', fontSize: 9, fontWeight: '700', letterSpacing: 0.6, marginTop: 4 },
  statDivider: { width: 1, height: 28, backgroundColor: '#315B43' },
  searchBar: { height: 58, borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginTop: 18 },
  searchText: { flex: 1, fontSize: 15, fontWeight: '600', marginLeft: 10 },
  shortcuts: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 14 },
  shortcut: { flex: 1, height: 42, borderRadius: 22, borderWidth: 1, borderColor: '#41634D', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  shortcutText: { color: '#FBF3E4', fontSize: 12, fontWeight: '700' },
  content: { paddingHorizontal: 18, paddingTop: 20 },
  shareCard: { minHeight: 112, borderRadius: 24, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shareCopy: { flex: 1 },
  shareLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  shareAmount: { fontSize: 26, fontWeight: '800', marginTop: 5 },
  shareMeta: { fontSize: 12, opacity: 0.8, marginTop: 3 },
  shareIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginLeft: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 13 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionSubtitle: { fontSize: 12, marginTop: 3 },
  seeAll: { height: 40, borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 3 },
  link: { fontSize: 13, fontWeight: '700' },
  contributionList: { gap: 12, paddingRight: 18 },
  contributionCard: { width: 154, minHeight: 164, borderRadius: 22, borderWidth: 1, padding: 15 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  avatarText: { color: '#fff', fontWeight: '800' },
  memberName: { fontSize: 13, fontWeight: '700' },
  memberAmount: { fontSize: 17, fontWeight: '800', marginTop: 3 },
  progress: { height: 6, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  contributionPercent: { fontSize: 10, marginTop: 6 },
  expenseRow: { minHeight: 76, borderRadius: 20, borderWidth: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, marginBottom: 10 },
  categoryIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  expenseCopy: { flex: 1, paddingRight: 7 },
  expenseName: { fontSize: 14, fontWeight: '700' },
  expenseMeta: { fontSize: 11, marginTop: 4 },
  expenseAmount: { fontSize: 13, fontWeight: '800', marginRight: 5 },
  emptyCard: { borderRadius: 20, borderWidth: 1 },
  empty: { textAlign: 'center', paddingVertical: 22, paddingHorizontal: 16, fontSize: 13 },
});
