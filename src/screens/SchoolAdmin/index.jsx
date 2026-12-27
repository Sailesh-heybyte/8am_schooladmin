import { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import "../../App.scss";
import { logout, getMe } from "../../api/auth.js";
import { getTokenPermissions, refreshSession } from "../../api/client.js";
import ProfileModal from "./popups/ProfileModal.jsx";
import ChangePasswordModal from "./popups/ChangePasswordModal.jsx";
import { BranchesProvider } from "../../context/BranchesContext.jsx";
import ErrorBoundary from "../../components/ErrorBoundary.jsx";
import logoImg from "../../assets/8am-logo.png";
import logoMark from "../../assets/8am-mark.png";

const menuItems = [
  {
    id: "dashboard",
    path: "/dashboard",
    icon: <i className="bi bi-house"></i>,
    label: "Dashboard",
  },
  {
    id: "roles",
    path: "/roles",
    icon: <i className="bi bi-shield-lock"></i>,
    label: "Roles",
  },
  {
    id: "branch-users",
    path: "/branch-users",
    icon: <i className="bi bi-person-gear"></i>,
    label: "Branch Users",
  },
  {
    id: "buses",
    path: "/buses",
    icon: <i className="bi bi-bus-front"></i>,
    label: "Buses",
  },
  {
    id: "admissions",
    path: "/admissions",
    icon: <i className="bi bi-person-plus"></i>,
    label: "Admissions",
  },
  {
    id: "finance-overview",
    path: "/finance/overview",
    icon: <i className="bi bi-house"></i>,
    label: "Overview",
  },
  {
    id: "finance-collect",
    path: "/finance/collect-fees",
    icon: <i className="bi bi-cash-coin"></i>,
    label: "Collect Fees",
  },
  {
    id: "finance-transactions",
    path: "/finance/transactions",
    icon: <i className="bi bi-receipt"></i>,
    label: "Transactions",
  },
  {
    id: "finance-structure",
    path: "/finance/fee-structure",
    icon: <i className="bi bi-layers"></i>,
    label: "Fee Structure",
  },
  {
    id: "create-forms",
    path: "/create-forms",
    icon: <i className="bi bi-ui-checks"></i>,
    label: "Forms",
  },
  {
    id: "drivers",
    path: "/drivers",
    icon: <i className="bi bi-person-badge"></i>,
    label: "Drivers",
  },
  {
    id: "parents",
    path: "/parents",
    icon: <i className="bi bi-people"></i>,
    label: "Parents",
  },
  {
    id: "students",
    path: "/students",
    icon: <i className="bi bi-mortarboard"></i>,
    label: "Students",
  },
  {
    id: "stops",
    path: "/stops",
    icon: <i className="bi bi-geo-alt"></i>,
    label: "Stops",
  },
  {
    id: "routes",
    path: "/routes",
    icon: <i className="bi bi-signpost-split"></i>,
    label: "Routes",
  },
  {
    id: "trips",
    path: "/trips",
    icon: <i className="bi bi-clock-history"></i>,
    label: "Trips",
  },
  {
    id: "announcements",
    path: "/announcements",
    icon: <i className="bi bi-megaphone"></i>,
    label: "Announcements",
  },
  {
    id: "complaints",
    path: "/complaints",
    icon: <i className="bi bi-chat-left-text"></i>,
    label: "Complaints",
  },
  {
    id: "live-tracking",
    path: "/live-tracking",
    icon: <i className="bi bi-broadcast"></i>,
    label: "Live Tracking",
  },
];

const sidebarGroups = [
  {
    id: "finance",
    label: "Finance",
    icon: <i className="bi bi-wallet2"></i>,
    itemIds: new Set([
      "finance-overview",
      "finance-collect",
      "finance-transactions",
      "finance-structure",
    ]),
  },
  {
    id: "transport",
    label: "Transport",
    icon: <i className="bi bi-bus-front"></i>,
    itemIds: new Set([
      "buses",
      "drivers",
      "parents",
      "students",
      "stops",
      "routes",
      "trips",
      "live-tracking",
    ]),
  },
];

function getGroupForItem(itemId) {
  return sidebarGroups.find((group) => group.itemIds.has(itemId));
}

function pathMatchesMenu(itemPath, pathname) {
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function getGroupForPath(pathname) {
  return sidebarGroups.find((group) =>
    menuItems.some(
      (item) => group.itemIds.has(item.id) && pathMatchesMenu(item.path, pathname),
    ),
  );
}

function getGroupItems(group) {
  return menuItems.filter((item) => group.itemIds.has(item.id));
}

function SidebarLink({ item, sidebarOpen, subitem = false }) {
  return (
    <NavLink
      to={item.path}
      aria-label={item.label}
      className={({ isActive }) =>
        `menu-item${subitem ? " menu-subitem" : ""} ${isActive ? "active" : ""}`
      }
    >
      <span className="menu-icon">{item.icon}</span>
      {sidebarOpen && <span>{item.label}</span>}
    </NavLink>
  );
}

function SchoolAdmin({ onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openGroups, setOpenGroups] = useState(() => {
    const group = getGroupForPath(location.pathname);
    return group ? { [group.id]: true } : {};
  });
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [me, setMe] = useState(null);

  const activeMenu = menuItems.find((item) =>
    pathMatchesMenu(item.path, location.pathname),
  );
  const hidePlatformSubtitle = /^\/create-forms\/[^/]+\/responses\/?$/.test(
    location.pathname,
  );

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    const group = getGroupForPath(location.pathname);
    if (group) {
      setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
    }
  }

  const handleLogout = async () => {
    await logout();
    onLogout?.();
  };

  const handlePasswordChanged = async () => {
    sessionStorage.setItem(
      "login_notice",
      "Password changed. Please sign in with your new password.",
    );
    await handleLogout();
  };

  useEffect(() => {
    getMe()
      .then(async (data) => {
        setMe(data);
        if (data.must_change_password) {
          navigate("/change-password", { replace: true });
          return;
        }

        const tokenPerms = new Set(getTokenPermissions());
        const mePerms = new Set(data.permissions);
        const permsDiffer =
          tokenPerms.size !== mePerms.size ||
          [...tokenPerms].some((p) => !mePerms.has(p));
        if (permsDiffer) {
          await refreshSession();
        }
      })
      .catch(async (err) => {
        if (err.status === 401) {
          await handleLogout();
          navigate("/login", { replace: true });
        } else {
          setLoadError(err.message || "Something went wrong. Please try again.");
        }
      })
      .finally(() => setCheckingAccess(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isProfileMenuOpen) return;

    const handleClickOutside = (e) => {
      if (!e.target.closest(".admin-profile-container")) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isProfileMenuOpen]);

  if (checkingAccess) {
    return (
      <div className="table-card">
        <div className="table-empty">
          <span>Loading…</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="table-state-card standalone">
        <div className="state-icon-badge danger">
          <i className="bi bi-exclamation-triangle"></i>
        </div>
        <h3>Couldn't load your account</h3>
        <p>{loadError}</p>
        <button
          type="button"
          className="state-action-btn secondary"
          onClick={() => window.location.reload()}
        >
          <i className="bi bi-arrow-clockwise"></i>
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`admin-app ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <header className="topbar">
        <div className="brand">
          {sidebarOpen ? (
            <div className="brand-expanded">
              <img src={logoImg} alt="8AM" className="brand-logo-img" />
            </div>
          ) : (
            <div className="brand-collapsed">
              <img src={logoMark} alt="8AM" className="brand-mark-img" />
            </div>
          )}
        </div>
        <div className="topbar-left">
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarOpen((value) => !value)}
          >
            <i className="bi bi-list"></i>
          </button>
          <div>
            <h1>{activeMenu?.label}</h1>
            {!hidePlatformSubtitle && <p>8AM school transport platform</p>}
          </div>
        </div>
      </header>

      <div className="admin-body">
      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <nav className="sidebar-menu">
          {menuItems.map((item) => {
            const group = getGroupForItem(item.id);

            if (group) {
              const groupItems = getGroupItems(group);
              if (item.id !== groupItems[0].id) return null;

              const groupOpen = Boolean(openGroups[group.id]);
              const hasActiveChild = groupItems.some((groupItem) =>
                pathMatchesMenu(groupItem.path, location.pathname),
              );

              return (
                <div
                  key={group.id}
                  className={`menu-group ${groupOpen ? "open" : ""}`}
                >
                  <button
                    type="button"
                    className={`menu-item menu-group-toggle ${
                      hasActiveChild ? "has-active-child" : ""
                    }`}
                    aria-expanded={sidebarOpen && groupOpen}
                    aria-label={
                      groupOpen
                        ? `Hide ${group.label} pages`
                        : `Show ${group.label} pages`
                    }
                    onClick={() => {
                      if (!sidebarOpen) {
                        setSidebarOpen(true);
                        setOpenGroups((prev) => ({
                          ...prev,
                          [group.id]: true,
                        }));
                        return;
                      }
                      setOpenGroups((prev) => ({
                        ...prev,
                        [group.id]: !prev[group.id],
                      }));
                    }}
                  >
                    <span className="menu-icon">{group.icon}</span>
                    {sidebarOpen && <span>{group.label}</span>}
                    {sidebarOpen && (
                      <span className="menu-group-arrow" aria-hidden="true">
                        <i
                          className={`bi bi-chevron-${
                            groupOpen ? "down" : "right"
                          }`}
                        ></i>
                      </span>
                    )}
                  </button>

                  {sidebarOpen && groupOpen && (
                    <div className="menu-submenu">
                      {groupItems.map((groupItem) => (
                        <SidebarLink
                          key={groupItem.id}
                          item={groupItem}
                          sidebarOpen={sidebarOpen}
                          subitem
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <SidebarLink
                key={item.id}
                item={item}
                sidebarOpen={sidebarOpen}
              />
            );
          })}
        </nav>

        <div className="admin-profile-container">
          {isProfileMenuOpen && (
            <div className="profile-menu">
              <button
                type="button"
                className="profile-menu-item"
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setIsProfileModalOpen(true);
                }}
              >
                <i className="bi bi-person"></i>
                <span>View profile</span>
              </button>
              <button
                type="button"
                className="profile-menu-item"
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setIsChangePasswordOpen(true);
                }}
              >
                <i className="bi bi-key"></i>
                <span>Change password</span>
              </button>
              <button
                type="button"
                className="profile-menu-item danger"
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  handleLogout();
                }}
              >
                <i className="bi bi-box-arrow-right"></i>
                <span>Sign out</span>
              </button>
            </div>
          )}

          <div
            className="admin-profile"
            onClick={() => setIsProfileMenuOpen((prev) => !prev)}
            role="button"
            tabIndex={0}
            aria-label="Open profile menu"
            aria-expanded={isProfileMenuOpen}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsProfileMenuOpen((prev) => !prev);
              }
            }}
          >
            <div className="avatar">
              <i className="bi bi-person"></i>
            </div>
            {sidebarOpen && (
              <>
                <div className="admin-info">
                  <strong>My Profile</strong>
                </div>
                <i
                  className={`bi bi-chevron-${
                    isProfileMenuOpen ? "down" : "up"
                  } profile-chevron`}
                ></i>
              </>
            )}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <section className="page-content">
          <BranchesProvider schoolId={me?.school_id}>
            <ErrorBoundary key={location.pathname}>
              <Outlet context={{ me }} />
            </ErrorBoundary>
          </BranchesProvider>
        </section>
      </main>
      </div>

      <ProfileModal
        isOpen={isProfileModalOpen}
        me={me}
        onClose={() => setIsProfileModalOpen(false)}
      />
      {isChangePasswordOpen && (
        <ChangePasswordModal
          onClose={() => setIsChangePasswordOpen(false)}
          onChanged={handlePasswordChanged}
        />
      )}
    </div>
  );
}

export default SchoolAdmin;
