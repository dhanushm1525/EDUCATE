import {
  CreateStudentWalletRechargeOrderInput,
  StudentWalletRechargeOrderResponseDTO,
} from "../../dtos/studentWallet/StudentWalletRechargeOrderDTO";

export interface ICreateStudentWalletRechargeOrderUseCase {
  execute(
    input: CreateStudentWalletRechargeOrderInput,
  ): Promise<StudentWalletRechargeOrderResponseDTO>;
}
