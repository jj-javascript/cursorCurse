"use client";

type Props = {
  onSelectIndividual: () => void;
  onSelectOrganization: () => void;
};

export function OnboardingChoice({ onSelectIndividual, onSelectOrganization }: Props) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <button
        type="button"
        onClick={onSelectIndividual}
        className="rounded-xl border border-brown-200 bg-brown-50 p-6 text-left shadow-sm transition hover:border-brown-400 hover:shadow-md"
      >
        <h3 className="text-lg font-semibold text-brown-900">Individual</h3>
        <p className="mt-2 text-sm text-brown-600">
          Work on personal projects. You can join an organization later via invite.
        </p>
      </button>
      <button
        type="button"
        onClick={onSelectOrganization}
        className="rounded-xl border border-brown-300 bg-brown-100/80 p-6 text-left shadow-sm transition hover:border-brown-500 hover:shadow-md"
      >
        <h3 className="text-lg font-semibold text-brown-900">Organization</h3>
        <p className="mt-2 text-sm text-brown-600">
          Create a workspace for your team, invite members, and organize projects by team.
        </p>
      </button>
    </div>
  );
}
