import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { clerkAppearance } from "../../../../components/org/clerkAppearance";

export default function PersonalSignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brown-50 px-6 py-10">
      <div className="mb-6 max-w-md text-center">
        <p className="text-sm font-medium uppercase tracking-wider text-brown-500">
          Personal account
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-brown-900">
          Sign up with your personal email
        </h1>
        <p className="mt-2 text-sm text-brown-600">
          Use an email like Gmail or iCloud for personal projects. This is
          separate from your work account.
        </p>
      </div>
      <SignUp
        appearance={clerkAppearance}
        path="/signup/personal"
        routing="path"
        forceRedirectUrl="/onboarding/personal"
        signInUrl="/login"
      />
      <p className="mt-6 text-sm text-brown-600">
        Need a work account instead?{" "}
        <Link href="/signup/professional" className="font-medium text-brown-800 underline">
          Sign up professionally
        </Link>
      </p>
    </div>
  );
}
