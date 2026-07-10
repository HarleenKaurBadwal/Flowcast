export interface LinkableAccount {
  id: string;
  label: string;
  mask: string;
  balance: number;
  type: "checking" | "savings" | "credit_card";
}

export const LINKABLE_ACCOUNTS: LinkableAccount[] = [
  {
    id: "checking",
    label: "Business checking",
    mask: "•••• 4821",
    balance: 18500,
    type: "checking",
  },
  {
    id: "savings",
    label: "Business savings",
    mask: "•••• 9033",
    balance: 8200,
    type: "savings",
  },
  {
    id: "credit_card",
    label: "Business credit card",
    mask: "•••• 7712",
    balance: -1240,
    type: "credit_card",
  },
];

export function accountsForType(accountTypeId: string): LinkableAccount[] {
  if (accountTypeId === "business_checking") {
    return LINKABLE_ACCOUNTS.filter((a) => a.type === "checking" || a.type === "savings");
  }
  if (accountTypeId === "business_savings") {
    return LINKABLE_ACCOUNTS.filter((a) => a.type === "savings" || a.type === "checking");
  }
  return LINKABLE_ACCOUNTS.filter((a) => a.type === "credit_card" || a.type === "checking");
}
