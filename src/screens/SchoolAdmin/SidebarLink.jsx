import { NavLink } from "react-router-dom";

export default function SidebarLink({ item, sidebarOpen, subitem = false }) {
  // UI rendering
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
