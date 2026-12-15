export interface RecordLiveSessionJoinInput {
  liveSessionId: string;
  userId: string;
  connectionId: string;
  joinedAt: Date;
}

export interface RecordLiveSessionLeaveInput {
  connectionId: string;
  leftAt: Date;
}

export interface ILiveSessionAttendanceTransaction {
  recordJoin(input: RecordLiveSessionJoinInput): Promise<void>;

  recordLeave(input: RecordLiveSessionLeaveInput): Promise<void>;
}
