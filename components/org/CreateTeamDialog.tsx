"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

type Props = {
  organizationId: Id<"organizations">;
};

export function CreateTeamDialog({ organizationId }: Props) {
  const apiAny = api as any;
  const createTeam = useMutation(apiAny.teams.create);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const onCreate = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) return;
    setLoading(true);
    setMessage(null);
    try {
      await createTeam({
        organizationId,
        name: trimmedName,
        description: description.trim() || undefined,
      });
      setName("");
      setDescription("");
      setMessage("Team created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create team");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-brown-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-brown-900">Create team</h3>
      <div className="mt-3 grid gap-2">
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Design"
          className="rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900"
        />
        <input
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Optional description"
          className="rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900"
        />
        <button
          type="button"
          onClick={onCreate}
          disabled={loading || !name.trim()}
          className="w-fit rounded-lg bg-brown-800 px-4 py-2 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating..." : "Create team"}
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-brown-600">{message}</p>}
    </div>
  );
}
