import { logger } from "../services/logger";

import { MongoLiveSessionAttendanceTransaction } from "../services/MongoLiveSessionAttendanceTransaction";

import { SocketLiveSessionClassroomNotifier } from "../realtime/SocketLiveSessionClassroomNotifier";

// ============================================
// ATTENDANCE TRANSACTION
// ============================================

export const liveSessionAttendanceTransaction =
  new MongoLiveSessionAttendanceTransaction();

// ============================================
// CLASSROOM LIFECYCLE NOTIFIER
// ============================================

export const liveSessionClassroomNotifier =
  new SocketLiveSessionClassroomNotifier(
    logger,
    liveSessionAttendanceTransaction,
  );