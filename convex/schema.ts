import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    matricule: v.string(),
    email: v.string(),
    passwordHash: v.string(),
    passwordSalt: v.string(),
    displayName: v.string(),
    avatar: v.string(),
    xp: v.number(),
    streak: v.number(),
    data: v.optional(v.any()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_matricule", ["matricule"])
    .index("by_email", ["email"]),

  friends: defineTable({
    userMatricule: v.string(),
    friendMatricule: v.string(),
    displayName: v.string(),
    avatar: v.string(),
    xp: v.number(),
    streak: v.number(),
    since: v.number(),
  })
    .index("by_user", ["userMatricule"])
    .index("by_pair", ["userMatricule", "friendMatricule"]),

  files: defineTable({
    storageId: v.id("_storage"),
    path: v.string(),
    createdAt: v.number(),
  })
    .index("by_path", ["path"]),

  friendRequests: defineTable({
    fromMatricule: v.string(),
    toMatricule: v.string(),
    fromName: v.string(),
    fromAvatar: v.string(),
    toName: v.string(),
    sentAt: v.number(),
  })
    .index("by_from", ["fromMatricule"])
    .index("by_to", ["toMatricule"])
    .index("by_pair", ["fromMatricule", "toMatricule"]),
});
