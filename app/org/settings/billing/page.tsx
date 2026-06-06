"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useOrganization } from "@clerk/nextjs";
import { useAction, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Navbar } from "../../../../components/Navbar";

function formatPrice(cents: number) {
  return `$${(cents / 100).toFixed(0)}`;
}

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString();
}

export default function OrgBillingPage() {
  const apiAny = api as any;
  const searchParams = useSearchParams();
  const { organization } = useOrganization();
  const convexOrg = useQuery(
    apiAny.organizations.getByClerkOrgId,
    organization?.id ? { clerkOrgId: organization.id } : "skip"
  ) as { _id: Id<"organizations">; name: string } | null | undefined;

  const subscription = useQuery(
    api.subscriptions.getOrgSubscription,
    convexOrg?._id ? { organizationId: convexOrg._id } : "skip"
  );
  const createPortalSession = useAction(apiAny.stripeActions.createPortalSession);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (searchParams.get("success") === "true") {
      setSuccess(true);
    }
  }, [searchParams]);

  async function handleManageBilling() {
    if (!convexOrg?._id) return;
    setLoading(true);
    setError(null);
    try {
      const { url } = await createPortalSession({
        organizationId: convexOrg._id,
      });
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open billing portal");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <Link href="/org" className="text-sm text-brown-600 hover:text-brown-900">
          ← Back to organization
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-brown-900">
          Organization billing
        </h1>
        <p className="mt-2 text-sm text-brown-600">
          {convexOrg?.name
            ? `Manage AI subscription for ${convexOrg.name}.`
            : "Manage your organization's AI subscription."}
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
                    {subscription.plan.seatLimit
                      ? ` · up to ${subscription.plan.seatLimit} seats`
                      : ""}
                  </p>
                </div>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                  {subscription.subscription.status}
                </span>
              </div>
              <p className="mt-4 text-sm text-brown-600">
                All organization members get AI access on org and team boards.
              </p>
              <p className="mt-2 text-sm text-brown-600">
                Current period ends{" "}
                {formatDate(subscription.subscription.currentPeriodEnd)}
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
                Subscribe to unlock AI features for every member on organization
                and team boards.
              </p>
              <Link
                href="/pricing"
                className="mt-6 inline-flex rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900"
              >
                View organization plans
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
