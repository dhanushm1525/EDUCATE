import { LiveSession } from "../entities/LiveSession";

import { LiveSessionStatus } from "../../shared/enums/LiveSessionStatus";

export interface ILiveSessionStatusPolicy {
    canEdit(session: LiveSession): boolean;

    canPublish(status: LiveSessionStatus): boolean;

    canStart(status: LiveSessionStatus): boolean;

    canEnd(status: LiveSessionStatus): boolean;

    canCancel(status: LiveSessionStatus): boolean;

    canBook(status: LiveSessionStatus): boolean;

    canJoin(status: LiveSessionStatus): boolean;
}

export class DefaultLiveSessionStatusPolicy
    implements ILiveSessionStatusPolicy {

    canEdit(session: LiveSession): boolean {
        if (session.status === LiveSessionStatus.DRAFT) {
            return true;
        }

        return (
            session.status === LiveSessionStatus.SCHEDULED &&
            session.reservedSeats === 0 &&
            session.confirmedSeats === 0
        );
    }

    canPublish(status: LiveSessionStatus): boolean {
        return status === LiveSessionStatus.DRAFT;
    }

    canStart(status: LiveSessionStatus): boolean {
        return status === LiveSessionStatus.SCHEDULED;
    }

    canEnd(status: LiveSessionStatus): boolean {
        return status === LiveSessionStatus.LIVE;
    }

    canCancel(status: LiveSessionStatus): boolean {
        return (
            status === LiveSessionStatus.DRAFT ||
            status === LiveSessionStatus.SCHEDULED ||
            status === LiveSessionStatus.LIVE
        );
    }

    canBook(status: LiveSessionStatus): boolean {
        return status === LiveSessionStatus.SCHEDULED;
    }

    canJoin(status: LiveSessionStatus): boolean {
        return status === LiveSessionStatus.LIVE;
    }
}