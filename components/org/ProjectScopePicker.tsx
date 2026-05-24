"use client";

import type { Id } from "../../convex/_generated/dataModel";

export type ProjectScope = "personal" | "organization" | "team";

type TeamOption = {
  _id: Id<"teams">;
  name: string;
};

type Props = {
  allowOrganization: boolean;
  teams: TeamOption[];
  scope: ProjectScope;
  teamId?: Id<"teams">;
  onScopeChange: (scope: ProjectScope) => void;
  onTeamChange: (teamId?: Id<"teams">) => void;
};

export function ProjectScopePicker({
  allowOrganization,
  teams,
  scope,
  teamId,
  onScopeChange,
  onTeamChange,
}: Props) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-brown-800">Project scope</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onScopeChange("personal")}
          className={`rounded-lg border px-3 py-1.5 text-xs ${
            scope === "personal"
              ? "border-brown-700 bg-brown-800 text-brown-50"
              : "border-brown-300 bg-brown-50 text-brown-700"
          }`}
        >
          Personal
        </button>
        <button
          type="button"
          disabled={!allowOrganization}
          onClick={() => onScopeChange("organization")}
          className={`rounded-lg border px-3 py-1.5 text-xs ${
            scope === "organization"
              ? "border-brown-700 bg-brown-800 text-brown-50"
              : "border-brown-300 bg-brown-50 text-brown-700"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Org-wide
        </button>
        <button
          type="button"
          disabled={!allowOrganization || teams.length === 0}
          onClick={() => onScopeChange("team")}
          className={`rounded-lg border px-3 py-1.5 text-xs ${
            scope === "team"
              ? "border-brown-700 bg-brown-800 text-brown-50"
              : "border-brown-300 bg-brown-50 text-brown-700"
          } disabled:cursor-not-allowed disabled:opacity-50`}
        >
          Team
        </button>
      </div>
      {scope === "team" && (
        <select
          value={teamId ?? ""}
          onChange={(event) =>
            onTeamChange((event.target.value || undefined) as Id<"teams"> | undefined)
          }
          className="w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900"
        >
          <option value="">Select team</option>
          {teams.map((team) => (
            <option key={team._id} value={team._id}>
              {team.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
