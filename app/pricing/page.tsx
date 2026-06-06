"use client";

import { useState } from "react";
import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { useAction, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Navbar } from "../../components/Navbar";

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(0)}`;
}

export default function PricingPage() {
  const apiAny = api as any;
  const personalPlans = useQuery(api.plans.listByType, { type: "personal" });
  const orgPlans = useQuery(api.plans.listByType, { type: "org" });
  const createCheckoutSession = useAction(apiAny.stripeActions.createCheckoutSession);
  const [planType, setPlanType] = useState<"personal" | "org">("personal");
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plans = planType === "personal" ? personalPlans : orgPlans;

  async function handleCheckout(priceId: string) {
    setLoadingPriceId(priceId);
    setError(null);
    try {
      const { url } = await createCheckoutSession({
        priceId,
        isOrgSubscription: planType === "org",
      });
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
      setLoadingPriceId(null);
    }
  }

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="text-center">
          <p className="text-sm font-medium uppercase tracking-wider text-brown-500">
            Ideata AI
          </p>
          <h1 className="mt-3 text-4xl font-semibold text-brown-900">
            Unlock AI-powered design
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-brown-600">
            Transform prototypes with style transfer, color schemes, and
            speech-to-visual generation. Personal plans for solo creators, team
            plans for organizations.
          </p>
        </div>

        <div className="mt-10 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setPlanType("personal")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              planType === "personal"
                ? "bg-brown-800 text-brown-50"
                : "border border-brown-300 bg-white text-brown-700"
            }`}
          >
            Personal
          </button>
          <button
            type="button"
            onClick={() => setPlanType("org")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              planType === "org"
                ? "bg-brown-800 text-brown-50"
                : "border border-brown-300 bg-white text-brown-700"
            }`}
          >
            Organization
          </button>
        </div>

        {error && (
          <p className="mx-auto mt-6 max-w-xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-brown-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-brown-900">Free</h2>
            <p className="mt-2 text-3xl font-semibold text-brown-800">$0</p>
            <ul className="mt-6 space-y-2 text-sm text-brown-700">
              <li>• Collaborative Excalidraw boards</li>
              <li>• Real-time presence</li>
              <li>• Meetings & video</li>
              <li>• No AI transforms</li>
            </ul>
            <SignedOut>
              <Link
                href="/signup"
                className="mt-6 inline-flex w-full justify-center rounded-lg border border-brown-300 px-4 py-2.5 text-sm font-medium text-brown-800 hover:bg-brown-50"
              >
                Get started free
              </Link>
            </SignedOut>
            <SignedIn>
              <p className="mt-6 text-center text-sm text-brown-500">
                Your current base plan
              </p>
            </SignedIn>
          </div>

          {plans === undefined ? (
            <div className="md:col-span-2 flex items-center justify-center text-brown-600">
              Loading plans...
            </div>
          ) : (
            plans.map((plan) => (
              <div
                key={plan._id}
                className="rounded-xl border border-brown-800 bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-semibold text-brown-900">
                  {plan.name}
                </h2>
                <p className="mt-2 text-3xl font-semibold text-brown-800">
                  {formatPrice(plan.monthlyPrice)}
                  <span className="text-sm font-normal text-brown-500">/mo</span>
                </p>
                {plan.seatLimit && (
                  <p className="mt-1 text-sm text-brown-600">
                    Up to {plan.seatLimit} seats
                  </p>
                )}
                <ul className="mt-6 space-y-2 text-sm text-brown-700">
                  {plan.features.map((feature) => (
                    <li key={feature}>• {feature}</li>
                  ))}
                </ul>
                <SignedIn>
                  <button
                    type="button"
                    onClick={() => handleCheckout(plan.stripePriceId)}
                    disabled={loadingPriceId === plan.stripePriceId}
                    className="mt-6 w-full rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
                  >
                    {loadingPriceId === plan.stripePriceId
                      ? "Redirecting..."
                      : "Start 14-day trial"}
                  </button>
                </SignedIn>
                <SignedOut>
                  <Link
                    href="/signup"
                    className="mt-6 inline-flex w-full justify-center rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900"
                  >
                    Sign up to subscribe
                  </Link>
                </SignedOut>
              </div>
            ))
          )}
        </div>

        <section className="mt-16 rounded-xl border border-brown-200 bg-white p-8">
          <h2 className="text-xl font-semibold text-brown-900">
            What&apos;s included in AI plans
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="font-medium text-brown-900">Style transfer</h3>
              <p className="mt-2 text-sm text-brown-600">
                Apply aesthetics like midcentury modern, minimalist, or brutalist
                to your entire board.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-brown-900">Color schemes</h3>
              <p className="mt-2 text-sm text-brown-600">
                Describe a mood or palette in natural language and transform your
                design colors.
              </p>
            </div>
            <div>
              <h3 className="font-medium text-brown-900">Visual generation</h3>
              <p className="mt-2 text-sm text-brown-600">
                Turn spoken ideas into images placed directly on your canvas.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
