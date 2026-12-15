import { ILiveSessionBookingResponseService } from "../interfaces/services/ILiveSessionBookingResponseService";

import { ILiveSessionRepository } from "../../domain/repositories/liveSessionRepositories/ILiveSessionRepository";

import { IUserRepository } from "../../domain/repositories/userRepositories/IUserRepository";

import { LiveSessionBooking } from "../../domain/entities/LiveSessionBooking";

import { LiveSession } from "../../domain/entities/LiveSession";

import { MyLiveSessionBookingResponseDTO } from "../dtos/liveSessions/MyLiveSessionBookingResponseDTO";

import { LiveSessionBookingResponseMapper } from "../mappers/LiveSessionBookingResponseMapper";

export class LiveSessionBookingResponseService
    implements ILiveSessionBookingResponseService {
    constructor(
        private readonly _liveSessionRepository: ILiveSessionRepository,

        private readonly _userRepository: IUserRepository,
    ) { }

    // ============================================
    // SINGLE BOOKING RESPONSE
    // ============================================

    async toDTO(
        booking: LiveSessionBooking,
    ): Promise<MyLiveSessionBookingResponseDTO> {
        const [response] = await this.toDTOList([
            booking,
        ]);

        if (!response) {
            throw new Error(
                "Unable to construct live session booking response",
            );
        }

        return response;
    }

    // ============================================
    // BOOKING LIST RESPONSE
    // ============================================

    async toDTOList(
        bookings: LiveSessionBooking[],
    ): Promise<MyLiveSessionBookingResponseDTO[]> {
        if (bookings.length === 0) {
            return [];
        }

        // ==========================================
        // COLLECT UNIQUE SESSION IDENTITIES
        // ==========================================

        const liveSessionIds = [
            ...new Set(
                bookings.map(
                    (booking) => booking.liveSessionId,
                ),
            ),
        ];

        // ==========================================
        // FETCH ASSOCIATED LIVE SESSIONS
        // ==========================================

        const sessions =
            await this._liveSessionRepository.findByIds(
                liveSessionIds,
            );

        // ==========================================
        // BUILD SESSION LOOKUP
        // ==========================================

        const sessionMap = new Map<string, LiveSession>();

        for (const session of sessions) {
            if (session.liveSessionId) {
                sessionMap.set(
                    session.liveSessionId,

                    session,
                );
            }
        }

        // ==========================================
        // COLLECT UNIQUE TEACHER IDENTITIES
        // ==========================================

        const teacherIds = [
            ...new Set(
                sessions.map((session) => session.teacherId),
            ),
        ];

        // ==========================================
        // FETCH ASSOCIATED TEACHERS
        // ==========================================

        const teachers =
            teacherIds.length > 0
                ? await this._userRepository.findByIds(
                    teacherIds,
                )
                : [];

        // ==========================================
        // BUILD TEACHER NAME LOOKUP
        // ==========================================

        const teacherNameMap = new Map<string, string>();

        for (const teacher of teachers) {
            if (!teacher.id) {
                continue;
            }

            const fullName =
                `${teacher.firstName} ${teacher.lastName}`.trim();

            teacherNameMap.set(
                teacher.id,

                fullName || "Instructor",
            );
        }

        // ==========================================
        // BUILD ENRICHED BOOKING RESPONSES
        // ==========================================

        const now = new Date();

        return bookings.map((booking) => {
            const session =
                sessionMap.get(booking.liveSessionId) ?? null;

            const teacherName = session
                ? teacherNameMap.get(session.teacherId) ?? null
                : null;

            return LiveSessionBookingResponseMapper.toMyBookingDTO(
                booking,

                session,

                teacherName,

                now,
            );
        });
    }
}