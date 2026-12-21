import { useEffect, useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  ArrowRightIcon,
  AssistantIcon,
  BookOpenIcon,
  ChevronDownIcon,
  CoursesIcon,
  DashboardIcon,
  DocumentsIcon,
  LogoMark,
  MoonIcon,
  ProfileIcon,
  QuizzesIcon,
  SearchIcon,
  SparkIcon,
  SunIcon,
  TasksIcon,
  TrendingIcon,
} from "./Icons";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import TaskReminderCenter from "./TaskReminderCenter";

function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout: signOut } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { theme, setTheme } = useTheme();

  const userName = user?.name || localStorage.getItem("vivaMateUserName") || "Student";
  const userEmail = user?.email || localStorage.getItem("vivaMateUserEmail") || "Signed in";

  const initials = userName
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const closeNavigationMenus = () => {
    setSidebarOpen(false);
    setShowProfileMenu(false);
  };

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (!event.target.closest(".profile-wrapper")) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("click", handleOutsideClick);

    return () => {
      document.removeEventListener("click", handleOutsideClick);
    };
  }, []);

  const toggleTheme = () => {
    setTheme(theme === "dark" || theme === "night" ? "light" : "dark");
  };

  const logout = () => {
    const shouldLogout = window.confirm(
      "Are you sure you want to logout?"
    );

    if (!shouldLogout) return;

    signOut();
    setShowProfileMenu(false);
    navigate("/login", { replace: true });
  };

  const handleSearch = (event) => {
    event.preventDefault();

    const value = search.trim().toLowerCase();

    if (!value) return;

    if (value.includes("dashboard") || value.includes("overview")) {
      navigate("/dashboard");
    } else if (value.includes("course")) {
      navigate("/courses");
    } else if (
      value.includes("document") ||
      value.includes("notes") ||
      value.includes("study workspace")
    ) {
      navigate("/documents");
    } else if (
      value.includes("task") ||
      value.includes("assignment") ||
      value.includes("to-do") ||
      value.includes("todo") ||
      value.includes("reminder")
    ) {
      navigate("/tasks");
    } else if (
      value.includes("quiz") ||
      value.includes("test") ||
      value.includes("viva")
    ) {
      navigate("/quizzes");
    } else if (
      value.includes("history") ||
      value.includes("progress")
    ) {
      navigate("/history");
    } else if (
      value.includes("analytics") ||
      value.includes("insight")
    ) {
      navigate("/analytics");
    } else if (
      value.includes("assistant") ||
      value.includes("ai")
    ) {
      navigate("/assistant");
    } else if (value.includes("settings")) {
      navigate("/settings");
    } else if (
      value.includes("profile") ||
      value.includes("account")
    ) {
      navigate("/profile");
    } else {
      window.alert(
        "No matching page found. Try dashboard, courses, documents, tasks, quizzes, assistant, or profile."
      );
    }

    setSearch("");
  };

  const navigationItems = [
    {
      name: "Overview",
      path: "/dashboard",
      icon: DashboardIcon,
    },
    {
      name: "My Courses",
      path: "/courses",
      icon: CoursesIcon,
    },
    {
      name: "My Documents",
      path: "/documents",
      icon: DocumentsIcon,
    },
    {
      name: "AI Study Studio",
      path: "/study-studio",
      icon: AssistantIcon,
    },
    {
      name: "Flashcards",
      path: "/flashcards",
      icon: BookOpenIcon,
    },
    {
      name: "To-Do & Reminders",
      path: "/tasks",
      icon: TasksIcon,
    },
    {
      name: "Quizzes",
      path: "/quizzes",
      icon: QuizzesIcon,
    },
    {
      name: "Viva Practice",
      path: "/viva-practice",
      icon: SparkIcon,
    },
    {
      name: "History",
      path: "/history",
      icon: TrendingIcon,
    },
    {
      name: "Analytics",
      path: "/analytics",
      icon: BookOpenIcon,
    },
    {
      name: "AI Assistant",
      path: "/assistant",
      icon: AssistantIcon,
    },
  ];

  const accountItems = [
    {
      name: "My Profile",
      path: "/profile",
      icon: ProfileIcon,
    },
    {
      name: "Settings",
      path: "/settings",
      icon: SparkIcon,
    },
  ];

  const getPageTitle = () => {
    const titles = {
      "/dashboard": "Dashboard",
      "/courses": "My Courses",
      "/documents": "My Documents",
      "/study-studio": "AI Study Studio",
      "/flashcards": "Flashcards",
      "/tasks": "To-Do & Reminders",
      "/quizzes": "Quizzes",
      "/viva-practice": "Viva Practice",
      "/history": "History",
      "/analytics": "Analytics",
      "/assistant": "AI Assistant",
      "/profile": "My Profile",
      "/settings": "Settings",
    };

    return titles[location.pathname] || "VivaMate AI";
  };

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`app-sidebar ${
          sidebarOpen ? "app-sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <NavLink to="/dashboard" className="brand-link">
            <div className="brand-symbol"><LogoMark size={28} /></div>

            <div className="brand-details">
              <strong>
                Viva<span>Mate</span>
              </strong>
              <small>AI Learning Companion</small>
            </div>
          </NavLink>

          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials}</div>

          <div className="sidebar-user-details">
            <strong>{userName}</strong>
            <span>Student Account</span>
          </div>

          <span className="online-indicator" />
        </div>

        <nav className="sidebar-nav">
          <p className="nav-section-title">MAIN MENU</p>

          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeNavigationMenus}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isActive ? "active" : ""}`
                }
              >
                <span className="nav-link-icon"><Icon size={16} /></span>
                <span>{item.name}</span>
              </NavLink>
            );
          })}

          <p className="nav-section-title account-title">
            ACCOUNT
          </p>

          {accountItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeNavigationMenus}
                className={({ isActive }) =>
                  `sidebar-nav-link ${isActive ? "active" : ""}`
                }
              >
                <span className="nav-link-icon"><Icon size={16} /></span>
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <div className="promo-icon"><SparkIcon size={16} /></div>
            <strong>Learn smarter</strong>
            <p>
              Use VivaMate AI to organize your academic journey.
            </p>
            <button onClick={() => navigate("/assistant")}>
              Ask AI Assistant
            </button>
          </div>

          <button className="sidebar-logout" onClick={logout}>
            <span><ArrowRightIcon size={14} /></span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-heading">
            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <span />
              <span />
              <span />
            </button>

            <div>
              <p>
                Welcome back, {userName.split(" ")[0]}
              </p>
              <h1>{getPageTitle()}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <form
              className="topbar-search"
              onSubmit={handleSearch}
            >
              <span><SearchIcon size={16} /></span>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a page..."
              />
            </form>

            <TaskReminderCenter />

            <button
              className="topbar-action-button"
              onClick={toggleTheme}
              title="Toggle theme"
            >
              {theme === "dark" || theme === "night" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>

            <div className="profile-wrapper">
              <button
                className="topbar-profile"
                onClick={(event) => {
                  event.stopPropagation();
                  setShowProfileMenu((previous) => !previous);
                }}
              >
                <div className="topbar-avatar">{initials}</div>

                <div className="topbar-user-text">
                  <strong>{userName}</strong>
                  <span>Student</span>
                </div>

                <span className="profile-arrow"><ChevronDownIcon size={14} /></span>
              </button>

              {showProfileMenu && (
                <div className="dropdown profile-dropdown">
                  <div className="profile-dropdown-user">
                    <div className="topbar-avatar">{initials}</div>
                    <div>
                      <strong>{userName}</strong>
                      <span>{userEmail}</span>
                    </div>
                  </div>

                  <div className="dropdown-divider" />

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate("/profile");
                    }}
                  >
                    <span><ProfileIcon size={14} /></span>
                    My Profile
                  </button>

                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      navigate("/assistant");
                    }}
                  >
                    <span><SparkIcon size={14} /></span>
                    Open AI Assistant
                  </button>

                  <div className="dropdown-divider" />

                  <button className="danger-action" onClick={logout}>
                    <span><ArrowRightIcon size={14} /></span>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="app-page-content">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>
            © {new Date().getFullYear()} VivaMate AI
          </span>
          <span>Built for smarter learning • Version 1.0.0</span>
        </footer>
      </div>
    </div>
  );
}

export default Layout;
