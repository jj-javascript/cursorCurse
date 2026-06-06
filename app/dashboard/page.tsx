"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOrganization } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { Navbar } from "../../components/Navbar";
import { MeetingScheduler } from "../../components/MeetingScheduler";
import { ProjectScopePicker, type ProjectScope } from "../../components/org/ProjectScopePicker";
import { useConvexUserBootstrap } from "../../hooks/useConvexUserBootstrap";

export default function DashboardPage() {
  const apiAny = api as any;
  const router = useRouter();
  const { organization } = useOrganization();
  const {
    currentUser,
    convexUserId,
    userReady,
    isBootstrapping,
    isConvexAuthLoading,
    isAuthenticated,
    isLoaded,
    clerkUser: user,
    syncError,
    retry,
  } = useConvexUserBootstrap();
  const [selectedTeamId, setSelectedTeamId] = useState<Id<"teams"> | undefined>(undefined);
  const [newBoardScope, setNewBoardScope] = useState<ProjectScope>("personal");
  const [showScheduler, setShowScheduler] = useState(false);
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const newBoardInputRef = useRef<HTMLInputElement>(null);
  const createBoard = useMutation(api.boards.create);
  const removeBoard = useMutation(api.boards.remove);
  const convexOrg = useQuery(
    apiAny.organizations.getByClerkOrgId,
    userReady && organization?.id ? { clerkOrgId: organization.id } : "skip"
  );
  const teams = useQuery(
    apiAny.teamMembers.listTeamsForCurrentUser,
    convexOrg?._id ? { organizationId: convexOrg._id } : "skip"
  ) as
    | Array<{
        _id: Id<"teams">;
        name: string;
        description?: string;
        role: "lead" | "member";
      }>
    | undefined;
  const personalBoards = useQuery(api.boards.listPersonal, userReady ? {} : "skip");
  const orgBoards = useQuery(
    api.boards.listByOrg,
    convexOrg?._id ? { organizationId: convexOrg._id } : "skip"
  );
  const teamBoards = useQuery(
    api.boards.listByTeam,
    selectedTeamId ? { teamId: selectedTeamId } : "skip"
  );
  const sharedBoards = useQuery(api.boards.listSharedWithMe, userReady ? {} : "skip");
  const meetings = useQuery(api.meetings.list, userReady ? {} : "skip");
  const accessStatus = useQuery(
    api.subscriptions.getAiAccessStatus,
    userReady ? {} : "skip"
  );

  useEffect(() => {
    if (!teams || teams.length === 0) {
      setSelectedTeamId(undefined);
      return;
    }
    setSelectedTeamId((current) => {
      if (current && teams.some((team) => team._id === current)) {
        return current;
      }
      return teams[0]._id;
    });
  }, [teams]);

  useEffect(() => {
    if (!currentUser) return;

    if (currentUser.pendingOrgJoin) {
      router.push("/onboarding/pending");
      return;
    }

    if (currentUser.onboardingCompleted === false) {
      if (currentUser.accountType === "professional") {
        router.push("/onboarding/professional");
      } else {
        router.push("/onboarding/personal");
      }
    }
  }, [currentUser, router]);

  const availableTeams = useMemo(
    () =>
      (teams ?? []).map((team) => ({
        _id: team._id,
        name: team.name,
      })),
    [teams]
  );

  const openNewBoardDialog = useCallback(() => {
    setNewBoardTitle("");
    setNewBoardScope(convexOrg ? "organization" : "personal");
    setShowNewBoard(true);
    setTimeout(() => newBoardInputRef.current?.focus(), 0);
  }, [convexOrg]);

  const handleCreateBoard = useCallback(async () => {
    const title = newBoardTitle.trim() || "Untitled board";
    setShowNewBoard(false);
    const payload: {
      title: string;
      scope: ProjectScope;
      organizationId?: Id<"organizations">;
      teamId?: Id<"teams">;
    } = {
      title,
      scope: newBoardScope,
    };
    if (newBoardScope === "organization" && convexOrg?._id) {
      payload.organizationId = convexOrg._id;
    }
    if (newBoardScope === "team" && selectedTeamId) {
      payload.teamId = selectedTeamId;
      if (convexOrg?._id) {
        payload.organizationId = convexOrg._id;
      }
    }
    const boardId = await createBoard(payload);
    window.location.href = `/board/${boardId}`;
  }, [createBoard, newBoardTitle, newBoardScope, convexOrg?._id, selectedTeamId]);

  const handleScheduled = useCallback((meetingId: Id<"meetings">) => {
    setShowScheduler(false);
    window.location.href = `/meeting/${meetingId}`;
  }, []);

  const handleDeleteBoard = useCallback(
    async (boardId: Id<"boards">) => {
      await removeBoard({ boardId });
    },
    [removeBoard]
  );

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
        <p className="text-brown-600">Please sign in to access the dashboard.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Connecting your account…</p>
      </div>
    );
  }

  if (currentUser === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Loading…</p>
      </div>
    );
  }

  if (currentUser === null && isBootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Setting up your profile…</p>
      </div>
    );
  }

  if (syncError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
        <p className="text-center text-brown-600">{syncError}</p>
        <button
          type="button"
          onClick={retry}
          className="rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!userReady) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-brown-600">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-semibold text-brown-900">
            Dashboard
          </h1>
          <div className="flex gap-3">
            <button
              onClick={openNewBoardDialog}
              disabled={!convexUserId}
              className="rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 transition-colors duration-150 hover:bg-brown-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              New board
            </button>
            <button
              onClick={() => setShowScheduler(!showScheduler)}
              disabled={!convexUserId}
              className="rounded-lg border border-brown-300 bg-brown-50 px-4 py-2.5 text-sm font-medium text-brown-800 transition-colors duration-150 hover:bg-brown-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Schedule meeting
            </button>
          </div>
        </div>

        {accessStatus && !accessStatus.hasAccess && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
            <div>
              <p className="text-sm font-medium text-amber-900">
                Unlock AI design features
              </p>
              <p className="mt-0.5 text-xs text-amber-700">
                Style transfer, color transformation, and speech-to-visual — start
                a 14-day free trial.
              </p>
            </div>
            <Link
              href="/settings/billing"
              className="ml-6 shrink-0 rounded-lg bg-brown-800 px-4 py-2 text-sm font-medium text-brown-50 hover:bg-brown-900"
            >
              Upgrade to Pro
            </Link>
          </div>
        )}

        {showScheduler && convexUserId && (
          <div className="mb-10 max-w-md">
            <MeetingScheduler
              boardId={personalBoards?.[0]?._id}
              onScheduled={handleScheduled}
            />
          </div>
        )}

        <div className="grid gap-8 md:grid-cols-2">
          <section>
            <h2 className="mb-4 text-lg font-semibold text-brown-900">My projects</h2>
            {!userReady ? (
              <p className="text-brown-600">Setting up your account…</p>
            ) : personalBoards === undefined ? (
              <p className="text-brown-600">Loading...</p>
            ) : personalBoards.length === 0 ? (
              <p className="text-brown-600">No personal boards yet.</p>
            ) : (
              <ul className="space-y-2">
                {personalBoards.map((board) => (
                  <li
                    key={board._id}
                    className="flex items-center justify-between rounded-lg border border-brown-200 bg-brown-50 px-3 py-2"
                  >
                    <Link href={`/board/${board._id}`} className="text-sm text-brown-900">
                      {board.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteBoard(board._id)}
                      className="text-xs text-red-700 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold text-brown-900">Org projects</h2>
            {!convexOrg ? (
              <p className="text-brown-600">Select an organization to view org projects.</p>
            ) : orgBoards === undefined ? (
              <p className="text-brown-600">Loading...</p>
            ) : orgBoards.length === 0 ? (
              <p className="text-brown-600">No org projects yet.</p>
            ) : (
              <ul className="space-y-2">
                {orgBoards.map((board) => (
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

          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-brown-900">Team projects</h2>
              {teams && teams.length > 0 && (
                <select
                  value={selectedTeamId ?? ""}
                  onChange={(event) =>
                    setSelectedTeamId((event.target.value || undefined) as Id<"teams"> | undefined)
                  }
                  className="rounded-lg border border-brown-300 bg-brown-50 px-2 py-1 text-xs text-brown-900"
                >
                  {teams.map((team) => (
                    <option key={team._id} value={team._id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {!selectedTeamId ? (
              <p className="text-brown-600">No team selected.</p>
            ) : teamBoards === undefined ? (
              <p className="text-brown-600">Loading...</p>
            ) : teamBoards.length === 0 ? (
              <p className="text-brown-600">No team projects yet.</p>
            ) : (
              <ul className="space-y-2">
                {teamBoards.map((board) => (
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

          {sharedBoards && sharedBoards.length > 0 && (
            <section>
              <h2 className="mb-4 text-lg font-semibold text-brown-900">Shared with me</h2>
              <ul className="space-y-2">
                {sharedBoards.map((board) => (
                  <li key={board._id}>
                    <Link
                      href={`/board/${board._id}`}
                      className="block rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-900 hover:bg-brown-100"
                    >
                      {board.title} ({board.role})
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-4 text-lg font-semibold text-brown-900">Upcoming meetings</h2>
            {!userReady ? (
              <p className="text-brown-600">Setting up your account…</p>
            ) : meetings === undefined ? (
              <p className="text-brown-600">Loading...</p>
            ) : meetings.length === 0 ? (
              <p className="text-brown-600">No meetings scheduled.</p>
            ) : (
              <ul className="space-y-2">
                {meetings
                  .filter((meeting) => meeting.status !== "ended")
                  .map((meeting) => (
                    <li key={meeting._id}>
                      <Link
                        href={`/meeting/${meeting._id}`}
                        className="block rounded-lg border border-brown-200 bg-brown-50 px-3 py-2 text-sm text-brown-900 hover:bg-brown-100"
                      >
                        {meeting.title} - {new Date(meeting.scheduledAt).toLocaleString()}
                      </Link>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {showNewBoard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-xl border border-brown-200 bg-white p-6 shadow-lg">
            <h2 className="mb-4 text-lg font-semibold text-brown-900">
              Name your board
            </h2>
            <input
              ref={newBoardInputRef}
              type="text"
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateBoard();
              }}
              placeholder="e.g. Sprint Planning Ideas"
              className="mb-4 w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm text-brown-900 placeholder:text-brown-400 outline-none focus:border-brown-500"
            />
            <ProjectScopePicker
              allowOrganization={Boolean(convexOrg)}
              teams={availableTeams}
              scope={newBoardScope}
              teamId={selectedTeamId}
              onScopeChange={setNewBoardScope}
              onTeamChange={setSelectedTeamId}
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowNewBoard(false)}
                className="rounded-lg border border-brown-300 bg-brown-50 px-4 py-2 text-sm font-medium text-brown-800 hover:bg-brown-100"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateBoard}
                disabled={newBoardScope === "team" && !selectedTeamId}
                className="rounded-lg bg-brown-800 px-4 py-2 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
