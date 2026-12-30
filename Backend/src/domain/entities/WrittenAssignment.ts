export interface WrittenAssignment {
  writtenAssignmentId?: string;

  lessonId: string;

  title: string;

  description?: string;

  maxMarks: number;

  isRequired: boolean;

  createdAt: Date;

  updatedAt: Date;
}