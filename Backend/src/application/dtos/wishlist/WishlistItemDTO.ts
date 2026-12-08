import { CourseResponseDTO } from "../courses/CourseResponseDTO";

export interface WishlistItemDTO {
    wishlistId: string;
    course: CourseResponseDTO;
    createdAt: string;
}