"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAction, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(0)}`;
}

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString();
}

export default function PersonalBillingPage() {
  const apiAny = api as any;
  const searchParams = useSearchParams();
  const subscription = useQuery(api.subscriptions.getPersonalSubscription);
  const personalPlans = useQuery(api.plans.listByType, { type: "personal" });
  const createPortalSession = useAction(apiAny.stripeActions.createPortalSession);
  const createCheckoutSession = useAction(apiAny.stripeActions.createCheckoutSession);
  const [loading, setLoading] = useState(false);
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      setSuccess(true);
    }
  }, [searchParams]);

  async function handleManageBilling() {
    setLoading(true);
    setError(null);
    try {
      const { url } = await createPortalSession({});
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open billing portal");
      setLoading(false);
    }
  }

  async function handleCheckout(priceId: string) {
    setLoadingPriceId(priceId);
    setError(null);
    try {
      const { url } = await createCheckoutSession({
        priceId,
        isOrgSubscription: false,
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
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">Billing</h1>
        <p className="mt-2 text-sm text-brown-600">
          Manage your personal AI subscription.
        </p>

        {success && (
          <p className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            Subscription updated successfully.
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mt-6 rounded-xl border border-brown-200 bg-white p-6 shadow-sm">
          {subscription === undefined ? (
            <p className="text-sm text-brown-600">Loading subscription...</p>
          ) : subscription ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-brown-900">
                    {subscription.plan.name}
                  </h2>
                  <p className="mt-1 text-sm text-brown-600">
                    {formatPrice(subscription.plan.monthlyPrice)}/month
                  </p>
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                  {subscription.subscription.status}
                </span>
              </div>
              <p className="mt-4 text-sm text-brown-600">
                Current period ends {formatDate(subscription.subscription.currentPeriodEnd)}
              </p>
              {subscription.subscription.cancelAtPeriodEnd && (
                <p className="mt-2 text-sm text-amber-700">
                  Cancels at end of billing period.
                </p>
              )}
              <button
                type="button"
                onClick={handleManageBilling}
                disabled={loading}
                className="mt-6 rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
              >
                {loading ? "Opening portal..." : "Manage subscription"}
              </button>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-brown-900">No active plan</h2>
              <p className="mt-2 text-sm text-brown-600">
                Upgrade to unlock AI style transfer, color transformation, and
                visual generation on your boards.
              </p>

              <div className="mt-6 grid gap-4">
                {personalPlans === undefined ? (
                  <p className="text-sm text-brown-600">Loading plans...</p>
                ) : personalPlans.length === 0 ? (
                  <p className="text-sm text-brown-600">
                    No plans available yet.{" "}
                    <Link href="/pricing" className="underline">
                      View pricing
                    </Link>
                  </p>
                ) : (
                  personalPlans.map((plan) => (
                    <div
                      key={plan._id}
                      className="rounded-xl border border-brown-200 bg-brown-50/50 p-5"
                    >
                      <h3 className="text-lg font-semibold text-brown-900">
                        {plan.name}
                      </h3>
                      <p className="mt-1 text-2xl font-semibold text-brown-800">
                        {formatPrice(plan.monthlyPrice)}
                        <span className="text-sm font-normal text-brown-500">/mo</span>
                      </p>
                      <ul className="mt-4 space-y-2 text-sm text-brown-700">
                        {plan.features.map((feature) => (
                          <li key={feature}>• {feature}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => handleCheckout(plan.stripePriceId)}
                        disabled={loadingPriceId === plan.stripePriceId}
                        className="mt-5 w-full rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
                      >
                        {loadingPriceId === plan.stripePriceId
                          ? "Redirecting..."
                          : "Start 14-day trial"}
                      </button>
                    </div>
                  ))
                )}
              </div>

              <p className="mt-4 text-xs text-brown-500">
                All plans include a 14-day free trial. Cancel anytime.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
