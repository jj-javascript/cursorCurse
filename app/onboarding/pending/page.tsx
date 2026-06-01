"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useOrganizationList, useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";
import { PendingOrgJoinScreen } from "../../../components/org/PendingOrgJoinScreen";

export default function PendingOnboardingPage() {
  const apiAny = api as any;
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { setActive } = useOrganizationList();
  const currentUser = useQuery(api.users.getCurrent, isLoaded && user ? {} : "skip");
  const membership = useQuery(
    apiAny.orgMembers.getCurrentUserMembership,
    isLoaded && user ? {} : "skip"
  );
  const resetProfessionalOnboarding = useMutation(
    api.users.resetProfessionalOnboarding
  );
  const completeProfessionalOnboarding = useMutation(
    api.users.completeProfessionalOnboarding
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!membership || !currentUser) return;

    const finish = async () => {
      await setActive?.({ organization: membership.clerkOrgId });
      await completeProfessionalOnboarding({ clerkOrgId: membership.clerkOrgId });
      router.replace("/org");
    };

    finish().catch(() => {});
  }, [
    completeProfessionalOnboarding,
    currentUser,
    membership,
    router,
    setActive,
  ]);

  useEffect(() => {
    if (currentUser === undefined) return;
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (
      currentUser.onboardingCompleted &&
      !currentUser.pendingOrgJoin &&
      membership
    ) {
      router.replace("/org");
    }
  }, [currentUser, membership, router]);

  const handleStartOver = async () => {
    setLoading(true);
    try {
      await resetProfessionalOnboarding({});
      router.replace("/onboarding/professional");
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded || currentUser === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Loading...</p>
      </div>
    );
  }

  if (!user || !currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">
          Professional account setup
        </h1>
        <div className="mt-6">
          <PendingOrgJoinScreen
            companyName={currentUser.company ?? "your organization"}
            onStartOver={handleStartOver}
            loading={loading}
          />
        </div>
      </main>
    </div>
  );
}
