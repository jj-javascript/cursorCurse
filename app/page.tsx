import Link from "next/link";
import { HowItWorksAnimation } from "../components/how-it-works/HowItWorksAnimation";
import { Navbar } from "../components/Navbar";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-24 md:pt-28 md:pb-32">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-sm font-medium uppercase tracking-wider text-brown-500">
              Collaborative B2B Brainstorming
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-brown-900 sm:text-5xl md:text-6xl">
              Turn team ideas into{" "}
              <span className="text-brown-600">outcomes</span>
            </h1>
            <p className="mt-6 text-lg text-brown-600 sm:text-xl">
              Ideata is the shared workspace where teams capture, refine, and act on ideas—in real time, with clarity.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/signup/personal"
                className="rounded-lg bg-brown-800 px-6 py-3.5 text-base font-medium text-brown-50 hover:bg-brown-900 transition-colors"
              >
                Start personally
              </Link>
              <Link
                href="/signup/professional"
                className="rounded-lg border border-brown-300 bg-brown-50 px-6 py-3.5 text-base font-medium text-brown-800 hover:bg-brown-100 transition-colors"
              >
                Start professionally
              </Link>
              <Link
                href="/pricing"
                className="rounded-lg border border-brown-300 bg-brown-50 px-6 py-3.5 text-base font-medium text-brown-800 hover:bg-brown-100 transition-colors"
              >
                View pricing
              </Link>
            </div>
          </div>
        </section>

        {/* Pricing teaser */}
        <section id="pricing" className="border-t border-brown-200 py-16">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-2xl font-semibold text-brown-900">
              AI-powered design, when you need it
            </h2>
            <p className="mt-3 text-brown-600">
              Free collaborative boards for every team. Upgrade to Ideata AI for
              style transfer, color transforms, and visual generation.
            </p>
            <Link
              href="/pricing"
              className="mt-6 inline-flex rounded-lg bg-brown-800 px-6 py-3 text-sm font-medium text-brown-50 hover:bg-brown-900"
            >
              See pricing
            </Link>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="border-t border-brown-200 bg-brown-100/50 py-20 overflow-hidden"
        >
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-center text-2xl font-semibold text-brown-900 sm:text-3xl">
              How it works
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-brown-600">
              From scheduling to shipping—a simple flow your whole team can follow.
            </p>

            <ol className="mx-auto mt-14 max-w-4xl list-none space-y-14 sm:space-y-16">
              <li>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brown-800 text-sm font-semibold text-brown-50 shadow-sm"
                    aria-hidden
                  >
                    1
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-brown-900 sm:text-xl">
                      Schedule a call with your team
                    </h3>
                    <p className="mt-2 text-brown-600">
                      Set a time, send invites, and show up aligned—so when you open the canvas,
                      everyone’s ready to contribute.
                    </p>
                  </div>
                </div>
              </li>

              <li>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brown-800 text-sm font-semibold text-brown-50 shadow-sm"
                    aria-hidden
                  >
                    2
                  </span>
                  <div className="min-w-0 flex-1 space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold text-brown-900 sm:text-xl">
                        Bring your ideas to life together
                      </h3>
                      <p className="mt-2 text-brown-600">
                        Brainstorm on a shared canvas in real time—notes, connections, and a
                        working mockup that evolves as your team talks.
                      </p>
                    </div>
                    <HowItWorksAnimation />
                  </div>
                </div>
              </li>

              <li>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brown-800 text-sm font-semibold text-brown-50 shadow-sm"
                    aria-hidden
                  >
                    3
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold text-brown-900 sm:text-xl">
                      Share your designs or save to continue working on later
                    </h3>
                    <p className="mt-2 text-brown-600">
                      Export or share a link with stakeholders, or leave everything in the
                      workspace—pick up right where you left off whenever you’re ready.
                    </p>
                  </div>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* Features strip */}
        <section id="features" className="border-t border-brown-200 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <h2 className="text-center text-2xl font-semibold text-brown-900 sm:text-3xl">
              Built for B2B teams
            </h2>
            <ul className="mx-auto mt-12 flex max-w-3xl flex-wrap justify-center gap-x-12 gap-y-4 text-brown-600 sm:gap-x-16">
              <li>Real-time collaboration</li>
              <li>Workspaces & permissions</li>
              <li>Integrations (Slack, Notion)</li>
              <li>Export & reporting</li>
              <li>SSO & security</li>
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-brown-200 bg-brown-800 py-20">
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-2xl font-semibold text-brown-50 sm:text-3xl">
              Ready to brainstorm better?
            </h2>
            <p className="mt-4 text-brown-200">
              Join teams that use Ideata to turn ideas into action.
            </p>
            <div className="mt-8">
              <Link
                href="/signup"
                className="inline-flex rounded-lg bg-brown-50 px-6 py-3.5 text-base font-medium text-brown-900 hover:bg-brown-100 transition-colors"
              >
                Get started — it’s free
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-brown-200 bg-brown-100/50 py-10">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-sm text-brown-600">Ideata. Collaborative B2B brainstorming. © 2026</span>
          <div className="flex gap-6 text-sm text-brown-600">
            <Link href="/privacy" className="hover:text-brown-900 transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-brown-900 transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
