"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useAction, useConvexAuth, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";

export default function PersonalOnboardingPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { isLoading: isConvexLoading, isAuthenticated } = useConvexAuth();
  const completePersonalOnboarding = useMutation(api.users.completePersonalOnboarding);
  const setUserAccountType = useAction(api.clerkActions.setUserAccountType);
  const [error, setError] = useState<string | null>(null);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const setupStartedRef = useRef(false);

  const runSetup = useCallback(async () => {
    if (!user) return;

    setupStartedRef.current = true;
    setIsSettingUp(true);
    setError(null);
    try {
      await setUserAccountType({ accountType: "personal" });
      await completePersonalOnboarding({});
      router.replace("/dashboard");
    } catch (err) {
      setupStartedRef.current = false;
      setError(
        err instanceof Error ? err.message : "Could not set up your personal workspace"
      );
    } finally {
      setIsSettingUp(false);
    }
  }, [completePersonalOnboarding, router, setUserAccountType, user]);

  useEffect(() => {
    if (!isLoaded || !user || isConvexLoading || !isAuthenticated) return;
    if (setupStartedRef.current) return;

    setupStartedRef.current = true;
    void runSetup();
  }, [isAuthenticated, isConvexLoading, isLoaded, runSetup, user]);

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-4 px-6 py-20">
        {error ? (
          <>
            <p className="text-center text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => void runSetup()}
              disabled={isSettingUp}
              className="rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
            >
              {isSettingUp ? "Retrying..." : "Try again"}
            </button>
          </>
        ) : (
          <p className="text-brown-600">
            {isSettingUp ? "Setting up your personal workspace..." : "Preparing..."}
          </p>
        )}
      </main>
    </div>
  );
}
