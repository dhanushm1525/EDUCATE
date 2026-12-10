import {
    AdminEarningsInput,
    TeacherEarningsResponseDTO,
} from "../../dtos/finance/TeacherEarningsResponseDTO";

export interface IGetAdminEarningsUseCase {

    execute(
        input: AdminEarningsInput,
    ): Promise<TeacherEarningsResponseDTO>;
}