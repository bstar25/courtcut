import Link from 'next/link';
import {
  Keyboard,
  Target,
  Share2,
  PenTool,
  Check,
  ArrowRight,
  Play,
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center font-black text-slate-950">
              C
            </div>
            <span className="font-bold text-lg tracking-tight">CourtCut</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm text-slate-300 hover:text-white font-medium"
            >
              Coach Login
            </Link>
            <Link
              href="/signup"
              className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
            >
              Start Free Trial
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-semibold px-3.5 py-1.5 rounded-full mb-6">
          Built for AAU, Travel &amp; High School Basketball Programs
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Break Down Game Film in{' '}
          <span className="text-orange-500">15 Minutes</span>, Not All Sunday Night.
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Tag Pick &amp; Rolls, BLOBs, and player touches with single-key hotkeys.
          Generate interactive shot charts and 1-click recruiting reels your players
          can send straight to college coaches—at a fraction of Hudl’s price.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/signup"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold px-7 py-3.5 rounded-xl text-base transition shadow-lg shadow-orange-500/20"
          >
            Try Free for 14 Days
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="#features"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-semibold px-7 py-3.5 rounded-xl text-base transition"
          >
            <Play className="w-4 h-4 text-orange-500 fill-current" />
            See How It Works
          </a>
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center mb-4">
              <Keyboard className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base mb-2">Hotkey Possession Tagging</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Tap <code className="text-orange-400">P</code> for Pick &amp; Roll or{' '}
              <code className="text-orange-400">T</code> for Transition. Automatically clips
              6 seconds before and 3 seconds after without touching a timeline.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base mb-2">Clickable Shot Charts</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Plot makes and misses on a 2D half-court. Click any dot on the chart to jump
              the video straight to that exact shot attempt.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center mb-4">
              <PenTool className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base mb-2">Court Telestrator</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Freeze any frame to draw cut arrows, screen T-bars, and defensive rotations
              that play back automatically for your team.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-500 flex items-center justify-center mb-4">
              <Share2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base mb-2">1-Click Recruiting Links</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Filter every play involving #12 across an entire tournament weekend and
              generate an instant link for parents and college coaches.
            </p>
          </div>
        </div>
      </section>

      {/* Simple Club Pricing */}
      <section className="max-w-4xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">Simple Season Pricing for Clubs</h2>
          <p className="text-slate-400 text-sm mt-2">
            One predictable invoice. Easy to include in player tournament dues.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Single Team */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-bold">Single Team</h3>
              <p className="text-xs text-slate-400 mt-1">
                Ideal for independent varsity or travel squads
              </p>
              <div className="my-6">
                <span className="text-4xl font-extrabold">$99</span>
                <span className="text-slate-400 text-sm"> / year</span>
              </div>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> 1 Team &amp; Unlimited Players
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Hotkey Tagging &amp; Shot Charts
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Shareable Recruiting Links
                </li>
              </ul>
            </div>

            <Link
              href="/signup"
              className="mt-8 block text-center bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl text-sm transition"
            >
              Start 14-Day Free Trial
            </Link>
          </div>

          {/* Club Pro */}
          <div className="bg-slate-900 border-2 border-orange-500 rounded-2xl p-8 flex flex-col justify-between relative">
            <span className="absolute -top-3 right-6 bg-orange-500 text-white text-[11px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full">
              Most Popular
            </span>
            <div>
              <h3 className="text-lg font-bold">Club Pro</h3>
              <p className="text-xs text-slate-400 mt-1">
                For multi-team AAU programs &amp; academies
              </p>
              <div className="my-6">
                <span className="text-4xl font-extrabold">$299</span>
                <span className="text-slate-400 text-sm"> / year</span>
              </div>
              <ul className="space-y-3 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Up to 12 Teams Included
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Full Telestrator &amp; Multi-Game Reels
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Club-Wide Admin &amp; Assistant Logins
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-orange-500" /> Priority Roster Onboarding
                </li>
              </ul>
            </div>

            <Link
              href="/signup"
              className="mt-8 block text-center bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-xl text-sm transition"
            >
              Start 14-Day Free Trial
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
