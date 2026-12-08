import TeacherLayout from "../../components/teacher/layout/TeacherLayout";

import WishlistContent from "../../components/wishlist/WishlistContent";

export default function TeacherWishlistPage() {
  return (
    <TeacherLayout>
      <WishlistContent explorePath="/teacher/explore-courses" />
    </TeacherLayout>
  );
}
