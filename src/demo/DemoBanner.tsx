import { Link } from 'react-router-dom';

// Thin bar shown on every screen of the public demo.
export function DemoBanner() {
  return (
    <div className="relative z-[60] w-full bg-amber-400 text-black text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span className="font-semibold">Demo — sample member, sample data.</span>
        <span>Nothing is saved, sent or charged. AI results are samples.</span>
        <Link to="/trainer" className="underline font-medium">Trainer view</Link>
        <Link to="/dashboard" className="underline font-medium">Member view</Link>
      </div>
    </div>
  );
}
