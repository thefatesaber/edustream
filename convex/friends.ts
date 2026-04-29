import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// ── Queries ──

export const listFriends = query({
  args: { matricule: v.string() },
  handler: async (ctx, { matricule }) => {
    const friendLinks = await ctx.db
      .query("friends")
      .withIndex("by_user", (q) => q.eq("userMatricule", matricule))
      .collect();

    // Fetch live profile data for each friend
    const friends = await Promise.all(
      friendLinks.map(async (link) => {
        const profile = await ctx.db
          .query("users")
          .withIndex("by_matricule", (q) => q.eq("matricule", link.friendMatricule))
          .first();
        return {
          matricule: link.friendMatricule,
          displayName: profile?.displayName || link.displayName || "",
          avatar: profile?.avatar || link.avatar || "🧑‍🎓",
          xp: profile?.xp || 0,
          streak: profile?.streak || 0,
          since: link.since,
        };
      })
    );

    return friends;
  },
});

export const listIncomingRequests = query({
  args: { matricule: v.string() },
  handler: async (ctx, { matricule }) => {
    const requests = await ctx.db
      .query("friendRequests")
      .withIndex("by_to", (q) => q.eq("toMatricule", matricule))
      .collect();
    return requests.map((r) => ({
      fromMatricule: r.fromMatricule,
      fromName: r.fromName,
      fromAvatar: r.fromAvatar,
      sentAt: r.sentAt,
    }));
  },
});

export const listOutgoingRequests = query({
  args: { matricule: v.string() },
  handler: async (ctx, { matricule }) => {
    const requests = await ctx.db
      .query("friendRequests")
      .withIndex("by_from", (q) => q.eq("fromMatricule", matricule))
      .collect();
    return requests.map((r) => ({
      toMatricule: r.toMatricule,
      toName: r.toName,
      sentAt: r.sentAt,
    }));
  },
});

// ── Mutations ──

export const sendRequest = mutation({
  args: {
    fromMatricule: v.string(),
    toMatricule: v.string(),
    fromName: v.string(),
    fromAvatar: v.string(),
    toName: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if already friends
    const existing = await ctx.db
      .query("friends")
      .withIndex("by_pair", (q) =>
        q.eq("userMatricule", args.fromMatricule).eq("friendMatricule", args.toMatricule)
      )
      .first();
    if (existing) return { success: false, error: "Déjà amis" };

    // Check if outgoing request already exists
    const pendingOut = await ctx.db
      .query("friendRequests")
      .withIndex("by_pair", (q) =>
        q.eq("fromMatricule", args.fromMatricule).eq("toMatricule", args.toMatricule)
      )
      .first();
    if (pendingOut) return { success: false, error: "Demande déjà envoyée" };

    // Check if they already sent us a request → auto-accept
    const pendingIn = await ctx.db
      .query("friendRequests")
      .withIndex("by_pair", (q) =>
        q.eq("fromMatricule", args.toMatricule).eq("toMatricule", args.fromMatricule)
      )
      .first();

    if (pendingIn) {
      // Auto-accept: delete the request, create bidirectional friend links
      await ctx.db.delete(pendingIn._id);
      await ctx.db.insert("friends", {
        userMatricule: args.fromMatricule,
        friendMatricule: args.toMatricule,
        displayName: args.toName,
        avatar: "",
        xp: 0,
        streak: 0,
        since: Date.now(),
      });
      await ctx.db.insert("friends", {
        userMatricule: args.toMatricule,
        friendMatricule: args.fromMatricule,
        displayName: args.fromName,
        avatar: args.fromAvatar,
        xp: 0,
        streak: 0,
        since: Date.now(),
      });
      return { success: true, autoAccepted: true };
    }

    // Create friend request
    await ctx.db.insert("friendRequests", {
      fromMatricule: args.fromMatricule,
      toMatricule: args.toMatricule,
      fromName: args.fromName,
      fromAvatar: args.fromAvatar,
      toName: args.toName,
      sentAt: Date.now(),
    });

    return { success: true };
  },
});

export const cancelRequest = mutation({
  args: { fromMatricule: v.string(), toMatricule: v.string() },
  handler: async (ctx, { fromMatricule, toMatricule }) => {
    const request = await ctx.db
      .query("friendRequests")
      .withIndex("by_pair", (q) =>
        q.eq("fromMatricule", fromMatricule).eq("toMatricule", toMatricule)
      )
      .first();
    if (request) await ctx.db.delete(request._id);
  },
});

export const respondToRequest = mutation({
  args: {
    matricule: v.string(),
    fromMatricule: v.string(),
    action: v.union(v.literal("accept"), v.literal("decline")),
    selfName: v.string(),
    selfAvatar: v.string(),
  },
  handler: async (ctx, { matricule, fromMatricule, action, selfName, selfAvatar }) => {
    // Delete the request
    const request = await ctx.db
      .query("friendRequests")
      .withIndex("by_pair", (q) =>
        q.eq("fromMatricule", fromMatricule).eq("toMatricule", matricule)
      )
      .first();
    if (request) await ctx.db.delete(request._id);

    if (action === "accept") {
      // Get from user's profile
      const fromUser = await ctx.db
        .query("users")
        .withIndex("by_matricule", (q) => q.eq("matricule", fromMatricule))
        .first();

      // Create bidirectional friend links
      await ctx.db.insert("friends", {
        userMatricule: matricule,
        friendMatricule: fromMatricule,
        displayName: fromUser?.displayName || "",
        avatar: fromUser?.avatar || "",
        xp: fromUser?.xp || 0,
        streak: fromUser?.streak || 0,
        since: Date.now(),
      });
      await ctx.db.insert("friends", {
        userMatricule: fromMatricule,
        friendMatricule: matricule,
        displayName: selfName,
        avatar: selfAvatar,
        xp: 0,
        streak: 0,
        since: Date.now(),
      });
    }
  },
});

export const removeFriend = mutation({
  args: { matricule: v.string(), friendMatricule: v.string() },
  handler: async (ctx, { matricule, friendMatricule }) => {
    // Delete both directions
    const link1 = await ctx.db
      .query("friends")
      .withIndex("by_pair", (q) =>
        q.eq("userMatricule", matricule).eq("friendMatricule", friendMatricule)
      )
      .first();
    if (link1) await ctx.db.delete(link1._id);

    const link2 = await ctx.db
      .query("friends")
      .withIndex("by_pair", (q) =>
        q.eq("userMatricule", friendMatricule).eq("friendMatricule", matricule)
      )
      .first();
    if (link2) await ctx.db.delete(link2._id);
  },
});
