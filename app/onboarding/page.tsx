"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const currentUser = useQuery(api.users.getCurrent, isLoaded && user ? {} : "skip");

  useEffect(() => {
    if (!isLoaded || currentUser === undefined) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (currentUser?.pendingOrgJoin) {
      router.replace("/onboarding/pending");
      return;
    }

    if (currentUser?.onboardingCompleted) {
      if (currentUser.accountType === "professional") {
        router.replace("/org");
      } else {
        router.replace("/dashboard");
      }
      return;
    }

    if (currentUser?.accountType === "professional") {
      router.replace("/onboarding/professional");
      return;
    }

    router.replace("/onboarding/personal");
  }, [currentUser, isLoaded, router, user]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-brown-600">Redirecting...</p>
    </div>
  );
}
