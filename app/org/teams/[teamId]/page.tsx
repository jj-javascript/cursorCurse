"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Navbar } from "../../../../components/Navbar";
import { TeamMembersPanel } from "../../../../components/org/TeamMembersPanel";

export default function TeamPage() {
  const apiAny = api as any;
  const params = useParams();
  const teamId = params.teamId as Id<"teams">;
  const team = useQuery(apiAny.teams.get, { teamId }) as
    | { name: string; description?: string }
    | null
    | undefined;
  const boards = useQuery(api.boards.listByTeam, { teamId });

  return (
    <div className="min-h-screen bg-brown-100/40">
      <Navbar />
      <main className="mx-auto max-w-5xl px-6 py-8">
        <Link href="/org" className="text-sm text-brown-600 hover:text-brown-900">
          ← Back to organization
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-brown-900">
          {team?.name ?? "Team"}
        </h1>
        {team?.description && (
          <p className="mt-1 text-sm text-brown-600">{team.description}</p>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-brown-200 bg-white p-5">
            <h2 className="mb-3 text-lg font-semibold text-brown-900">Team boards</h2>
            {boards === undefined ? (
              <p className="text-sm text-brown-600">Loading boards...</p>
            ) : boards.length === 0 ? (
              <p className="text-sm text-brown-600">No team boards yet.</p>
            ) : (
              <ul className="space-y-2">
                {boards.map((board) => (
                  <li key={board._id}>
                    <Link
                      href={`/board/${board._id}`}
                      className="block rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-900 hover:bg-brown-100"
                    >
                      {board.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="rounded-xl border border-brown-200 bg-white p-5">
            <TeamMembersPanel teamId={teamId} />
          </section>
        </div>
      </main>
    </div>
  );
}
