import {
  VerifyStudentWalletRechargeInput,
  StudentWalletRechargeVerificationResponseDTO,
} from "../../dtos/studentWallet/StudentWalletRechargeVerificationDTO";

export interface IVerifyStudentWalletRechargeUseCase {
  execute(
    input: VerifyStudentWalletRechargeInput,
  ): Promise<StudentWalletRechargeVerificationResponseDTO>;
}
