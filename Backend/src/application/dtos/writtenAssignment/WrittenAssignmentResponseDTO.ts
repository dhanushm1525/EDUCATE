
export interface WrittenAssignmentResponseDTO {
  writtenAssignmentId: string;
  lessonId: string;
  title: string;
  description?: string;
  maxMarks: number;
  dueDate?: Date | null;
  isRequired: boolean;
  createdAt: Date;
  updatedAt: Date;
}
