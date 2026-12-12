import { LiveSessionBookingResponseDTO } from "./LiveSessionBookingResponseDTO";

export interface CancelLiveSessionReservationDTO {

    booking: LiveSessionBookingResponseDTO;

    alreadyReleased: boolean;
}