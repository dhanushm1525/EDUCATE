import { RefundStatus } from "../../../shared/enums/RefundStatus";

import { LiveSessionBookingStatus } from "../../../shared/enums/LiveSessionBookingStatus";

export interface CancelLiveSessionBookingDTO {

    bookingId: string;

    liveSessionId: string;

    refundId: string;

    bookingStatus:
        | LiveSessionBookingStatus.REFUND_PENDING
        | LiveSessionBookingStatus.REFUNDED;

    refundStatus: RefundStatus;

    alreadyCancelled: boolean;
}