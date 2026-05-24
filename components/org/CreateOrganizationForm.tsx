"use client";

import { useState } from "react";

type Props = {
  onSubmit: (params: { name: string; slug: string }) => void;
  loading?: boolean;
  error?: string | null;
};

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function CreateOrganizationForm({ onSubmit, loading, error }: Props) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <form
      className="rounded-xl border border-brown-200 bg-brown-50 p-6 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        onSubmit({ name: trimmed, slug: slug.trim() || slugify(trimmed) });
      }}
    >
      <h2 className="text-lg font-semibold text-brown-900">Create your organization</h2>
      <p className="mt-1 text-sm text-brown-600">
        You will be the owner and can invite teammates after setup.
      </p>
      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <label className="mt-4 block text-sm font-medium text-brown-800">
        Organization name
        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slug || slug === slugify(name)) setSlug(slugify(e.target.value));
          }}
          className="mt-1 w-full rounded-lg border border-brown-300 bg-white px-3 py-2 text-brown-900"
          placeholder="Acme Inc."
          required
        />
      </label>
      <label className="mt-4 block text-sm font-medium text-brown-800">
        URL slug
        <input
          type="text"
          value={slug}
          onChange={(e) => setSlug(slugify(e.target.value))}
          className="mt-1 w-full rounded-lg border border-brown-300 bg-white px-3 py-2 text-brown-900"
          placeholder="acme-inc"
          required
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-brown-800 px-4 py-2.5 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
      >
        {loading ? "Creating…" : "Create organization"}
      </button>
    </form>
  );
}
