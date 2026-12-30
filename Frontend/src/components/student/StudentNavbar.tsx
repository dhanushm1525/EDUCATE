import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Crown,
  GraduationCap,
  Heart,
  Home,
  LogOut,
  Menu,
  Search,
  UserRound,
  Video,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLogout } from "../../hooks/useLogout";
import { useAuthStore } from "../../store/authStore";
import { userService } from "../../services/user.service";
import { logger } from "../../services/logger";
import type { UserProfile } from "../../types/user";
import ProfileAvatar from "../profile/ProfileAvatar";

interface NavigationItem {
  label: string;
  path: string;
  icon: LucideIcon;
  end?: boolean;
}

type NavbarMenu = "more" | "mobile";

interface OpenMenuState {
  menu: NavbarMenu;
  locationKey: string;
}

const PRIMARY_NAVIGATION: NavigationItem[] = [
  { label: "Home", path: "/student", icon: Home, end: true },
  { label: "Explore Courses", path: "/student/courses", icon: Search },
  { label: "My Courses", path: "/student/my-courses", icon: BookOpen },
  { label: "My Certificates", path: "/student/certificates", icon: Award },
];

const SECONDARY_NAVIGATION: NavigationItem[] = [
  {
    label: "Live Sessions",
    path: "/student/live-sessions",
    icon: Video,
  },
  {
    label: "My Live Sessions",
    path: "/student/my-live-sessions",
    icon: CalendarDays,
  },
  {
    label: "Wishlist",
    path: "/student/wishlist",
    icon: Heart,
  },
  {
    label: "Wallet",
    path: "/student/wallet",
    icon: Wallet,
  },
  {
    label: "Premium",
    path: "/student/subscription",
    icon: Crown,
  },
  {
    label: "Become a Teacher",
    path: "/student/become-teacher",
    icon: GraduationCap,
  },
];

const ALL_NAVIGATION = [...PRIMARY_NAVIGATION, ...SECONDARY_NAVIGATION];

const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 whitespace-nowrap border-b-2 pb-1 text-sm font-medium transition ${
    isActive
      ? "border-indigo-600 text-indigo-600"
      : "border-transparent text-slate-600 hover:text-indigo-600"
  }`;

const menuLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
    isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-700 hover:bg-slate-100"
  }`;

export function StudentNavbar() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isLoggedIn = Boolean(accessToken);
  const { logout } = useLogout();
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [menuState, setMenuState] = useState<OpenMenuState | null>(null);

  // Automatically close menus when the route changes.
  const openMenu = menuState?.locationKey === location.key ? menuState.menu : null;
  const isMoreOpen = openMenu === "more";
  const isMobileOpen = openMenu === "mobile";

  useEffect(() => {
    if (!isLoggedIn) return;

    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const response = await userService.getMyProfile();
        if (isMounted) {
          setProfile(response.data);
        }
      } catch (error) {
        logger.error("Failed to load navbar profile", { error });
      }
    };

    void fetchProfile();

    return () => {
      isMounted = false;
    };
  }, [isLoggedIn]);

  useEffect(() => {
    if (!openMenu) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setMenuState(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuState(null);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const closeMenu = () => setMenuState(null);

  const toggleMenu = (menu: NavbarMenu) => {
    setMenuState(openMenu === menu ? null : { menu, locationKey: location.key });
  };

  const handleLogout = () => {
    closeMenu();
    void logout();
  };

  const isSecondaryRouteActive = SECONDARY_NAVIGATION.some(
    ({ path }) => location.pathname === path || location.pathname.startsWith(`${path}/`),
  );

  const renderAvatar = () =>
    profile ? (
      <ProfileAvatar
        firstName={profile.firstName}
        lastName={profile.lastName}
        avatar={profile.avatar}
        size="sm"
      />
    ) : (
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
        <UserRound size={18} />
      </div>
    );

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-6">
        <Link
          to={isLoggedIn ? "/student" : "/"}
          onClick={closeMenu}
          className="shrink-0 text-lg font-black tracking-tight text-indigo-600 sm:text-xl"
        >
          EDUCATE
        </Link>

        {isLoggedIn ? (
          <>
            {/* DESKTOP NAVIGATION */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-4 lg:flex xl:gap-7"
            >
              {PRIMARY_NAVIGATION.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={closeMenu}
                  className={desktopLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="relative shrink-0">
                <button
                  type="button"
                  aria-expanded={isMoreOpen}
                  aria-controls="student-more-menu"
                  onClick={() => toggleMenu("more")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium transition ${
                    isMoreOpen || isSecondaryRouteActive
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  More
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${isMoreOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {isMoreOpen && (
                  <div
                    id="student-more-menu"
                    className="absolute right-0 top-full z-50 mt-3 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
                  >
                    {SECONDARY_NAVIGATION.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.path}
                          to={item.path}
                          onClick={closeMenu}
                          className={menuLinkClass}
                        >
                          <Icon size={18} className="shrink-0" />
                          {item.label}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* DESKTOP ACCOUNT ACTIONS */}
            <div className="hidden shrink-0 items-center gap-3 lg:flex">
              <Link
                to="/student/profile"
                title="My Profile"
                aria-label="My Profile"
                onClick={closeMenu}
                className="shrink-0 transition hover:opacity-80"
              >
                {renderAvatar()}
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={16} />
                <span className="hidden xl:inline">Logout</span>
              </button>
            </div>

            {/* MOBILE AND TABLET ACTIONS */}
            <div className="flex shrink-0 items-center gap-3 lg:hidden">
              <Link
                to="/student/profile"
                onClick={closeMenu}
                aria-label="My Profile"
                className="shrink-0"
              >
                {renderAvatar()}
              </Link>

              <button
                type="button"
                aria-label={isMobileOpen ? "Close navigation" : "Open navigation"}
                aria-expanded={isMobileOpen}
                aria-controls="student-mobile-menu"
                onClick={() => toggleMenu("mobile")}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
              >
                {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </>
        ) : (
          /* GUEST ACTIONS */
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/login"
              className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Log In
            </Link>
            <Link
              to="/register"
              className="whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:px-4"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>

      {/* MOBILE AND TABLET NAVIGATION */}
      {isLoggedIn && isMobileOpen && (
        <nav
          id="student-mobile-menu"
          aria-label="Mobile navigation"
          className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden"
        >
          <div className="space-y-1">
            {ALL_NAVIGATION.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.end}
                  onClick={closeMenu}
                  className={menuLinkClass}
                >
                  <Icon size={20} className="shrink-0" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>

          <div className="mt-4 space-y-1 border-t border-slate-200 pt-4">
            <NavLink to="/student/profile" onClick={closeMenu} className={menuLinkClass}>
              <UserRound size={20} />
              My Profile
            </NavLink>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
