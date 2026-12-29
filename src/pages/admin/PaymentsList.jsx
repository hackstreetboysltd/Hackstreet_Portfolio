import { useEffect, useState } from 'react'
import { api, formatKsh } from '../../lib/api'

export default function PaymentsList() {
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  function load() {
    api('/api/admin/orders')
      .then((data) => setOrders(data.orders ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load orders.'))
  }

  useEffect(() => {
    load()
  }, [])

  async function refund(id) {
    if (!window.confirm('Mark this order refunded and revoke launch access? Reverse funds in Paystack manually.')) {
      return
    }
    setBusyId(id)
    try {
      await api(`/api/admin/orders/${id}/refund`, { method: 'POST', body: '{}' })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refund failed.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="admin-panel">
      <h2>Payments</h2>
      <p className="admin-hint">Refund button updates our records only. Reverse M-Pesa in the Paystack dashboard using the receipt.</p>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>App</th>
              <th>Buyer</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Receipt</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{new Date(order.created_at).toLocaleString()}</td>
                <td>{order.app_name}</td>
                <td>{order.user_email}</td>
                <td>{formatKsh(order.total_ksh)}</td>
                <td>{order.status}</td>
                <td>{order.receipt || '—'}</td>
                <td>
                  {order.status === 'paid' ? (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      disabled={busyId === order.id}
                      onClick={() => void refund(order.id)}
                    >
                      {busyId === order.id ? '…' : 'Refund'}
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}