import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

// ============================================
// SDP OFFER
// ============================================

const offerSchema = z.strictObject({
  type: z.literal("offer"),

  sdp: z.string().min(1).max(60_000),
});

// ============================================
// SDP ANSWER
// ============================================

const answerSchema = z.strictObject({
  type: z.literal("answer"),

  sdp: z.string().min(1).max(60_000),
});

// ============================================
// ICE CANDIDATE
// ============================================

const iceCandidateSchema = z.strictObject({
  candidate: z.string().max(4096),

  sdpMid: z.string().max(256).nullable().optional(),

  sdpMLineIndex: z
    .number()
    .int()
    .min(0)
    .max(65_535)
    .nullable()
    .optional(),

  usernameFragment: z
    .string()
    .max(256)
    .nullable()
    .optional(),
});

const iceSignalSchema = z.strictObject({
  type: z.literal("ice-candidate"),

  candidate: iceCandidateSchema,
});

// ============================================
// WEBRTC SIGNAL PAYLOAD
// ============================================

export const webRTCSignalPayloadSchema =
  z.discriminatedUnion("type", [
    offerSchema,
    answerSchema,
    iceSignalSchema,
  ]);

// ============================================
// WEBRTC SIGNAL REQUEST
// ============================================

export const webRTCSignalSchema = z.strictObject({
  liveSessionId: mongoIdSchema,

  targetSocketId: z.string().min(1).max(128),

  signal: webRTCSignalPayloadSchema,
});

// ============================================
// INFERRED TYPES
// ============================================

export type WebRTCSignalPayload = z.infer<
  typeof webRTCSignalPayloadSchema
>;

export type WebRTCSignalInput = z.infer<
  typeof webRTCSignalSchema
>;