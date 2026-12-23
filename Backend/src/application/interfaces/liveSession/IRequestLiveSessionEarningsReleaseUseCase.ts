import {
  LiveSessionEarningsReleaseRequestDTO,
  LiveSessionEarningsReleaseRequestResponseDTO,
} from "../../dtos/liveSessions/LiveSessionEarningsReleaseRequestDTO";

// ============================================
// USE CASE INPUT
// ============================================

export interface RequestLiveSessionEarningsReleaseInput
  extends LiveSessionEarningsReleaseRequestDTO {
  liveSessionId: string;

  teacherId: string;
}

// ============================================
// USE CASE CONTRACT
// ============================================

export interface IRequestLiveSessionEarningsReleaseUseCase {
  execute(
    input: RequestLiveSessionEarningsReleaseInput,
  ): Promise<LiveSessionEarningsReleaseRequestResponseDTO>;
}