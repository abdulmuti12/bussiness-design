/**
 * @param {{ payment_status: string, amount_waiting?: number | string | null, total_payment: number | string | null } | null} transaction
 */
export function manualPaymentConfirmation(transaction) {
  if (transaction?.payment_status !== 'waiting-payment') return null
  return { amount: transaction.amount_waiting ?? transaction.total_payment }
}
