import { z } from "zod";
import {
  aiActions,
  MAX_AI_CONTEXT_CHARS,
  MAX_AI_HISTORY_MESSAGES,
  MAX_AI_SELECTION_CHARS,
} from "@/domain/ai";
import { presencePalette } from "@/domain/colors";
import { notificationTypes } from "@/domain/notifications";

export const workspaceRoleSchema = z.enum(["owner", "editor", "viewer"]);
export type WorkspaceRoleValue = z.infer<typeof workspaceRoleSchema>;

export const uuidSchema = z.string().uuid();

// --- Workspaces ---

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(1, "Workspace name is required")
  .max(80, "Workspace name must be 80 characters or fewer");

export const createWorkspaceSchema = z.object({
  name: workspaceNameSchema,
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const getWorkspaceSchema = z.object({
  workspaceId: uuidSchema,
});

export const renameWorkspaceSchema = z.object({
  workspaceId: uuidSchema,
  name: workspaceNameSchema,
});

export type RenameWorkspaceInput = z.infer<typeof renameWorkspaceSchema>;

export const joinWorkspaceSchema = z.object({
  inviteCode: z.string().trim().min(1, "Invite code is required"),
});

export const regenerateInviteSchema = z.object({
  workspaceId: uuidSchema,
});

// --- Members ---

export const listMembersSchema = z.object({
  workspaceId: uuidSchema,
});

export const resolveMembersSchema = z.object({
  workspaceId: uuidSchema,
  userIds: z.array(z.string().trim().min(1)).min(1).max(100),
});

export const changeMemberRoleSchema = z.object({
  workspaceId: uuidSchema,
  userId: z.string().min(1),
  role: workspaceRoleSchema,
});

export const removeMemberSchema = z.object({
  workspaceId: uuidSchema,
  userId: z.string().min(1),
});

// --- Pages ---

export const pageTitleSchema = z
  .string()
  .trim()
  .min(1, "Page title is required")
  .max(200, "Title must be 200 characters or fewer");

export const createPageSchema = z.object({
  workspaceId: uuidSchema,
  parentId: uuidSchema.nullable().optional(),
  title: pageTitleSchema.default("Untitled"),
});

export const listPagesSchema = z.object({
  workspaceId: uuidSchema,
});

export const renamePageSchema = z.object({
  pageId: uuidSchema,
  title: pageTitleSchema,
});

export const setPageIconSchema = z.object({
  pageId: uuidSchema,
  icon: z.string().trim().min(1).max(16).nullable(),
});

export const setPageLockedSchema = z.object({
  pageId: uuidSchema,
  locked: z.boolean(),
});

export const setPagePublishedSchema = z.object({
  pageId: uuidSchema,
  published: z.boolean(),
});

export const regenerateShareTokenSchema = z.object({
  pageId: uuidSchema,
});

export const getPublicPageSchema = z.object({
  shareToken: z.string().trim().min(1).max(128),
});

export const movePageSchema = z.object({
  pageId: uuidSchema,
  parentId: uuidSchema.nullable(),
  afterId: uuidSchema.nullable(),
});

export const deletePageSchema = z.object({
  pageId: uuidSchema,
});

export const restorePageSchema = z.object({
  pageId: uuidSchema,
});

export const listTrashSchema = z.object({
  workspaceId: uuidSchema,
});

export const deletePermanentlySchema = z.object({
  pageId: uuidSchema,
});

// --- Calls ---

export const callTokenSchema = z.object({
  workspaceId: uuidSchema,
});

// --- Account ---

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(80, "Name must be 80 characters or fewer"),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const revokeSessionSchema = z.object({
  sessionId: z.string().trim().min(1),
});

export type RevokeSessionInput = z.infer<typeof revokeSessionSchema>;

// --- Notifications ---

export const notificationTypeSchema = z.enum(notificationTypes);

export const notificationMetadataSchema = z.object({
  pageTitle: z.string().nullable().optional(),
  role: workspaceRoleSchema.nullable().optional(),
  descendantCount: z.number().int().nonnegative().optional(),
});

export type NotificationMetadata = z.infer<typeof notificationMetadataSchema>;

export const listNotificationsSchema = z.object({
  workspaceId: uuidSchema,
  unreadOnly: z.boolean().default(false),
  limit: z.number().int().min(1).max(50).default(25),
});

export const unreadNotificationsCountSchema = z.object({
  workspaceId: uuidSchema,
});

export const markNotificationReadSchema = z.object({
  workspaceId: uuidSchema,
  notificationId: uuidSchema,
});

export const markAllNotificationsReadSchema = z.object({
  workspaceId: uuidSchema,
});

// --- Stateless collaboration messages ---

export const treeChangedMessageSchema = z.object({
  type: z.literal("tree:changed"),
  workspaceId: uuidSchema,
});

export type TreeChangedMessage = z.infer<typeof treeChangedMessageSchema>;

export const workspaceChangedMessageSchema = z.object({
  type: z.literal("workspace:changed"),
  workspaceId: uuidSchema,
});

export type WorkspaceChangedMessage = z.infer<
  typeof workspaceChangedMessageSchema
>;

export const notificationsChangedMessageSchema = z.object({
  type: z.literal("notifications:changed"),
  workspaceId: uuidSchema,
});

export type NotificationsChangedMessage = z.infer<
  typeof notificationsChangedMessageSchema
>;

// --- Awareness (cosmetic, validated before display) ---

export const presenceColorSchema = z.enum(presencePalette);

export const workspacePresenceSchema = z.object({
  userId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(200),
  color: presenceColorSchema,
  pageId: uuidSchema.nullable(),
  inCall: z.boolean().default(false),
  idle: z.boolean().default(false),
});

export type WorkspacePresence = z.infer<typeof workspacePresenceSchema>;

// --- AI ---

export const aiActionSchema = z.enum(aiActions);

export const aiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(8_000),
});

export const aiRequestSchema = z.object({
  workspaceId: uuidSchema,
  pageId: uuidSchema,
  action: aiActionSchema,
  pageTitle: z.string().max(200).default("Untitled"),
  pageContext: z
    .string()
    .max(MAX_AI_CONTEXT_CHARS + 2_000)
    .default(""),
  selection: z
    .string()
    .max(MAX_AI_SELECTION_CHARS + 1_000)
    .optional(),
  messages: z.array(aiMessageSchema).max(MAX_AI_HISTORY_MESSAGES).default([]),
});

export type AiRequestInput = z.infer<typeof aiRequestSchema>;

export const MAX_SAVED_AI_MESSAGES = 50;

export const savedAiMessageSchema = z.object({
  id: z.string().min(1).max(100),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(16_000),
  action: aiActionSchema.optional(),
  hasSelection: z.boolean().optional(),
});

export type SavedAiMessage = z.infer<typeof savedAiMessageSchema>;

export const savedAiChatSchema = z.object({
  messages: z.array(savedAiMessageSchema).max(MAX_SAVED_AI_MESSAGES),
  draft: z.string().max(8_000).default(""),
});
