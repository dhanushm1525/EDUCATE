import { PayoutRequestResponseDTO } from "./PayoutRequestsResponseDTO";

import { WalletResponseDTO } from "./WalletResponseDTO";

export interface PayoutOperationResponseDTO {

    payout: PayoutRequestResponseDTO;

    wallet: WalletResponseDTO;

    alreadyCompleted: boolean;
}