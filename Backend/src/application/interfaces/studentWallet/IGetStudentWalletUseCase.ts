import { StudentWalletResponseDTO } from "../../dtos/studentWallet/StudentWalletResponseDTO";

export interface IGetStudentWalletUseCase {
  execute(
    userId: string,
  ): Promise<StudentWalletResponseDTO>;
}