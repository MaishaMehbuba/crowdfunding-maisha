import PaymentHistory from "./PaymentHistory";
import StatusBadge from "../../components/StatusBadge";

const columns = [
  { key: "withdrawal_credit", label: "Credits Withdrawn" },
  { key: "gross_amount", label: "Gross ($)", render: (r) => `$${(r.gross_amount ?? r.withdrawal_amount).toFixed?.(2) ?? r.gross_amount}` },
  { key: "platform_fee", label: "Fee ($)", render: (r) => `$${(r.platform_fee ?? 0).toFixed?.(2) ?? r.platform_fee}` },
  { key: "withdrawal_amount", label: "Net ($)" },
  { key: "payment_system", label: "Payment System" },
  { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} /> },
  { key: "withdraw_date", label: "Date", render: (r) => new Date(r.withdraw_date).toLocaleString() },
];

export default function CreatorPaymentHistory() {
  return <PaymentHistory endpoint="/withdrawals" columns={columns} />;
}
