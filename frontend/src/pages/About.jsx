import React from 'react';
import { ShieldCheck, Users, Award } from 'lucide-react';

const About = () => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
          About Local Service Finder
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
          We bridge the gap between homeowners and skilled local technicians with transparent
          pricing, verified profiles, and real-time booking management.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="card-surface p-6">
          <ShieldCheck className="mb-3 h-8 w-8 text-blue-600" />
          <h3 className="text-lg font-bold text-slate-900">Verified Professionals</h3>
          <p className="mt-2 text-sm text-slate-500">
            Every provider undergoes document verification and admin approval before accepting jobs.
          </p>
        </div>
        <div className="card-surface p-6">
          <Users className="mb-3 h-8 w-8 text-violet-600" />
          <h3 className="text-lg font-bold text-slate-900">Built for Local Communities</h3>
          <p className="mt-2 text-sm text-slate-500">
            Geo-location search helps you find available experts right in your neighborhood.
          </p>
        </div>
        <div className="card-surface p-6">
          <Award className="mb-3 h-8 w-8 text-emerald-600" />
          <h3 className="text-lg font-bold text-slate-900">Quality & Accountability</h3>
          <p className="mt-2 text-sm text-slate-500">
            Verified customer reviews and real-time chat keep every service transparent.
          </p>
        </div>
      </div>
    </div>
  );
};

export default About;
