import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

const MENU_ITEMS = [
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

const SIDEBAR_GROUPS = [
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
      "stops",
      "routes",
      "trips",
      "live-tracking",
    ]),
  },
];

function getGroupForItem(itemId) {
  return SIDEBAR_GROUPS.find((group) => group.itemIds.has(itemId));
}

function pathMatchesMenu(itemPath, pathname) {
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

function getGroupForPath(pathname) {
  return SIDEBAR_GROUPS.find((group) =>
    MENU_ITEMS.some(
      (item) =>
        group.itemIds.has(item.id) && pathMatchesMenu(item.path, pathname),
    ),
  );
}

function getGroupItems(group) {
  return MENU_ITEMS.filter((item) => group.itemIds.has(item.id));
}

// eslint-disable-next-line react-refresh/only-export-components
export function getMenuLabel(pathname) {
  return (
    MENU_ITEMS.find((item) => pathMatchesMenu(item.path, pathname))?.label || ""
  );
}

export default function Sidebar({
  sidebarOpen,
  onOpenSidebar,
  onOpenProfile,
  onOpenChangePassword,
  onLogout,
}) {
  // State management
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState(() => {
    const group = getGroupForPath(location.pathname);
    return group ? { [group.id]: true } : {};
  });
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    const group = getGroupForPath(location.pathname);
    if (group) {
      setOpenGroups((prev) => ({ ...prev, [group.id]: true }));
    }
  }

  // Effects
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

  // Event handlers
  const handleToggleGroup = (groupId) => {
    if (!sidebarOpen) {
      onOpenSidebar?.();
      setOpenGroups((prev) => ({
        ...prev,
        [groupId]: true,
      }));
      return;
    }
    setOpenGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  // UI rendering
  return (
    <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
      <nav className="sidebar-menu">
        {MENU_ITEMS.map((item) => {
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
                  onClick={() => handleToggleGroup(group.id)}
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
                      <NavLink
                        key={groupItem.id}
                        to={groupItem.path}
                        aria-label={groupItem.label}
                        className={({ isActive }) =>
                          `menu-item menu-subitem ${isActive ? "active" : ""}`
                        }
                      >
                        <span className="menu-icon">{groupItem.icon}</span>
                        {sidebarOpen && <span>{groupItem.label}</span>}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.id}
              to={item.path}
              aria-label={item.label}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <span className="menu-icon">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </NavLink>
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
                onOpenProfile?.();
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
                onOpenChangePassword?.();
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
                onLogout?.();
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
  );
}
