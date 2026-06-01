import Link from "next/link";
import { UserProfile } from "@clerk/nextjs";
import { Navbar } from "../../../components/Navbar";

export default function ProfilePage() {
  return (
    <div className="min-h-screen bg-brown-50">
      <Navbar />
      <div className="mx-auto max-w-6xl px-6 py-8">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-brown-600 transition-colors hover:text-brown-900"
        >
          ← Back to Dashboard
        </Link>
        <div className="flex justify-center py-4">
          <UserProfile
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "shadow-lg border border-brown-200",
              },
              variables: {
                colorPrimary: "#2C1810",
                colorBackground: "#F7F3ED",
                colorInputBackground: "#EDE6DC",
                colorInputText: "#2C1810",
                borderRadius: "0.5rem",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}
