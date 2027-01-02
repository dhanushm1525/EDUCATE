// ============================================
// INDEX READING LESSON INPUT
// ============================================

export interface IndexReadingLessonInput {

    courseId: string;

    lessonId: string;

    indexVersion: string;
}

// ============================================
// INDEX READING LESSON RESULT
// ============================================

export interface IndexReadingLessonResult {

    courseId: string;

    lessonId: string;

    indexVersion: string;

    chunkCount: number;
}

// ============================================
// INDEX READING LESSON USE CASE
// ============================================

export interface IIndexReadingLessonUseCase {

    execute(
        input: IndexReadingLessonInput,
    ): Promise<IndexReadingLessonResult>;
}