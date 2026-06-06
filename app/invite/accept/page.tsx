"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useOrganizationList, useUser } from "@clerk/nextjs";
import { useAction, useConvexAuth, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";

function InviteAcceptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoaded } = useUser();
  const { isLoading: isConvexLoading, isAuthenticated } = useConvexAuth();
  const { setActive } = useOrganizationList();
  const setUserAccountType = useAction(api.clerkActions.setUserAccountType);
  const completeProfessionalOnboarding = useMutation(
    api.users.completeProfessionalOnboarding
  );
  const [status, setStatus] = useState("Preparing your workspace...");
  const [error, setError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const acceptStartedRef = useRef(false);

  const clerkOrgId = useMemo(
    () =>
      searchParams.get("organization_id") ??
      searchParams.get("org_id") ??
      searchParams.get("organizationId"),
    [searchParams]
  );

  const runAccept = useCallback(async () => {
    if (!user || !clerkOrgId) return;

    acceptStartedRef.current = true;
    setIsAccepting(true);
    setError(null);
    setStatus("Preparing your workspace...");
    try {
      await setUserAccountType({ accountType: "professional" });
      await setActive?.({ organization: clerkOrgId });
      await completeProfessionalOnboarding({ clerkOrgId });
      setStatus("Invite accepted. Redirecting to your organization...");
      router.replace("/org");
    } catch (err) {
      acceptStartedRef.current = false;
      const message =
        err instanceof Error
          ? err.message
          : "Could not finish invite setup. Please try again.";
      setError(message);
      setStatus(message);
    } finally {
      setIsAccepting(false);
    }
  }, [
    clerkOrgId,
    completeProfessionalOnboarding,
    router,
    setActive,
    setUserAccountType,
    user,
  ]);

  useEffect(() => {
    if (!isLoaded || isConvexLoading) return;

    if (!user) {
      router.replace(
        `/signup/professional${clerkOrgId ? `?redirect_url=/invite/accept?organization_id=${clerkOrgId}` : ""}`
      );
      return;
    }

    if (!clerkOrgId) {
      setStatus("Invite accepted. Redirecting...");
      router.replace("/onboarding/professional");
      return;
    }

    if (!isAuthenticated) return;
    if (acceptStartedRef.current) return;

    acceptStartedRef.current = true;
    void runAccept();
  }, [
    clerkOrgId,
    isAuthenticated,
    isConvexLoading,
    isLoaded,
    router,
    runAccept,
    user,
  ]);

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">Accept organization invite</h1>
        <p
          className={`mt-3 rounded-lg border px-4 py-3 text-sm ${
            error
              ? "border-red-200 bg-red-50 text-red-800"
              : "border-brown-200 bg-white text-brown-700"
          }`}
        >
          {status}
        </p>
        {error && (
          <button
            type="button"
            onClick={() => void runAccept()}
            disabled={isAccepting}
            className="mt-4 rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
          >
            {isAccepting ? "Retrying..." : "Try again"}
          </button>
        )}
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
