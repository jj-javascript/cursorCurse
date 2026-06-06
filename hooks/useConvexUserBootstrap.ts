"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Doc } from "../convex/_generated/dataModel";

type ConvexUser = Doc<"users">;

export function useConvexUserBootstrap() {
  const { user, isLoaded } = useUser();
  const { isAuthenticated, isLoading: isConvexAuthLoading } = useConvexAuth();
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(false);
  const bootstrapStartedRef = useRef(false);

  const canRunAuthedQueries = isAuthenticated;
  const currentUser = useQuery(
    api.users.getCurrent,
    canRunAuthedQueries ? {} : "skip"
  ) as ConvexUser | null | undefined;

  const getOrCreateByClerkId = useMutation(api.users.getOrCreateByClerkId);

  const bootstrap = useCallback(async () => {
    if (!user) return;
    setSyncError(null);
    setIsBootstrapping(true);
    try {
      await getOrCreateByClerkId({
        clerkId: user.id,
        name: user.fullName ?? user.firstName ?? "User",
        email: user.primaryEmailAddress?.emailAddress ?? "",
        avatarUrl: user.imageUrl,
      });
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : "Could not set up your account"
      );
      bootstrapStartedRef.current = false;
    } finally {
      setIsBootstrapping(false);
    }
  }, [user, getOrCreateByClerkId]);

  const retry = useCallback(() => {
    bootstrapStartedRef.current = false;
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!isLoaded || !user || !isAuthenticated) return;
    if (currentUser === undefined) return;
    if (currentUser !== null) return;
    if (syncError || bootstrapStartedRef.current) return;

    bootstrapStartedRef.current = true;
    void bootstrap();
  }, [isLoaded, user, isAuthenticated, currentUser, syncError, bootstrap]);

  useEffect(() => {
    if (currentUser !== null) {
      bootstrapStartedRef.current = false;
    }
  }, [currentUser]);

  const userReady = currentUser !== undefined && currentUser !== null;
  const isSettingUp =
    isBootstrapping ||
    (isAuthenticated && currentUser === null && !syncError);

  return {
    currentUser,
    convexUserId: currentUser?._id ?? null,
    userReady,
    isReady: userReady,
    isBootstrapping: isSettingUp,
    isConvexAuthLoading,
    isAuthenticated,
    isLoaded,
    clerkUser: user,
    syncError,
    retry,
  };
}
