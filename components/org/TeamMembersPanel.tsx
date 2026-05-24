"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

type Props = {
  teamId: Id<"teams">;
};

export function TeamMembersPanel({ teamId }: Props) {
  const apiAny = api as any;
  const members = useQuery(apiAny.teamMembers.listByTeam, { teamId }) as
    | Array<{
        _id: Id<"teamMembers">;
        userName: string;
        userEmail: string;
      }>
    | undefined;
  const candidates = useQuery(apiAny.teamMembers.listOrgUsersNotOnTeam, { teamId }) as
    | Array<{
        userId: Id<"users">;
        name: string;
        email: string;
      }>
    | undefined;
  const addMember = useMutation(apiAny.teamMembers.add);
  const removeMember = useMutation(apiAny.teamMembers.remove);

  if (members === undefined || candidates === undefined) {
    return <p className="text-sm text-brown-600">Loading team members...</p>;
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-brown-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-brown-900">Team roster</h3>
        <ul className="mt-2 space-y-2">
          {members.map((member) => (
            <li
              key={member._id}
              className="flex items-center justify-between rounded-lg border border-brown-200 bg-brown-50 px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium text-brown-900">{member.userName}</p>
                <p className="text-xs text-brown-600">{member.userEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => removeMember({ teamId, memberId: member._id })}
                className="text-xs text-red-700 hover:text-red-800"
              >
                Remove
              </button>
            </li>
          ))}
          {members.length === 0 && (
            <li className="text-sm text-brown-600">No members yet.</li>
          )}
        </ul>
      </div>

      <div className="rounded-xl border border-brown-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-brown-900">Add organization members</h3>
        <ul className="mt-2 space-y-2">
          {candidates.map((candidate) => (
            <li
              key={candidate.userId}
              className="flex items-center justify-between rounded-lg border border-brown-200 bg-brown-50 px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium text-brown-900">{candidate.name}</p>
                <p className="text-xs text-brown-600">{candidate.email}</p>
              </div>
              <button
                type="button"
                onClick={() => addMember({ teamId, userId: candidate.userId })}
                className="text-xs text-brown-700 hover:text-brown-900"
              >
                Add
              </button>
            </li>
          ))}
          {candidates.length === 0 && (
            <li className="text-sm text-brown-600">All org members are already on this team.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
