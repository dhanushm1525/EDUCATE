import { z } from "zod";

import { mongoIdSchema } from "../common/mongoIdSchema";

export const classroomSocketSchema = z.strictObject({
  liveSessionId: mongoIdSchema,
});
