import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react-native';
import { getGroup, getMembers, getExpenses, confirmSettlement, getSettlement, markTransferPaid, getActiveNepaliMonth, setActiveNepaliMonth } from '../../src/data/database';
import { calculateSettlement, SettlementResult } from '../../src/domain/settlement';
import { monthLabel, shiftNepaliMonth, toNepali } from '../../src/utils/calendar';
import { formatNpr } from '../../src/utils/format';
import { useTheme } from '../../src/theme';

export default function Settlement() {
  const { colors } = useTheme();
  const current = toNepali(new Date());
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(current.month);
  const [members, setMembers] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [group, setGroup] = useState<any>(null);
  const [settlement, setSettlement] = useState<any>(null);
  const [result, setResult] = useState<SettlementResult | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const active = await getActiveNepaliMonth(current.year, current.month);
    setYear(active.year);
    setMonth(active.month);
    const [groupValue, memberValue, expenseValue] = await Promise.all([getGroup(), getMembers(true), getExpenses(active.year, active.month)]);
    setGroup(groupValue); setMembers(memberValue); setExpenses(expenseValue);
    if (groupValue) {
      const saved = await getSettlement(groupValue.id, active.year, active.month);
      setSettlement(saved);
      if (!saved) {
        const contributions: Record<number, number> = {};
        expenseValue.forEach((expense) => { contributions[expense.paid_by] = (contributions[expense.paid_by] ?? 0) + expense.amount_paisa; });
        const total = expenseValue.reduce((sum, expense) => sum + expense.amount_paisa, 0);
        setResult(calculateSettlement(memberValue, contributions, total));
      } else setResult(null);
    }
    setRefreshing(false);
  }, [current.year, current.month]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const shift = async (offset: number) => {
    const next = shiftNepaliMonth(year, month, offset);
    await setActiveNepaliMonth(next.year, next.month);
    setYear(next.year);
    setMonth(next.month);
    await load();
  };

  const confirm = () => {
    if (!result || !group) return;
    Alert.alert('Confirm monthly settlement?', 'This creates a historical snapshot. Expense changes later will require recalculation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: async () => {
        try {
          await confirmSettlement(group.id, year, month, result.totalExpensePaisa, result.participantCount, result.balances, result.transfers);
          await load(); Alert.alert('Settlement confirmed', 'The monthly settlement was saved.');
        } catch (error: any) { Alert.alert('Could not confirm', error.message); }
      } },
    ]);
  };

  const total = expenses.reduce((sum, expense) => sum + expense.amount_paisa, 0);
  const paid = settlement?.transactions?.filter((item: any) => item.is_paid).reduce((sum: number, item: any) => sum + item.amount_paisa, 0) ?? 0;
  const payable = settlement?.transactions?.reduce((sum: number, item: any) => sum + item.amount_paisa, 0) ?? 0;
  const complete = !!settlement && payable === paid;

  const finishMonth = () => {
    Alert.alert('Start next month?', 'This month stays in settlement history. The dashboard and settlement view will start at zero for the next Nepali month.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start next month', onPress: () => shift(1) },
    ]);
  };

  return (
    <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}>
      <Text style={[styles.title, { color: colors.text }]}>Monthly Settlement</Text>
      <View style={[styles.monthNav, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}><Pressable onPress={() => shift(-1)} style={styles.navButton}><ChevronLeft size={22} color={colors.primary} /></Pressable><Text style={[styles.monthText, { color: colors.text }]}>{monthLabel(year, month)}</Text><Pressable onPress={() => shift(1)} style={styles.navButton}><ChevronRight size={22} color={colors.primary} /></Pressable></View>
      <View style={[styles.summary, { backgroundColor: colors.surface }]}><View style={styles.summaryItem}><Text style={[styles.summaryLabel, { color: colors.secondary }]}>Expenditure</Text><Text style={[styles.summaryValue, { color: colors.text }]}>{formatNpr(settlement?.total_expense_paisa ?? total)}</Text></View><View style={styles.summaryItem}><Text style={[styles.summaryLabel, { color: colors.secondary }]}>Members</Text><Text style={[styles.summaryValue, { color: colors.text }]}>{settlement?.participant_count ?? members.length}</Text></View><View style={styles.summaryItem}><Text style={[styles.summaryLabel, { color: colors.secondary }]}>Fair share</Text><Text style={[styles.summaryValue, { color: colors.text }]}>{formatNpr(settlement?.participants?.[0]?.fair_share_paisa ?? result?.equalSharePaisa ?? 0)}</Text></View></View>

      {settlement ? <>
        {complete && <View style={[styles.completeBanner, { backgroundColor: colors.success }]}><Check size={16} color="#fff" /><Text style={styles.completeText}>This month is fully settled</Text></View>}
        <View style={[styles.summary, { backgroundColor: colors.surface }]}><View style={styles.summaryItem}><Text style={[styles.summaryLabel, { color: colors.secondary }]}>Paid</Text><Text style={[styles.summaryValue, { color: colors.success }]}>{formatNpr(paid)}</Text></View><View style={styles.summaryItem}><Text style={[styles.summaryLabel, { color: colors.secondary }]}>Remaining</Text><Text style={[styles.summaryValue, { color: colors.danger }]}>{formatNpr(Math.max(payable - paid, 0))}</Text></View></View>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Who owes whom?</Text>
        {settlement.transactions.map((transfer: any) => {
          const payer = members.find((member) => member.id === transfer.payer_id);
          const receiver = members.find((member) => member.id === transfer.receiver_id);
          return (
            <View key={transfer.id} style={[styles.transfer, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
              <View style={styles.people}><View style={[styles.avatar, { backgroundColor: payer?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{payer?.avatar}</Text></View><Text style={[styles.arrow, { color: colors.secondary }]}>→</Text><View style={[styles.avatar, { backgroundColor: receiver?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{receiver?.avatar}</Text></View></View>
              <View style={{ flex: 1 }}><Text style={[styles.names, { color: colors.text }]}>{payer?.name} → {receiver?.name}</Text><Text style={[styles.transferAmount, { color: colors.primary }]}>{formatNpr(transfer.amount_paisa)}</Text></View>
              {transfer.is_paid ? <View style={styles.paidBadge}><Check size={14} color={colors.success} /><Text style={[styles.paidText, { color: colors.success }]}>Paid</Text></View> : <Pressable style={[styles.payButton, { backgroundColor: colors.primarySoft }]} onPress={() => Alert.alert('Mark as paid?', 'Confirm this payment was made.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Mark paid', onPress: async () => { await markTransferPaid(transfer.id); await load(); } }])}><Text style={[styles.payText, { color: colors.primary }]}>Mark paid</Text></Pressable>}
            </View>
          );
        })}
        {complete && <Pressable style={[styles.confirm, { backgroundColor: colors.accent }]} onPress={finishMonth}><Text style={[styles.confirmText, { color: colors.brand }]}>Start next month</Text></Pressable>}
      </> : result ? <>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Review & confirm</Text>
        {result.balances.map((balance) => <View key={balance.memberId} style={[styles.balanceRow, { backgroundColor: colors.surface }]}><Text style={[styles.balanceName, { color: colors.text }]}>{balance.name}</Text><View style={styles.balanceNumbers}><Text style={[styles.balanceMeta, { color: colors.secondary }]}>Paid {formatNpr(balance.contributionPaisa)}</Text><Text style={[styles.balanceValue, balance.balancePaisa >= 0 ? { color: colors.success } : { color: colors.danger }]}>{balance.balancePaisa >= 0 ? '+' : '-'} {formatNpr(Math.abs(balance.balancePaisa))}</Text></View></View>)}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Payment plan</Text>
        {result.transfers.length === 0 ? <Text style={[styles.empty, { color: colors.secondary }]}>No payments needed</Text> : result.transfers.map((transfer, index) => { const payer = members.find((member) => member.id === transfer.payerId); const receiver = members.find((member) => member.id === transfer.receiverId); return <View key={index} style={[styles.transfer, { backgroundColor: colors.surface }]}><View style={styles.people}><View style={[styles.avatar, { backgroundColor: payer?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{payer?.avatar}</Text></View><Text style={[styles.arrow, { color: colors.secondary }]}>→</Text><View style={[styles.avatar, { backgroundColor: receiver?.color ?? '#777E90' }]}><Text style={styles.avatarText}>{receiver?.avatar}</Text></View></View><View style={{ flex: 1 }}><Text style={[styles.names, { color: colors.text }]}>{payer?.name} → {receiver?.name}</Text><Text style={[styles.transferAmount, { color: colors.primary }]}>{formatNpr(transfer.amountPaisa)}</Text></View></View>; })}
        <Pressable style={[styles.confirm, { backgroundColor: colors.accent }]} onPress={confirm}><Text style={[styles.confirmText, { color: colors.brand }]}>Confirm settlement</Text></Pressable>
      </> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F8F5EA', paddingHorizontal: 18 }, title: { color: '#193A2B', fontSize: 28, fontWeight: '800', paddingTop: 58, marginBottom: 16 }, monthNav: { height: 58, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }, navButton: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center' }, monthText: { color: '#193A2B', fontWeight: '800' }, summary: { borderRadius: 20, padding: 18, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }, summaryItem: { width: '33%' }, summaryLabel: { color: '#718174', fontSize: 11 }, summaryValue: { color: '#193A2B', fontSize: 16, fontWeight: '800', marginTop: 5 }, sectionTitle: { color: '#193A2B', fontSize: 18, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  completeBanner: { width: '100%', height: 44, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 14 }, completeText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  transfer: { minHeight: 82, borderRadius: 20, flexDirection: 'row', alignItems: 'center', padding: 15, marginBottom: 10 }, people: { flexDirection: 'row', alignItems: 'center', marginRight: 10 }, avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: '#fff', fontWeight: '800' }, arrow: { marginHorizontal: 5 }, names: { color: '#193A2B', fontWeight: '700' }, transferAmount: { color: '#075C3B', fontWeight: '800', marginTop: 3 }, paidBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 }, paidText: { fontSize: 12, fontWeight: '800' }, payButton: { height: 38, borderRadius: 19, paddingHorizontal: 13, justifyContent: 'center' }, payText: { fontSize: 12, fontWeight: '800' }, balanceRow: { minHeight: 70, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 8 }, balanceName: { color: '#193A2B', fontWeight: '800' }, balanceNumbers: { alignItems: 'flex-end' }, balanceMeta: { color: '#718174', fontSize: 11 }, balanceValue: { fontWeight: '800', marginTop: 3 }, empty: { color: '#718174', textAlign: 'center', padding: 20 }, confirm: { height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginTop: 14 }, confirmText: { fontSize: 16, fontWeight: '800' },
});
