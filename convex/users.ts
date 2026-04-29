import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getByMatricule = query({
  args: { matricule: v.string() },
  handler: async (ctx, { matricule }) => {
    return await ctx.db
      .query("users")
      .withIndex("by_matricule", (q) => q.eq("matricule", matricule))
      .first();
  },
});

export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
  },
});

export const getByIdentifier = query({
  args: { identifier: v.string() },
  handler: async (ctx, { identifier }) => {
    // Try matricule first
    const byMatricule = await ctx.db
      .query("users")
      .withIndex("by_matricule", (q) => q.eq("matricule", identifier))
      .first();
    if (byMatricule) return byMatricule;

    // Try email
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", identifier))
      .first();
  },
});

export const create = mutation({
  args: {
    matricule: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    passwordSalt: v.string(),
    displayName: v.string(),
    avatar: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("users", {
      ...args,
      xp: 0,
      streak: 0,
      data: undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const updateSyncData = mutation({
  args: {
    id: v.id("users"),
    data: v.any(),
    displayName: v.string(),
    avatar: v.string(),
    xp: v.number(),
    streak: v.number(),
    updatedAt: v.number(),
  },
  handler: async (ctx, { id, data, displayName, avatar, xp, streak, updatedAt }) => {
    await ctx.db.patch(id, { data, displayName, avatar, xp, streak, updatedAt });
  },
});

export const searchByMatriculePrefix = query({
  args: { prefix: v.string(), selfMatricule: v.string() },
  handler: async (ctx, { prefix, selfMatricule }) => {
    // Get all users and filter by prefix (Convex doesn't have begins_with natively on indexes)
    const users = await ctx.db.query("users").collect();
    return users
      .filter(
        (u) =>
          u.matricule !== selfMatricule &&
          u.matricule.startsWith(prefix)
      )
      .slice(0, 10)
      .map((u) => ({
        matricule: u.matricule,
        displayName: u.displayName,
        avatar: u.avatar,
        xp: u.xp,
        streak: u.streak,
      }));
  },
});
