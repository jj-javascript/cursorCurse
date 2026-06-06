"use client";

import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";

type UpgradeModalProps = {
  open: boolean;
  onClose: () => void;
  feature?: string;
  organizationId?: Id<"organizations">;
  defaultType?: "personal" | "org";
};

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(0)}`;
}

export function UpgradeModal({
  open,
  onClose,
  feature,
  organizationId,
  defaultType = "personal",
}: UpgradeModalProps) {
  const apiAny = api as any;
  const personalPlans = useQuery(api.plans.listByType, { type: "personal" });
  const orgPlans = useQuery(api.plans.listByType, { type: "org" });
  const createCheckoutSession = useAction(apiAny.stripeActions.createCheckoutSession);
  const [loadingPriceId, setLoadingPriceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [planType, setPlanType] = useState<"personal" | "org">(defaultType);

  const plans = planType === "personal" ? personalPlans : orgPlans;

  async function handleUpgrade(priceId: string) {
    setLoadingPriceId(priceId);
    setError(null);
    try {
      const { url } = await createCheckoutSession({
        priceId,
        isOrgSubscription: planType === "org",
        organizationId: planType === "org" ? organizationId : undefined,
      });
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start checkout");
      setLoadingPriceId(null);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-brown-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-brown-900">
              Upgrade to unlock AI features
            </h2>
            <p className="mt-2 text-sm text-brown-600">
              {feature
                ? `${feature} requires an Ideata AI subscription.`
                : "Get style transfer, color transformation, and AI visual generation."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-brown-500 hover:bg-brown-100 hover:text-brown-800"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setPlanType("personal")}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              planType === "personal"
                ? "bg-brown-800 text-brown-50"
                : "border border-brown-300 text-brown-700"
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
                : "border border-brown-300 text-brown-700"
            }`}
          >
            Organization
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {plans === undefined ? (
            <p className="text-sm text-brown-600">Loading plans...</p>
          ) : plans.length === 0 ? (
            <p className="text-sm text-brown-600">
              No plans available yet. Ask your admin to configure billing.
            </p>
          ) : (
            plans.map((plan) => (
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
                {plan.seatLimit && (
                  <p className="mt-1 text-sm text-brown-600">
                    Up to {plan.seatLimit} seats
                  </p>
                )}
                <ul className="mt-4 space-y-2 text-sm text-brown-700">
                  {plan.features.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => handleUpgrade(plan.stripePriceId)}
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

        <p className="mt-4 text-center text-xs text-brown-500">
          All plans include a 14-day free trial. Cancel anytime.
        </p>
      </div>
    </div>
  );
}
