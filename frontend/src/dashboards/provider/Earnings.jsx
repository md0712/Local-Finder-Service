import React, { useEffect, useState } from 'react';
import { paymentService } from '../../services/paymentService';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import Loader from '../../components/common/Loader';

const Earnings = () => {
  const { providerProfile } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    paymentService
      .getHistory()
      .then((res) => setPayments(res.payments || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading earnings..." />;

  return (
    <div className="space-y-6">
      <div className="card-surface flex items-center justify-between p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Net Provider Earnings
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-600">
            {formatCurrency(providerProfile?.totalEarnings || 0)}
          </p>
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Transaction History</h2>
        </div>

        {payments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">No transactions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Gross</th>
                  <th className="px-5 py-3">Net Payout</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDate(p.createdAt)}</td>
                    <td className="px-5 py-3 font-medium text-slate-800">
                      {p.booking?.service?.title || 'Service'}
                    </td>
                    <td className="px-5 py-3">{formatCurrency(p.amount)}</td>
                    <td className="px-5 py-3 font-bold text-emerald-600">
                      {formatCurrency(p.providerPayout)}
                    </td>
                    <td className="px-5 py-3 capitalize text-xs font-semibold">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Earnings;
