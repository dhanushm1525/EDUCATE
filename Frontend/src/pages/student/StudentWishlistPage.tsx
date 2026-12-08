import { StudentNavbar } from "../../components/student/StudentNavbar";

import WishlistContent from "../../components/wishlist/WishlistContent";

export default function StudentWishlistPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <StudentNavbar />

      <main>
        <WishlistContent explorePath="/student/courses" />
      </main>
    </div>
  );
}
