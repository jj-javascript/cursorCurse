import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { clerkAppearance } from "../../../../components/org/clerkAppearance";

export default function ProfessionalSignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brown-50 px-6 py-10">
      <div className="mb-6 max-w-md text-center">
        <p className="text-sm font-medium uppercase tracking-wider text-brown-500">
          Professional account
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-brown-900">
          Sign up with your work email
        </h1>
        <p className="mt-2 text-sm text-brown-600">
          Use your company email address. You&apos;ll join your organization or
          create one if you&apos;re the head.
        </p>
      </div>
      <SignUp
        appearance={clerkAppearance}
        path="/signup/professional"
        routing="path"
        forceRedirectUrl="/onboarding/professional"
        signInUrl="/login"
      />
      <p className="mt-6 text-sm text-brown-600">
        Looking for a personal account?{" "}
        <Link href="/signup/personal" className="font-medium text-brown-800 underline">
          Sign up personally
        </Link>
      </p>
    </div>
  );
}
