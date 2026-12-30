import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  FileText,
  ClipboardList,
  MessageSquare,
  Wallet,
  User,
  LogOut,
  Search,
  GraduationCap,
  Heart,
  Video,
  CalendarCheck,
  Award,
  Crown,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import { useLogout } from "../../hooks/useLogout";

// ============================================
// TEACHER NAVIGATION ITEMS
// ============================================

const menuItems = [
  {
    name: "Dashboard",
    path: "/teacher",
    icon: LayoutDashboard,
  },

  {
    name: "My Courses",
    path: "/teacher/courses",
    icon: BookOpen,
  },

  {
    name: "Explore Courses",
    path: "/teacher/explore-courses",
    icon: Search,
  },

  {
    name: "My Learning",
    path: "/teacher/my-learning",
    icon: GraduationCap,
  },

  {
    name: "My Certificates",
    path: "/teacher/certificates",
    icon: Award,
  },

  {
    name: "Premium",
    path: "/teacher/subscription",
    icon: Crown,
  },

  {
    name: "Wishlist",
    path: "/teacher/wishlist",
    icon: Heart,
  },

  {
    name: "Create Course",
    path: "/teacher/courses/create",
    icon: PlusCircle,
  },

  {
    name: "Assignments",
    path: "/teacher/assignments",
    icon: FileText,
  },

  {
    name: "Written Assignments",
    path: "/teacher/written-assignments",
    icon: ClipboardList,
  },

  {
    name: "Q&A",
    path: "/teacher/questions",
    icon: MessageSquare,
  },

  {
    name: "Live Sessions",
    path: "/teacher/live-sessions",
    icon: Video,
  },

  {
    name: "Explore Live Sessions",
    path: "/teacher/explore-live-sessions",
    icon: Search,
  },

  {
    name: "My Live Sessions",
    path: "/teacher/my-live-sessions",
    icon: CalendarCheck,
  },

  {
    name: "My Finance",
    path: "/teacher/finance",
    icon: Wallet,
  },
];

// ============================================
// TEACHER SIDEBAR
// ============================================

export default function TeacherSidebar() {
  const { logout } = useLogout();

  return (
    <aside className="fixed left-0 top-0 flex h-screen w-64 flex-col border-r border-slate-800 bg-[#0F172A] p-5">
      {/* ============================================
          LOGO
      ============================================ */}

      <div className="mb-10 shrink-0">
        <h1 className="text-xl font-bold tracking-wide text-white">EDUCATE</h1>

        <p className="mt-1 text-xs text-slate-500">Teacher Portal</p>
      </div>

      {/* ============================================
          NAVIGATION
      ============================================ */}

      <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto">
        {menuItems.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/teacher"}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />

            {name}
          </NavLink>
        ))}
      </nav>

      {/* ============================================
          PROFILE AND LOGOUT
      ============================================ */}

      <div className="mt-4 shrink-0 border-t border-slate-800 pt-4">
        <NavLink
          to="/teacher/profile"
          className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <User className="h-4 w-4" />
          Profile
        </NavLink>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>
    </aside>
  );
}
