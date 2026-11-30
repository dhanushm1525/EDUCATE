
import { Course } from "../../../domain/entities/Course";
import { CourseResponseDTO } from "../../dtos/courses/CourseResponseDTO";

export interface ICourseResponseService {
  toDTO(course: Course): Promise<CourseResponseDTO>;
  toDTOList(courses: Course[]): Promise<CourseResponseDTO[]>;
}
