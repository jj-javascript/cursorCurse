import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/pricing",
  "/pricing(.*)",
  "/login",
  "/login(.*)",
  "/signup",
  "/signup(.*)",
  "/privacy",
  "/terms",
  "/sign-in",
  "/sign-in(.*)",
  "/sign-up",
  "/sign-up(.*)",
  "/invite/accept",
  "/invite/accept(.*)",
]);

const isOrgRoute = createRouteMatcher(["/org", "/org/(.*)"]);
const isPersonalDashboardRoute = createRouteMatcher(["/dashboard", "/dashboard/(.*)"]);

function getAccountType(sessionClaims: Record<string, unknown> | null | undefined) {
  const metadata = sessionClaims?.metadata as
    | { accountType?: "personal" | "professional" }
    | undefined;
  const publicMetadata = sessionClaims?.publicMetadata as
    | { accountType?: "personal" | "professional" }
    | undefined;
  return metadata?.accountType ?? publicMetadata?.accountType;
}

export default clerkMiddleware(async (auth, req) => {
  const isPublic = isPublicRoute(req);

  if (!isPublic) {
    await auth.protect();
  }

  const { sessionClaims } = await auth();
  const accountType = getAccountType(
    sessionClaims as Record<string, unknown> | null | undefined
  );
  const pathname = req.nextUrl.pathname;

  if (accountType === "personal" && isOrgRoute(req)) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (accountType === "professional" && isPersonalDashboardRoute(req)) {
    return NextResponse.redirect(new URL("/org", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
