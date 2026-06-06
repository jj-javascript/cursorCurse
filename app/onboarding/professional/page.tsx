"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useOrganizationList, useUser } from "@clerk/nextjs";
import { useAction, useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Navbar } from "../../../components/Navbar";
import { extractEmailDomain } from "../../../lib/emailDomain";

type Step = "profile" | "detecting" | "nameSearch" | "headPrompt" | "creating";

export default function ProfessionalOnboardingPage() {
  const apiAny = api as any;
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { isLoading: isConvexLoading, isAuthenticated } = useConvexAuth();
  const { setActive } = useOrganizationList();
  const saveProfessionalProfile = useMutation(api.users.saveProfessionalProfile);
  const setPendingOrgJoin = useMutation(api.users.setPendingOrgJoin);
  const setUserAccountType = useAction(api.clerkActions.setUserAccountType);
  const createOrganization = useAction(apiAny.clerkActions.createOrganization);
  const completeProfessionalOnboarding = useMutation(
    api.users.completeProfessionalOnboarding
  );

  const [step, setStep] = useState<Step>("profile");
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectingDone, setDetectingDone] = useState(false);
  const [nameSearchAttempted, setNameSearchAttempted] = useState(false);

  const emailDomain = user?.primaryEmailAddress?.emailAddress
    ? extractEmailDomain(user.primaryEmailAddress.emailAddress)
    : undefined;

  const membership = useQuery(
    apiAny.orgMembers.getCurrentUserMembership,
    step !== "profile" ? {} : "skip"
  );
  const domainOrg = useQuery(
    apiAny.organizations.findByDomain,
    step !== "profile" && emailDomain ? { domain: emailDomain } : "skip"
  );
  const nameMatches = useQuery(
    apiAny.organizations.searchByName,
    step === "nameSearch" && searchQuery.trim()
      ? { query: searchQuery.trim() }
      : "skip"
  );

  const finishWithMembership = useCallback(
    async (clerkOrgId: string) => {
      await setActive?.({ organization: clerkOrgId });
      await completeProfessionalOnboarding({ clerkOrgId });
      router.replace("/org");
    },
    [completeProfessionalOnboarding, router, setActive]
  );

  const goToPending = useCallback(async () => {
    await setPendingOrgJoin({ pending: true });
    router.replace("/onboarding/pending");
  }, [router, setPendingOrgJoin]);

  useEffect(() => {
    if (step !== "detecting") return;

    if (membership) {
      finishWithMembership(membership.clerkOrgId).catch((err) => {
        setError(err instanceof Error ? err.message : "Could not join organization");
        setStep("profile");
      });
      return;
    }

    const timer = window.setTimeout(() => setDetectingDone(true), 4000);
    return () => window.clearTimeout(timer);
  }, [finishWithMembership, membership, step]);

  useEffect(() => {
    if (step !== "detecting" || !detectingDone || membership) return;
    if (membership === undefined || domainOrg === undefined) return;

    if (domainOrg) {
      goToPending().catch((err) => {
        setError(err instanceof Error ? err.message : "Could not save pending state");
      });
      return;
    }

    setSearchQuery(company);
    setNameSearchAttempted(true);
    setStep("nameSearch");
  }, [company, detectingDone, domainOrg, goToPending, membership, step]);

  useEffect(() => {
    if (step !== "nameSearch" || !nameSearchAttempted || nameMatches === undefined) {
      return;
    }

    if (nameMatches.length > 0) {
      goToPending().catch((err) => {
        setError(err instanceof Error ? err.message : "Could not save pending state");
      });
    }
  }, [goToPending, nameMatches, nameSearchAttempted, step]);

  const handleProfileSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = jobTitle.trim();
    const trimmedCompany = company.trim();
    if (!trimmedTitle || !trimmedCompany) return;

    if (!isAuthenticated) {
      setError("Authentication in progress, please wait...");
      return;
    }

    setLoading(true);
    setError(null);
    setDetectingDone(false);
    try {
      await setUserAccountType({ accountType: "professional" });
      await saveProfessionalProfile({
        jobTitle: trimmedTitle,
        company: trimmedCompany,
      });
      setStep("detecting");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setLoading(false);
    }
  };

  const handleNameSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;
    setNameSearchAttempted(true);
    if (nameMatches && nameMatches.length === 0) {
      setStep("headPrompt");
    }
  };

  const handleCreateOrg = async () => {
    setStep("creating");
    setLoading(true);
    setError(null);
    try {
      const result = await createOrganization({
        name: company.trim(),
        domain: emailDomain,
      });
      await setActive?.({ organization: result.clerkOrgId });
      router.replace("/org");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create organization");
      setStep("headPrompt");
      setLoading(false);
    }
  };

  if (!isLoaded || isConvexLoading) {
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
      <main className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-brown-900">
          Set up your professional account
        </h1>
        <p className="mt-2 text-sm text-brown-600">
          Signed in as {user.primaryEmailAddress?.emailAddress}
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}

        {step === "profile" && (
          <form
            onSubmit={handleProfileSubmit}
            className="mt-6 rounded-xl border border-brown-200 bg-white p-6 shadow-sm"
          >
            <label className="block text-sm font-medium text-brown-800">
              Job title
              <input
                type="text"
                value={jobTitle}
                onChange={(event) => setJobTitle(event.target.value)}
                className="mt-1 w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-brown-900"
                placeholder="Product Manager"
                required
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-brown-800">
              Company
              <input
                type="text"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
                className="mt-1 w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-brown-900"
                placeholder="Acme Inc."
                required
              />
            </label>
            <button
              type="submit"
              disabled={loading || !isAuthenticated}
              className="mt-6 w-full rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
            >
              {loading ? "Saving..." : !isAuthenticated ? "Connecting..." : "Continue"}
            </button>
          </form>
        )}

        {step === "detecting" && (
          <div className="mt-6 rounded-xl border border-brown-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-brown-600">
              Checking whether you were invited or if your organization already
              exists...
            </p>
          </div>
        )}

        {step === "nameSearch" && (
          <form
            onSubmit={handleNameSearch}
            className="mt-6 rounded-xl border border-brown-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-brown-900">
              Find your organization
            </h2>
            <p className="mt-2 text-sm text-brown-600">
              We didn&apos;t find a match for your email domain. Search by company
              name to see if your organization already exists.
            </p>
            <label className="mt-4 block text-sm font-medium text-brown-800">
              Company name
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="mt-1 w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-brown-900"
                required
              />
            </label>
            {nameMatches && nameMatches.length > 0 ? (
              <ul className="mt-4 space-y-2">
                {nameMatches.map((org: { _id: string; name: string }) => (
                  <li
                    key={org._id}
                    className="rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-800"
                  >
                    {org.name}
                  </li>
                ))}
              </ul>
            ) : nameSearchAttempted && nameMatches ? (
              <p className="mt-4 text-sm text-brown-600">
                No organizations matched that name.
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900"
              >
                Search
              </button>
              {nameSearchAttempted && nameMatches && nameMatches.length === 0 && (
                <button
                  type="button"
                  onClick={() => setStep("headPrompt")}
                  className="rounded-lg border border-brown-300 bg-brown-50 px-4 py-2.5 text-sm font-medium text-brown-800 hover:bg-brown-100"
                >
                  Continue
                </button>
              )}
            </div>
          </form>
        )}

        {(step === "headPrompt" || step === "creating") && (
          <div className="mt-6 rounded-xl border border-brown-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-brown-900">
              Are you the head of {company.trim()}?
            </h2>
            <p className="mt-2 text-sm text-brown-600">
              No organization matched your company. If you&apos;re the head, you&apos;ll
              become the owner with admin privileges.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleCreateOrg}
                disabled={loading}
                className="rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
              >
                {loading ? "Creating..." : "Yes, create my organization"}
              </button>
              <button
                type="button"
                onClick={() => goToPending()}
                disabled={loading}
                className="rounded-lg border border-brown-300 bg-brown-50 px-4 py-2.5 text-sm font-medium text-brown-800 hover:bg-brown-100 disabled:opacity-60"
              >
                No, I need an invite
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
