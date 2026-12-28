import { useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import "../../App.scss";
import { logout, getMe } from "../../api/auth.js";
import { getTokenPermissions, refreshSession } from "../../api/client.js";
import Sidebar, { getMenuLabel } from "./sidebar/index.jsx";
import ProfileModal from "./popups/ProfileModal.jsx";
import ChangePasswordModal from "./popups/ChangePasswordModal.jsx";
import { BranchesProvider } from "../../context/BranchesContext.jsx";
import ErrorBoundary from "../../components/ErrorBoundary.jsx";
import logoImg from "../../assets/8am-logo.png";
import logoMark from "../../assets/8am-mark.png";

function SchoolAdmin({ onLogout }) {
  // State management
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [me, setMe] = useState(null);

  // Effects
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
          await logout();
          onLogout?.();
          navigate("/login", { replace: true });
        } else {
          setLoadError(err.message || "Something went wrong. Please try again.");
        }
      })
      .finally(() => setCheckingAccess(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Data processing
  const activeMenuLabel = getMenuLabel(location.pathname);
  const hidePlatformSubtitle = /^\/create-forms\/[^/]+\/responses\/?$/.test(
    location.pathname,
  );

  // Event handlers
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

  // UI rendering
  return checkingAccess ? (
    <div className="table-card">
      <div className="table-empty">
        <span>Loading…</span>
      </div>
    </div>
  ) : loadError ? (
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
  ) : (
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
            <h1>{activeMenuLabel}</h1>
            {!hidePlatformSubtitle && <p>8AM school transport platform</p>}
          </div>
        </div>
      </header>

      <div className="admin-body">
        <Sidebar
          sidebarOpen={sidebarOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          onOpenChangePassword={() => setIsChangePasswordOpen(true)}
          onLogout={handleLogout}
        />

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
