import assert from 'node:assert/strict'
import test from 'node:test'
import { manualPaymentConfirmation } from './payment-confirmation.mjs'

test('offers one confirmation for the remainder of a partially paid checkout', () => {
  const checkout = { payment_status: 'waiting-payment', total_payment: '400000', amount_waiting: '310000' }
  assert.deepEqual(manualPaymentConfirmation(checkout), { amount: '310000' })
  assert.equal(manualPaymentConfirmation({ ...checkout, payment_status: 'paid-manual', amount_waiting: 0 }), null)
})

test('uses the original total for old API responses and preserves an explicit zero remainder', () => {
  const checkout = { payment_status: 'waiting-payment', total_payment: 400000 }
  assert.deepEqual(manualPaymentConfirmation(checkout), { amount: 400000 })
  assert.deepEqual(manualPaymentConfirmation({ ...checkout, amount_waiting: 0 }), { amount: 0 })
})

test('blocks manual confirmation for statuses that require review or are already final', () => {
  for (const status of ['mixed', 'paid', 'paid-manual', 'failed', 'refunded', 'cancel']) {
    assert.equal(manualPaymentConfirmation({ payment_status: status, total_payment: 400000 }), null, status)
  }
  assert.equal(manualPaymentConfirmation(null), null)
})

test('stops offering confirmation when the payment deadline passes', () => {
  const due = '2026-12-14T12:00:00Z'
  const checkout = { payment_status: 'waiting-payment', total_payment: 150000, payment_due_at: due }
  assert.deepEqual(manualPaymentConfirmation(checkout, Date.parse(due) - 1), { amount: 150000 })
  assert.equal(manualPaymentConfirmation(checkout, Date.parse(due)), null)
})
