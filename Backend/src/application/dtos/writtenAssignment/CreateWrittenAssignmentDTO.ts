
export interface CreateWrittenAssignmentDTO {
  lessonId: string;
  title: string;
  description?: string;
  maxMarks: number;
  dueDate?: string | null;
  isRequired?: boolean;
}
