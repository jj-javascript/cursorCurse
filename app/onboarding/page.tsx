"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, useOrganizationList } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Navbar } from "../../components/Navbar";
import { OnboardingChoice } from "../../components/org/OnboardingChoice";
import { CreateOrganizationForm } from "../../components/org/CreateOrganizationForm";

export default function OnboardingPage() {
  const apiAny = api as any;
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { createOrganization, setActive } = useOrganizationList();
  const completeOnboarding = useMutation(api.users.completeOnboarding);
  const ensureConvexOrg = useMutation(apiAny.organizations.ensureConvexOrg);
  const [showCreateOrg, setShowCreateOrg] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseIndividual = async () => {
    setLoading(true);
    setError(null);
    try {
      await completeOnboarding({ mode: "individual" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete onboarding");
      setLoading(false);
    }
  };

  const createOrg = async ({ name, slug }: { name: string; slug: string }) => {
    setLoading(true);
    setError(null);
    try {
      const organization = await createOrganization?.({ name, slug });
      const clerkOrgId = organization?.id;
      if (!clerkOrgId) {
        throw new Error("Failed to create organization in Clerk");
      }
      await setActive?.({ organization: clerkOrgId });
      await ensureConvexOrg({
        clerkOrgId,
        name: organization.name ?? name,
        slug: organization.slug ?? slug,
        imageUrl: organization.imageUrl ?? undefined,
      });
      await completeOnboarding({ mode: "organization", clerkOrgId });
      router.push("/org");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create organization");
      setLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Please sign in first.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">Set up your workspace</h1>
        <p className="mt-2 text-sm text-brown-600">
          Choose how you want to start using Ideata.
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}

        {!showCreateOrg ? (
          <div className="mt-6">
            <OnboardingChoice
              onSelectIndividual={chooseIndividual}
              onSelectOrganization={() => setShowCreateOrg(true)}
            />
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <CreateOrganizationForm
              onSubmit={createOrg}
              loading={loading}
              error={error}
            />
            <button
              type="button"
              onClick={() => setShowCreateOrg(false)}
              className="text-sm text-brown-600 hover:text-brown-900"
            >
              Back
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
