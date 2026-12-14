import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

// ============================================
// CLASSROOM CHAT REQUEST
// ============================================

export const classroomChatSchema = z.strictObject({
  liveSessionId: mongoIdSchema,

  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(1000, "Message cannot exceed 1000 characters"),
});

// ============================================
// INFERRED CHAT REQUEST TYPE
// ============================================

export type ClassroomChatInput = z.infer<
  typeof classroomChatSchema
>;