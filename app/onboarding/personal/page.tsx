"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useAction, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";

export default function PersonalOnboardingPage() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const completePersonalOnboarding = useMutation(api.users.completePersonalOnboarding);
  const setUserAccountType = useAction(api.clerkActions.setUserAccountType);

  useEffect(() => {
    const run = async () => {
      if (!isLoaded || !user) return;
      try {
        await setUserAccountType({ accountType: "personal" });
        await completePersonalOnboarding({});
        router.replace("/dashboard");
      } catch {
        router.replace("/dashboard");
      }
    };
    run();
  }, [completePersonalOnboarding, isLoaded, router, setUserAccountType, user]);

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto flex max-w-2xl items-center justify-center px-6 py-20">
        <p className="text-brown-600">Setting up your personal workspace...</p>
      </main>
    </div>
  );
}
