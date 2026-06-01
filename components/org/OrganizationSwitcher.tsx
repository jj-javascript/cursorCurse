"use client";

import { useMemo } from "react";
import {
  OrganizationSwitcher as ClerkOrganizationSwitcher,
  useOrganization,
  useOrganizationList,
} from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function OrganizationSwitcher() {
  const { organization } = useOrganization();
  const { setActive } = useOrganizationList();
  const setActiveOrg = useMutation(api.users.setActiveOrg);
  const currentUser = useQuery(api.users.getCurrent, {});

  const activeLabel = useMemo(() => {
    if (!organization) {
      return "Personal";
    }
    return organization.name;
  }, [organization]);

  const isProfessional = currentUser?.accountType === "professional";

  const switchToPersonal = async () => {
    await setActive?.({ organization: null });
    await setActiveOrg({ clerkOrgId: undefined });
  };

  if (isProfessional) {
    return (
      <span className="hidden text-xs text-brown-500 md:inline">
        {organization?.name ?? "Organization"}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden text-xs text-brown-500 md:inline">{activeLabel}</span>
      <button
        type="button"
        onClick={switchToPersonal}
        className="rounded-md border border-brown-300 bg-brown-50 px-2.5 py-1.5 text-xs text-brown-700 hover:bg-brown-100"
      >
        Personal
      </button>
      <ClerkOrganizationSwitcher
        hidePersonal
        afterCreateOrganizationUrl="/onboarding/professional"
        afterSelectOrganizationUrl="/org"
        afterLeaveOrganizationUrl="/dashboard"
      />
    </div>
  );
}
