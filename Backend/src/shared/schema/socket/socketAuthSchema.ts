import { z } from "zod";

export const socketAuthSchema = z.strictObject({
  token: z.string().min(1).max(4096),
});
