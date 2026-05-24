"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

type Props = {
  organizationId: Id<"organizations">;
};

export function OrgMembersPanel({ organizationId }: Props) {
  const apiAny = api as any;
  const members = useQuery(apiAny.orgMembers.listByOrg, { organizationId }) as
    | Array<{
        _id: Id<"orgMembers">;
        userName: string;
        userEmail: string;
        role: "owner" | "admin" | "member";
      }>
    | undefined;

  if (members === undefined) {
    return <p className="text-sm text-brown-600">Loading members...</p>;
  }

  if (members.length === 0) {
    return <p className="text-sm text-brown-600">No members yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {members.map((member) => (
        <li
          key={member._id}
          className="flex items-center justify-between rounded-lg border border-brown-200 bg-brown-50 px-3 py-2"
        >
          <div>
            <p className="text-sm font-medium text-brown-900">{member.userName}</p>
            <p className="text-xs text-brown-600">{member.userEmail}</p>
          </div>
          <span className="rounded bg-brown-200 px-2 py-0.5 text-xs font-medium capitalize text-brown-700">
            {member.role}
          </span>
        </li>
      ))}
    </ul>
  );
}
