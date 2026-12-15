/**
 * @param {{ payment_status: string, payment_due_at?: string | null, amount_waiting?: number | string | null, total_payment: number | string | null } | null} transaction
 */
export function manualPaymentConfirmation(transaction, now = Date.now()) {
  if (transaction?.payment_status !== 'waiting-payment') return null
  if (transaction.payment_due_at && Date.parse(transaction.payment_due_at) <= now) return null
  return { amount: transaction.amount_waiting ?? transaction.total_payment }
}
