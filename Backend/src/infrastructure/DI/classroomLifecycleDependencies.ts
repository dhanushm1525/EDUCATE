import { logger } from "../services/logger";

import { SocketLiveSessionClassroomNotifier } from "../realtime/SocketLiveSessionClassroomNotifier";

export const liveSessionClassroomNotifier =
  new SocketLiveSessionClassroomNotifier(
    logger,
  );