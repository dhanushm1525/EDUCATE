import { LiveSessionAttendance } from "../../domain/entities/LiveSessionAttendance";
import {
  ILiveSessionAttendanceRepository,
  LiveSessionAttendanceQuery,
  LiveSessionAttendanceListResult,
} from "../../domain/repositories/liveSessionRepositories/ILiveSessionAttendanceRepository";
import {
  LiveSessionAttendanceModel,
  LiveSessionAttendanceDocument,
} from "../database/models/LiveSessionAttendanceModel";
import { LiveSessionAttendancePersistenceMapper } from "../mappers/LiveSessionAttendancePersistenceMapper";

interface LiveSessionAttendanceFilter {
  liveSessionId: string;
  isHost?: boolean;
}

export class MongoLiveSessionAttendanceRepository implements ILiveSessionAttendanceRepository {
  async findById(attendanceId: string): Promise<LiveSessionAttendance | null> {
    const document = await LiveSessionAttendanceModel.findById(attendanceId);
    return this.toDomainOrNull(document);
  }

  async findBySessionAndUser(
    liveSessionId: string,
    userId: string,
  ): Promise<LiveSessionAttendance | null> {
    const document = await LiveSessionAttendanceModel.findOne({ liveSessionId, userId });
    return this.toDomainOrNull(document);
  }

  async findBySessionId(
    liveSessionId: string,
    query: LiveSessionAttendanceQuery,
  ): Promise<LiveSessionAttendanceListResult> {
    const filter = this.buildSessionAttendanceFilter(liveSessionId, query);
    const skip = (query.page - 1) * query.limit;

    const [documents, total] = await Promise.all([
      LiveSessionAttendanceModel.find(filter)
        .sort({ isHost: -1, firstJoinedAt: 1, _id: 1 })
        .skip(skip)
        .limit(query.limit),
      LiveSessionAttendanceModel.countDocuments(filter),
    ]);

    return {
      attendance: documents.map((document) =>
        LiveSessionAttendancePersistenceMapper.toDomain(document),
      ),
      total,
    };
  }

  async findHostAttendance(liveSessionId: string): Promise<LiveSessionAttendance | null> {
    const document = await LiveSessionAttendanceModel.findOne({ liveSessionId, isHost: true });
    return this.toDomainOrNull(document);
  }

  private buildSessionAttendanceFilter(
    liveSessionId: string,
    query: LiveSessionAttendanceQuery,
  ): LiveSessionAttendanceFilter {
    const filter: LiveSessionAttendanceFilter = { liveSessionId };

    if (query.isHost !== undefined) {
      filter.isHost = query.isHost;
    }

    return filter;
  }

  private toDomainOrNull(
    document: LiveSessionAttendanceDocument | null,
  ): LiveSessionAttendance | null {
    return document ? LiveSessionAttendancePersistenceMapper.toDomain(document) : null;
  }
}
