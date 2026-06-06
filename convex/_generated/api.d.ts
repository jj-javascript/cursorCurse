/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as aiUsage from "../aiUsage.js";
import type * as billing from "../billing.js";
import type * as boards from "../boards.js";
import type * as clerkActions from "../clerkActions.js";
import type * as clerkWebhooks from "../clerkWebhooks.js";
import type * as email from "../email.js";
import type * as http from "../http.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_orgFields from "../lib/orgFields.js";
import type * as lib_userFields from "../lib/userFields.js";
import type * as livekit from "../livekit.js";
import type * as meetingInvites from "../meetingInvites.js";
import type * as meetings from "../meetings.js";
import type * as orgInvites from "../orgInvites.js";
import type * as orgMembers from "../orgMembers.js";
import type * as organizations from "../organizations.js";
import type * as plans from "../plans.js";
import type * as seedPlans from "../seedPlans.js";
import type * as stripeActions from "../stripeActions.js";
import type * as stripeWebhooks from "../stripeWebhooks.js";
import type * as subscriptions from "../subscriptions.js";
import type * as teamMembers from "../teamMembers.js";
import type * as teams from "../teams.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  aiUsage: typeof aiUsage;
  billing: typeof billing;
  boards: typeof boards;
  clerkActions: typeof clerkActions;
  clerkWebhooks: typeof clerkWebhooks;
  email: typeof email;
  http: typeof http;
  "lib/auth": typeof lib_auth;
  "lib/orgFields": typeof lib_orgFields;
  "lib/userFields": typeof lib_userFields;
  livekit: typeof livekit;
  meetingInvites: typeof meetingInvites;
  meetings: typeof meetings;
  orgInvites: typeof orgInvites;
  orgMembers: typeof orgMembers;
  organizations: typeof organizations;
  plans: typeof plans;
  seedPlans: typeof seedPlans;
  stripeActions: typeof stripeActions;
  stripeWebhooks: typeof stripeWebhooks;
  subscriptions: typeof subscriptions;
  teamMembers: typeof teamMembers;
  teams: typeof teams;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
