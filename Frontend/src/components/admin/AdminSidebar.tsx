import {
  LayoutDashboard,
  BookOpen,
  Library,
  Tags,
  Settings,
  LogOut,
  User,
  GraduationCap,
  Users,
  ClipboardList,
  Star,
  Ticket,
  Wallet,
  Video,
  Award,
} from "lucide-react";

import { NavLink } from "react-router-dom";

import { useLogout } from "../../hooks/useLogout";

// ============================================
// ADMIN NAVIGATION ITEMS
// ============================================

const menuItems = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    path: "/admin",
  },

  {
    name: "Student Management",
    icon: GraduationCap,
    path: "/admin/students",
  },

  {
    name: "Teacher Management",
    icon: Users,
    path: "/admin/teachers",
  },

  {
    name: "Teacher Applications",
    icon: ClipboardList,
    path: "/admin/teacher-applications",
  },

  {
    name: "Course Approval",
    icon: BookOpen,
    path: "/admin/courses/pending",
  },

  {
    name: "Course Management",
    icon: Library,
    path: "/admin/courses",
  },

  {
    name: "Certificate Management",
    icon: Award,
    path: "/admin/certificates",
  },

  {
    name: "Review Management",
    icon: Star,
    path: "/admin/reviews",
  },

  {
    name: "Categories",
    icon: Tags,
    path: "/admin/categories",
  },

  {
    name: "Coupon Management",
    icon: Ticket,
    path: "/admin/coupons",
  },

  {
    name: "Settlement Reviews",
    icon: Video,
    path: "/admin/live-sessions/settlement-reviews",
  },

  {
    name: "Financial Management",
    icon: Wallet,
    path: "/admin/finance",
  },
];

// ============================================
// ADMIN SIDEBAR
// ============================================

export default function AdminSidebar() {
  const { logout } = useLogout();

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-800 bg-[#0B1120]">
      {/* ============================================
          LOGO
      ============================================ */}

      <div className="flex h-20 shrink-0 items-center border-b border-slate-800 px-7">
        <h1 className="text-xl font-bold text-white">
          EDU
          <span className="text-indigo-500">CATE</span>
        </h1>
      </div>

      {/* ============================================
          NAVIGATION
      ============================================ */}

      <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/admin" || item.path === "/admin/courses"}
              className={({ isActive }) => `
                flex w-full items-center gap-3 rounded-lg px-4 py-3
                text-sm transition
                ${
                  isActive
                    ? "bg-indigo-500/10 text-indigo-400"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }
              `}
            >
              <Icon className="h-5 w-5 shrink-0" />

              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* ============================================
          BOTTOM ACTIONS
      ============================================ */}

      <div className="shrink-0 space-y-2 border-t border-slate-800 p-4">
        <NavLink
          to="/admin/profile"
          className={({ isActive }) => `
            flex w-full items-center gap-3 rounded-lg px-4 py-3
            text-sm transition
            ${
              isActive
                ? "bg-indigo-500/10 text-indigo-400"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }
          `}
        >
          <User className="h-5 w-5" />
          Profile
        </NavLink>

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <Settings className="h-5 w-5" />
          Settings
        </button>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </div>
    </aside>
  );
}
