import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Generate an upload URL for the client to upload a file directly
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

// Store file metadata after upload
export const saveFile = mutation({
  args: {
    storageId: v.id("_storage"),
    path: v.string(), // e.g. "omnivox-docs/420-2C4-JR/Plan_de_cours.pdf"
  },
  handler: async (ctx, { storageId, path }) => {
    // Check if file already exists for this path
    const existing = await ctx.db
      .query("files")
      .withIndex("by_path", (q) => q.eq("path", path))
      .first();
    if (existing) {
      // Update storage ID
      await ctx.db.patch(existing._id, { storageId });
      return existing._id;
    }
    return await ctx.db.insert("files", { storageId, path, createdAt: Date.now() });
  },
});

// Get a file URL by path
export const getFileUrl = query({
  args: { path: v.string() },
  handler: async (ctx, { path }) => {
    const file = await ctx.db
      .query("files")
      .withIndex("by_path", (q) => q.eq("path", path))
      .first();
    if (!file) return null;
    return await ctx.storage.getUrl(file.storageId);
  },
});

// Get multiple file URLs by paths
export const getFileUrls = query({
  args: { paths: v.array(v.string()) },
  handler: async (ctx, { paths }) => {
    const result: Record<string, string | null> = {};
    for (const path of paths) {
      const file = await ctx.db
        .query("files")
        .withIndex("by_path", (q) => q.eq("path", path))
        .first();
      result[path] = file ? await ctx.storage.getUrl(file.storageId) : null;
    }
    return result;
  },
});
