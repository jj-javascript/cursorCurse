"use node";

import { ConvexError } from "convex/values";
import { action } from "./_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const apiAny = api as any;
const internalAny = internal as any;

type AiFeature = "style_transfer" | "color_scheme" | "visual_gen";

async function ensureAiAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ctx: any,
  feature: AiFeature,
  boardId?: Id<"boards">
) {
  const hasAccess = await ctx.runQuery(apiAny.subscriptions.hasAiAccessQuery, {
    feature,
    boardId,
  });
  if (!hasAccess) {
    throw new ConvexError({ code: "SUBSCRIPTION_REQUIRED", feature });
  }
}

async function trackUsage(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ctx: any,
  args: {
    userId: Id<"users">;
    feature: string;
    boardId?: Id<"boards">;
    organizationId?: Id<"organizations">;
  }
) {
  await ctx.runMutation(internalAny.aiUsage.track, args);
}

function parseBoardElements(elementsJson: string) {
  const parsed = JSON.parse(elementsJson);
  if (Array.isArray(parsed?.elements)) {
    return parsed.elements;
  }
  if (Array.isArray(parsed)) {
    return parsed;
  }
  return [];
}

export const generateVisual = action({
  args: {
    transcribedText: v.string(),
    boardId: v.optional(v.id("boards")),
  },
  returns: v.object({
    storageId: v.id("_storage"),
    url: v.string(),
  }),
  handler: async (ctx, args) => {
    await ensureAiAccess(ctx, "visual_gen", args.boardId);

    const user = await ctx.runQuery(apiAny.billing.getPersonalBillingContext);
    let organizationId: Id<"organizations"> | undefined;
    if (args.boardId) {
      const board = await ctx.runQuery(apiAny.boards.get, {
        boardId: args.boardId,
      });
      organizationId = board?.organizationId;
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content:
            "You are a creative assistant. Given a brainstormed idea, produce a short, vivid image description suitable for DALL-E 3. Output only the image description, no other text. Keep it under 400 characters.",
        },
        {
          role: "user",
          content: args.transcribedText,
        },
      ],
    });
    const description =
      completion.choices[0]?.message?.content?.trim() || args.transcribedText;

    const imageResponse = await openai.images.generate({
      model: "dall-e-3",
      prompt: description,
      n: 1,
      size: "1024x1024",
      response_format: "url",
    });
    const imageUrl = imageResponse.data?.[0]?.url;
    if (!imageUrl) {
      throw new Error("Failed to generate image");
    }

    const imageBlob = await fetch(imageUrl).then((r) => r.blob());
    const storageId = await ctx.storage.store(new Blob([imageBlob]));
    const url = await ctx.storage.getUrl(storageId);
    if (!url) {
      throw new Error("Failed to get storage URL");
    }

    await trackUsage(ctx, {
      userId: user.userId,
      feature: "visual_gen",
      boardId: args.boardId,
      organizationId,
    });

    return { storageId, url };
  },
});

export const styleTransfer = action({
  args: {
    boardId: v.id("boards"),
    style: v.string(),
    elementIds: v.optional(v.array(v.string())),
  },
  returns: v.object({
    elements: v.array(v.any()),
    palette: v.optional(v.array(v.string())),
  }),
  handler: async (ctx, args) => {
    await ensureAiAccess(ctx, "style_transfer", args.boardId);

    const user = await ctx.runQuery(apiAny.billing.getPersonalBillingContext);
    const board = await ctx.runQuery(apiAny.boards.get, { boardId: args.boardId });
    if (!board) {
      throw new ConvexError("Board not found");
    }

    const elements = parseBoardElements(board.elements);
    const targetElements = args.elementIds?.length
      ? elements.filter((el: { id: string }) => args.elementIds!.includes(el.id))
      : elements;

    if (targetElements.length === 0) {
      throw new ConvexError("No elements found to transform");
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a design system expert. Transform Excalidraw elements to match the "${args.style}" aesthetic.
Return JSON with this shape:
{
  "elements": [ { "id": "...", "strokeColor": "#...", "backgroundColor": "#...", "strokeWidth": number, "roughness": number, "fillStyle": "solid|hachure|cross-hatch", "opacity": number } ],
  "palette": ["#hex1", "#hex2", "#hex3"]
}
Only include properties that should change. Preserve element ids exactly.`,
        },
        {
          role: "user",
          content: JSON.stringify(targetElements),
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new ConvexError("Failed to generate style transfer");
    }

    const result = JSON.parse(content) as {
      elements: Array<Record<string, unknown>>;
      palette?: string[];
    };

    const updatesById = new Map(
      (result.elements ?? []).map((el) => [el.id as string, el])
    );

    const mergedElements = elements.map((el: Record<string, unknown>) => {
      const update = updatesById.get(el.id as string);
      return update ? { ...el, ...update } : el;
    });

    await trackUsage(ctx, {
      userId: user.userId,
      feature: "style_transfer",
      boardId: args.boardId,
      organizationId: board.organizationId,
    });

    return {
      elements: mergedElements,
      palette: result.palette,
    };
  },
});

export const transformColorScheme = action({
  args: {
    boardId: v.id("boards"),
    prompt: v.string(),
  },
  returns: v.object({
    elements: v.array(v.any()),
    palette: v.array(v.string()),
  }),
  handler: async (ctx, args) => {
    await ensureAiAccess(ctx, "color_scheme", args.boardId);

    const user = await ctx.runQuery(apiAny.billing.getPersonalBillingContext);
    const board = await ctx.runQuery(apiAny.boards.get, { boardId: args.boardId });
    if (!board) {
      throw new ConvexError("Board not found");
    }

    const elements = parseBoardElements(board.elements);
    if (elements.length === 0) {
      throw new ConvexError("Board has no elements to transform");
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a color theory expert. Given Excalidraw elements and a natural language color prompt, produce a cohesive palette and element color remapping.
Return JSON:
{
  "palette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "elements": [ { "id": "...", "strokeColor": "#...", "backgroundColor": "#..." } ]
}
Map existing colors to the new palette while preserving visual hierarchy. Only return elements whose colors change.`,
        },
        {
          role: "user",
          content: JSON.stringify({
            prompt: args.prompt,
            elements: elements.map((el: Record<string, unknown>) => ({
              id: el.id,
              type: el.type,
              strokeColor: el.strokeColor,
              backgroundColor: el.backgroundColor,
            })),
          }),
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new ConvexError("Failed to transform color scheme");
    }

    const result = JSON.parse(content) as {
      palette: string[];
      elements: Array<Record<string, unknown>>;
    };

    const updatesById = new Map(
      (result.elements ?? []).map((el) => [el.id as string, el])
    );

    const mergedElements = elements.map((el: Record<string, unknown>) => {
      const update = updatesById.get(el.id as string);
      return update ? { ...el, ...update } : el;
    });

    await trackUsage(ctx, {
      userId: user.userId,
      feature: "color_scheme",
      boardId: args.boardId,
      organizationId: board.organizationId,
    });

    return {
      elements: mergedElements,
      palette: result.palette ?? [],
    };
  },
});
