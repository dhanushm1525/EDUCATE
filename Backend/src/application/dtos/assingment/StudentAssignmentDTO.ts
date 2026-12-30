export interface StudentAssignmentQuestionDTO {
  questionId: string;
  question: string;
  options: string[];
  marks: number;
}

export interface StudentAssignmentAnswerDTO {
  questionId: string;
  selectedAnswer: string;
}

export interface StudentActiveAttemptDTO {
  submissionId: string;
  attemptNumber: number;
  startedAt: Date;
  expiresAt?: Date;
  answers: StudentAssignmentAnswerDTO[];
}

export interface StudentAssignmentDTO {
  assignmentId: string;
  lessonId: string;

  title: string;
  description?: string;

  questions: StudentAssignmentQuestionDTO[];

  totalMarks: number;
  passingMarks: number;

  timeLimit?: number;
  attemptsAllowed?: number;

  attemptsUsed: number;
  attemptsRemaining: number | null;
  canAttempt: boolean;

  activeAttempt: StudentActiveAttemptDTO | null;
}
