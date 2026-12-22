import { ClientSession } from "mongoose";

import { RecordTeacherEarningInput } from "../../application/interfaces/services/RecordTeacherEarningInput";

export interface IMongoTeacherEarningTransaction {
  // ============================================
  // RECORD TEACHER EARNING
  // ============================================

  execute(
    input: RecordTeacherEarningInput,
    session: ClientSession,
  ): Promise<void>;

  // ============================================
  // RELEASE PENDING TEACHER EARNING
  // ============================================

  releasePending(
    input: Omit<RecordTeacherEarningInput, "status">,
    session: ClientSession,
  ): Promise<void>;

  // ============================================
  // REVERSE PENDING TEACHER EARNING
  // ============================================

  reversePending(
    input: Omit<RecordTeacherEarningInput, "status">,
    session: ClientSession,
  ): Promise<void>;
}