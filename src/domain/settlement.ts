export type Member = {
  id: number;
  name: string;
  avatar?: string;
  color?: string;
};

export type SettlementBalance = {
  memberId: number;
  name: string;
  contributionPaisa: number;
  fairSharePaisa: number;
  balancePaisa: number;
};

export type Transfer = {
  payerId: number;
  receiverId: number;
  amountPaisa: number;
};

export type SettlementResult = {
  totalExpensePaisa: number;
  participantCount: number;
  equalSharePaisa: number;
  balances: SettlementBalance[];
  transfers: Transfer[];
};

export function calculateSettlement(
  members: Member[],
  contributions: Record<number, number>,
  totalExpensePaisa: number,
): SettlementResult {
  const participantCount = members.length;
  if (!participantCount) {
    return { totalExpensePaisa, participantCount: 0, equalSharePaisa: 0, balances: [], transfers: [] };
  }

  const baseShare = Math.floor(totalExpensePaisa / participantCount);
  const remainder = totalExpensePaisa % participantCount;
  const balances = members.map((member, index) => {
    const fairSharePaisa = baseShare + (index < remainder ? 1 : 0);
    const contributionPaisa = contributions[member.id] ?? 0;
    return {
      memberId: member.id,
      name: member.name,
      contributionPaisa,
      fairSharePaisa,
      balancePaisa: contributionPaisa - fairSharePaisa,
    };
  });

  const creditors = balances
    .filter((item) => item.balancePaisa > 0)
    .map((item) => ({ ...item, remaining: item.balancePaisa }))
    .sort((a, b) => b.remaining - a.remaining || a.memberId - b.memberId);
  const debtors = balances
    .filter((item) => item.balancePaisa < 0)
    .map((item) => ({ ...item, remaining: -item.balancePaisa }))
    .sort((a, b) => b.remaining - a.remaining || a.memberId - b.memberId);

  const transfers: Transfer[] = [];
  let creditorIndex = 0;
  let debtorIndex = 0;

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];
    const amountPaisa = Math.min(creditor.remaining, debtor.remaining);

    if (amountPaisa > 0) {
      transfers.push({ payerId: debtor.memberId, receiverId: creditor.memberId, amountPaisa });
      creditor.remaining -= amountPaisa;
      debtor.remaining -= amountPaisa;
    }

    if (creditor.remaining === 0) creditorIndex += 1;
    if (debtor.remaining === 0) debtorIndex += 1;
  }

  return { totalExpensePaisa, participantCount, equalSharePaisa: baseShare, balances, transfers };
}
