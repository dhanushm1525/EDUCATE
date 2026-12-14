export interface Review {
  reviewId?: string;

  courseId: string;
  userId: string;

  rating: number;
  comment?: string;

  createdAt: Date;
  updatedAt: Date;
}
