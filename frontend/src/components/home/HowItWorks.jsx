import React from 'react';
import { Search, CalendarCheck, CheckCircle2 } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    icon: Search,
    title: 'Search Nearby Pros',
    description: 'Set your location and compare verified professionals by category, rating, and upfront price.',
  },
  {
    num: '02',
    icon: CalendarCheck,
    title: 'Book Your Time Slot',
    description: 'Pick a convenient date and hour, describe the issue, and confirm in seconds.',
  },
  {
    num: '03',
    icon: CheckCircle2,
    title: 'Track, Pay & Review',
    description: 'Chat directly with your technician, pay securely online, and rate the service.',
  },
];

const HowItWorks = () => {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Simple Process</p>
        <h2 className="mt-1 text-2xl font-extrabold text-stone-900 sm:text-3xl">How It Works</h2>
        <p className="mt-2 text-sm text-stone-500">
          Book trusted local help in three straightforward steps
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div
              key={step.title}
              style={{ animationDelay: `${idx * 100}ms` }}
              className="card-surface animate-fade-in-up group relative p-6 transition-all duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-md"
            >
              <span className="font-display text-3xl font-extrabold text-stone-200 transition-colors group-hover:text-teal-200">
                {step.num}
              </span>
              <div className="mt-3 mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-transform duration-300 group-hover:scale-110">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-stone-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-500">{step.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default HowItWorks;
