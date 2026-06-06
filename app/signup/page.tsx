import Link from "next/link";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brown-50 px-6 py-10">
      <div className="w-full max-w-2xl">
        <div className="text-center">
          <h1 className="text-3xl font-semibold text-brown-900">Create your account</h1>
          <p className="mt-3 text-brown-600">
            Choose the account type that matches how you&apos;ll use Ideata.
          </p>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          <Link
            href="/signup/personal"
            className="rounded-xl border border-brown-200 bg-brown-50 p-6 text-left shadow-sm transition hover:border-brown-400 hover:shadow-md"
          >
            <h2 className="text-lg font-semibold text-brown-900">Personal</h2>
            <p className="mt-2 text-sm text-brown-600">
              Sign up with your personal email for individual projects.
            </p>
          </Link>
          <Link
            href="/signup/professional"
            className="rounded-xl border border-brown-300 bg-brown-100/80 p-6 text-left shadow-sm transition hover:border-brown-500 hover:shadow-md"
          >
            <h2 className="text-lg font-semibold text-brown-900">Professional</h2>
            <p className="mt-2 text-sm text-brown-600">
              Sign up with your work email to join or create your organization.
            </p>
          </Link>
        </div>
        <p className="mt-8 text-center text-sm text-brown-600">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-brown-800 underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
