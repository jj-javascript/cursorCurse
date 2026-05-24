"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useOrganizationList, useUser } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";

function InviteAcceptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoaded } = useUser();
  const { setActive } = useOrganizationList();
  const completeOnboarding = useMutation(api.users.completeOnboarding);
  const [status, setStatus] = useState("Preparing your workspace...");

  const clerkOrgId = useMemo(
    () =>
      searchParams.get("organization_id") ??
      searchParams.get("org_id") ??
      searchParams.get("organizationId"),
    [searchParams]
  );

  useEffect(() => {
    const run = async () => {
      if (!isLoaded || !user) return;
      if (!clerkOrgId) {
        setStatus("Invite accepted. You can continue to your dashboard.");
        return;
      }

      try {
        await setActive?.({ organization: clerkOrgId });
        await completeOnboarding({ mode: "organization", clerkOrgId });
        setStatus("Invite accepted. Redirecting to your organization...");
        router.push("/org");
      } catch (error) {
        setStatus(
          error instanceof Error
            ? error.message
            : "Could not finish invite setup. Please try again."
        );
      }
    };
    run();
  }, [clerkOrgId, completeOnboarding, isLoaded, router, setActive, user]);

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">Accept organization invite</h1>
        <p className="mt-3 rounded-lg border border-brown-200 bg-white px-4 py-3 text-sm text-brown-700">
          {status}
        </p>
      </main>
    </div>
  );
}

export default function InviteAcceptPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brown-100/40" />}>
      <InviteAcceptContent />
    </Suspense>
  );
}
