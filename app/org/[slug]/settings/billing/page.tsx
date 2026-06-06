"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function OrgSlugBillingRedirectPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  useEffect(() => {
    router.replace(`/org/settings/billing?org=${slug}`);
  }, [router, slug]);

  return (
    <div className="flex min-h-screen items-center justify-center text-brown-600">
      Redirecting to billing...
    </div>
  );
}
