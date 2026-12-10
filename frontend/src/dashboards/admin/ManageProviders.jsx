import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { getErrorMessage } from '../../utils/helpers';

const ManageProviders = () => {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProviders = async () => {
    try {
      const res = await adminService.getProviders();
      setProviders(res.providers || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviders();
  }, []);

  const updateVerification = async (id, verificationStatus) => {
    try {
      await adminService.verifyProvider(id, verificationStatus);
      toast.success(`Provider ${verificationStatus}`);
      loadProviders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <Loader text="Loading providers..." />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-slate-900">Provider Verification</h1>

      <div className="space-y-4">
        {providers.map((p) => (
          <div key={p._id} className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {p.businessName || p.user?.name}
              </h3>
              <p className="text-xs text-slate-500">
                {p.user?.email} • {p.user?.phone} • {p.experienceYears} yrs exp
              </p>
              <span className="mt-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                Status: {p.verificationStatus}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {p.verificationStatus !== 'approved' && (
                <button
                  onClick={() => updateVerification(p._id, 'approved')}
                  className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Approve
                </button>
              )}
              {p.verificationStatus !== 'rejected' && (
                <button
                  onClick={() => updateVerification(p._id, 'rejected')}
                  className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Reject
                </button>
              )}
              {p.verificationStatus !== 'suspended' && (
                <button
                  onClick={() => updateVerification(p._id, 'suspended')}
                  className="btn-secondary px-3.5 py-1.5 text-xs"
                >
                  Suspend
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManageProviders;
