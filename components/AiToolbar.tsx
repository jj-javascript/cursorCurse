"use client";

import { useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { UpgradeModal } from "./UpgradeModal";

const STYLE_PRESETS = [
  { id: "midcentury_modern", label: "Midcentury Modern" },
  { id: "minimalist", label: "Minimalist" },
  { id: "brutalist", label: "Brutalist" },
  { id: "art_deco", label: "Art Deco" },
];

function isSubscriptionError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("SUBSCRIPTION_REQUIRED") ||
    error.message.includes("subscription")
  );
}

type AiToolbarProps = {
  boardId: Id<"boards">;
  organizationId?: Id<"organizations">;
  onApplyElements: (elements: unknown[]) => void;
};

export function AiToolbar({
  boardId,
  organizationId,
  onApplyElements,
}: AiToolbarProps) {
  const accessStatus = useQuery(api.subscriptions.getAiAccessStatus, { boardId });
  const styleTransfer = useAction(api.ai.styleTransfer);
  const transformColorScheme = useAction(api.ai.transformColorScheme);

  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<string | undefined>();
  const [colorPrompt, setColorPrompt] = useState("");
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0].id);
  const [loading, setLoading] = useState<"style" | "color" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  function openUpgrade(feature: string) {
    setUpgradeFeature(feature);
    setShowUpgrade(true);
  }

  async function handleStyleTransfer() {
    if (!accessStatus?.hasAccess) {
      openUpgrade("Style transfer");
      return;
    }

    setLoading("style");
    setError(null);
    try {
      const result = await styleTransfer({
        boardId,
        style: selectedStyle,
      });
      onApplyElements(result.elements);
    } catch (err) {
      if (isSubscriptionError(err)) {
        openUpgrade("Style transfer");
      } else {
        setError(err instanceof Error ? err.message : "Style transfer failed");
      }
    } finally {
      setLoading(null);
    }
  }

  async function handleColorTransform() {
    if (!accessStatus?.hasAccess) {
      openUpgrade("Color scheme transformation");
      return;
    }

    const prompt = colorPrompt.trim();
    if (!prompt) {
      setError("Enter a color scheme prompt");
      return;
    }

    setLoading("color");
    setError(null);
    try {
      const result = await transformColorScheme({
        boardId,
        prompt,
      });
      onApplyElements(result.elements);
      setColorPrompt("");
    } catch (err) {
      if (isSubscriptionError(err)) {
        openUpgrade("Color scheme transformation");
      } else {
        setError(
          err instanceof Error ? err.message : "Color transformation failed"
        );
      }
    } finally {
      setLoading(null);
    }
  }

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="flex items-center gap-2 rounded-lg border border-brown-300 bg-white px-3 py-2 text-sm font-medium text-brown-800 hover:bg-brown-50"
        >
          <span>✨ AI Design</span>
          {accessStatus?.hasAccess ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800">
              {accessStatus.planName ?? "Pro"}
            </span>
          ) : (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
              Upgrade
            </span>
          )}
        </button>

        {expanded && (
          <div className="absolute right-0 top-full z-20 mt-2 w-80 rounded-xl border border-brown-200 bg-white p-4 shadow-lg">
            <h3 className="text-sm font-semibold text-brown-900">AI transforms</h3>
            <p className="mt-1 text-xs text-brown-600">
              Restyle your board or apply a new color palette with AI.
            </p>

            <label className="mt-4 block text-xs font-medium text-brown-700">
              Style transfer
              <select
                value={selectedStyle}
                onChange={(event) => setSelectedStyle(event.target.value)}
                className="mt-1 w-full rounded-lg border border-brown-300 px-3 py-2 text-sm"
              >
                {STYLE_PRESETS.map((style) => (
                  <option key={style.id} value={style.id}>
                    {style.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleStyleTransfer}
              disabled={loading === "style"}
              className="mt-2 w-full rounded-lg bg-brown-800 px-3 py-2 text-sm font-medium text-brown-50 hover:bg-brown-900 disabled:opacity-60"
            >
              {loading === "style" ? "Applying style..." : "Apply style"}
            </button>

            <label className="mt-4 block text-xs font-medium text-brown-700">
              Color scheme
              <input
                type="text"
                value={colorPrompt}
                onChange={(event) => setColorPrompt(event.target.value)}
                placeholder='e.g. "ocean blues and sandy neutrals"'
                className="mt-1 w-full rounded-lg border border-brown-300 px-3 py-2 text-sm"
              />
            </label>
            <button
              type="button"
              onClick={handleColorTransform}
              disabled={loading === "color"}
              className="mt-2 w-full rounded-lg border border-brown-300 bg-brown-50 px-3 py-2 text-sm font-medium text-brown-800 hover:bg-brown-100 disabled:opacity-60"
            >
              {loading === "color" ? "Transforming..." : "Transform colors"}
            </button>

            {!accessStatus?.hasAccess && (
              <button
                type="button"
                onClick={() => openUpgrade("AI design features")}
                className="mt-3 w-full text-sm font-medium text-brown-700 underline"
              >
                View upgrade options
              </button>
            )}

            {error && (
              <p className="mt-3 text-xs text-red-700">{error}</p>
            )}
          </div>
        )}
      </div>

      <UpgradeModal
        open={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        feature={upgradeFeature}
        organizationId={organizationId}
        defaultType={organizationId ? "org" : "personal"}
      />
    </>
  );
}
