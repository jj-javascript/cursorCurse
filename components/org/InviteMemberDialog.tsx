"use client";

import { useState } from "react";
import { useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

type Props = {
  organizationId: Id<"organizations">;
};

export function InviteMemberDialog({ organizationId }: Props) {
  const apiAny = api as any;
  const createInvite = useAction(apiAny.clerkActions.createOrganizationInvite);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const onInvite = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) return;
    setLoading(true);
    setMessage(null);
    try {
      await createInvite({
        organizationId,
        email: normalizedEmail,
        role,
        redirectUrl:
          typeof window !== "undefined"
            ? `${window.location.origin}/invite/accept`
            : undefined,
      });
      setEmail("");
      setMessage("Invite sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to invite member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-brown-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-brown-900">Invite member</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="teammate@company.com"
          className="min-w-[220px] flex-1 rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900"
        />
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as "admin" | "member")}
          className="rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900"
        >
          <option value="member">Member</option>
          <option value="admin">Admin</option>
        </select>
        <button
          type="button"
          onClick={onInvite}
          disabled={loading || !email.trim()}
          className="rounded-lg bg-brown-800 px-4 py-2 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send invite"}
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-brown-600">{message}</p>}
    </div>
  );
}
