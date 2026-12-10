import {
    TeacherEarningsInput,
    TeacherEarningsResponseDTO,
} from "../../dtos/finance/TeacherEarningsResponseDTO";

export interface IGetTeacherEarningsUseCase {

    execute(
        teacherId: string,
        input: TeacherEarningsInput,
    ): Promise<TeacherEarningsResponseDTO>;
}