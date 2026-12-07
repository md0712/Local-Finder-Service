import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-stone-900 text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">
                Local<span className="text-teal-400">Finder</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-stone-400">
              Connecting neighborhoods with vetted electricians, plumbers, carpenters, AC
              technicians, and home care specialists.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Popular Services</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-400">
              <li><Link to="/services" className="transition hover:text-teal-400">Electricians</Link></li>
              <li><Link to="/services" className="transition hover:text-teal-400">Plumbers</Link></li>
              <li><Link to="/services" className="transition hover:text-teal-400">AC Technicians</Link></li>
              <li><Link to="/services" className="transition hover:text-teal-400">Home Cleaning</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Company</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-400">
              <li><Link to="/about" className="transition hover:text-teal-400">About Us</Link></li>
              <li><Link to="/contact" className="transition hover:text-teal-400">Contact Support</Link></li>
              <li><Link to="/register?role=provider" className="transition hover:text-teal-400">Become a Provider</Link></li>
              <li><Link to="/login" className="transition hover:text-teal-400">Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Get in Touch</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-stone-400">
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-400" /> support@localservicefinder.com</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-400" /> +91 80 4123 5678</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-400" /> Bengaluru, India</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-stone-800 pt-6 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} Local Service Finder. Crafted for trusted local services.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
