export interface CreateWrittenAssignmentDTO {
  lessonId: string;

  title: string;

  description?: string;

  maxMarks: number;

  isRequired?: boolean;
}