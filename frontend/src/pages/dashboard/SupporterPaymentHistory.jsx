import PaymentHistory from "./PaymentHistory";

const columns = [
  { key: "credits", label: "Credits" },
  { key: "amount", label: "Amount ($)" },
  { key: "transactionId", label: "Transaction ID" },
  { key: "date", label: "Date", render: (r) => new Date(r.date).toLocaleString() },
];

export default function SupporterPaymentHistory() {
  return <PaymentHistory endpoint="/payments" columns={columns} />;
}
