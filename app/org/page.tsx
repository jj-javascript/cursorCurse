"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useOrganization, useOrganizationList, useUser } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Navbar } from "../../components/Navbar";
import { CreateTeamDialog } from "../../components/org/CreateTeamDialog";
import { InviteMemberDialog } from "../../components/org/InviteMemberDialog";
import { OrgMembersPanel } from "../../components/org/OrgMembersPanel";

export default function OrgPage() {
  const apiAny = api as any;
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { isAuthenticated, isLoading: isConvexAuthLoading } = useConvexAuth();
  const { organization } = useOrganization();
  const { setActive } = useOrganizationList();
  const canRunAuthedQueries = isAuthenticated;
  const currentUser = useQuery(api.users.getCurrent, canRunAuthedQueries ? {} : "skip");
  const membership = useQuery(
    apiAny.orgMembers.getCurrentUserMembership,
    canRunAuthedQueries ? {} : "skip"
  );
  const convexOrg = useQuery(
    apiAny.organizations.getByClerkOrgId,
    canRunAuthedQueries && organization?.id
      ? { clerkOrgId: organization.id }
      : "skip"
  ) as
    | {
        _id: Id<"organizations">;
        name: string;
      }
    | null
    | undefined;
  const teams = useQuery(
    apiAny.teams.listByOrg,
    convexOrg?._id ? { organizationId: convexOrg._id } : "skip"
  ) as
    | Array<{
        _id: Id<"teams">;
        name: string;
        memberCount: number;
      }>
    | undefined;
  const pendingInvites = useQuery(
    apiAny.orgInvites.listPendingByOrg,
    convexOrg?._id ? { organizationId: convexOrg._id } : "skip"
  ) as
    | Array<{
        _id: Id<"orgInvites">;
        email: string;
        role: "admin" | "member";
      }>
    | undefined;

  useEffect(() => {
    if (!membership || organization) return;
    setActive?.({ organization: membership.clerkOrgId }).catch(() => {});
  }, [membership, organization, setActive]);

  useEffect(() => {
    if (!currentUser) return;

    if (currentUser.accountType === "personal") {
      router.replace("/dashboard");
      return;
    }

    if (currentUser.pendingOrgJoin) {
      router.replace("/onboarding/pending");
      return;
    }

    if (currentUser.onboardingCompleted === false) {
      router.replace("/onboarding/professional");
      return;
    }

    if (membership === null) {
      router.replace("/onboarding/pending");
    }
  }, [currentUser, membership, router]);

  if (!isLoaded || isConvexAuthLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Please sign in to manage your organization.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-brown-900">
              {convexOrg?.name ?? "Organization"}
            </h1>
            <p className="text-sm text-brown-600">
              Manage members, invites, and teams.
            </p>
          </div>
          {convexOrg && (
            <Link
              href="/org/settings/billing"
              className="rounded-lg border border-brown-300 bg-white px-4 py-2 text-sm font-medium text-brown-800 hover:bg-brown-50"
            >
              Billing & AI
            </Link>
          )}
        </div>

        {!organization ? (
          <p className="rounded-lg border border-brown-200 bg-white p-4 text-sm text-brown-700">
            Select an organization to continue.
          </p>
        ) : !convexOrg ? (
          <p className="rounded-lg border border-brown-200 bg-white p-4 text-sm text-brown-700">
            Loading organization data...
          </p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-4 rounded-xl border border-brown-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-brown-900">People</h2>
              <InviteMemberDialog organizationId={convexOrg._id} />
              <OrgMembersPanel organizationId={convexOrg._id} />
              <div>
                <h3 className="mb-2 text-sm font-semibold text-brown-900">
                  Pending invites
                </h3>
                {pendingInvites === undefined ? (
                  <p className="text-sm text-brown-600">Loading invites...</p>
                ) : pendingInvites.length === 0 ? (
                  <p className="text-sm text-brown-600">No pending invites.</p>
                ) : (
                  <ul className="space-y-2">
                    {pendingInvites.map((invite) => (
                      <li
                        key={invite._id}
                        className="rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-800"
                      >
                        {invite.email} ({invite.role})
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="space-y-4 rounded-xl border border-brown-200 bg-white p-5">
              <h2 className="text-lg font-semibold text-brown-900">Teams</h2>
              <CreateTeamDialog organizationId={convexOrg._id} />
              {teams === undefined ? (
                <p className="text-sm text-brown-600">Loading teams...</p>
              ) : teams.length === 0 ? (
                <p className="text-sm text-brown-600">Create your first team.</p>
              ) : (
                <ul className="space-y-2">
                  {teams.map((team) => (
                    <li key={team._id}>
                      <Link
                        href={`/org/teams/${team._id}`}
                        className="flex items-center justify-between rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-900 hover:bg-brown-100"
                      >
                        <span>{team.name}</span>
                        <span className="text-xs text-brown-600">
                          {team.memberCount} members
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
