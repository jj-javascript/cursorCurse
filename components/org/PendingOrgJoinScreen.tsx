"use client";

type Props = {
  companyName: string;
  onStartOver: () => void;
  loading?: boolean;
};

export function PendingOrgJoinScreen({
  companyName,
  onStartOver,
  loading,
}: Props) {
  return (
    <div className="rounded-xl border border-brown-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-brown-900">
        Waiting for an invite
      </h2>
      <p className="mt-2 text-sm text-brown-600">
        Your professional account is ready. Ask your organization&apos;s admin to
        send you an invite to{" "}
        <span className="font-medium text-brown-900">{companyName}</span>.
      </p>
      <p className="mt-3 text-sm text-brown-600">
        Once you accept the invite, you&apos;ll be taken straight to your
        organization workspace.
      </p>
      <button
        type="button"
        onClick={onStartOver}
        disabled={loading}
        className="mt-6 text-sm font-medium text-brown-700 underline hover:text-brown-900 disabled:opacity-60"
      >
        I made a mistake — start over
      </button>
    </div>
  );
}
