import { GetMyRefundsQueryDTO, MyRefundsResponseDTO } from "../../dtos/refund/RefundResponseDTO";

export interface IGetMyRefundsUseCase {
  execute(userId: string, query: GetMyRefundsQueryDTO): Promise<MyRefundsResponseDTO>;
}
