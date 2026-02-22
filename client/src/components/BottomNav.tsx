import { NavLink } from "react-router-dom";

const tabs = [
  { to: "/", label: "Scan", icon: "📷" },
  { to: "/log", label: "Log", icon: "📋" },
  { to: "/chat", label: "Preferences", icon: "💬" },
];

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around py-2 z-50">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === "/"}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-4 py-1 text-xs transition-colors ${
              isActive ? "text-green-500 font-semibold" : "text-gray-400"
            }`
          }
        >
          <span className="text-xl">{tab.icon}</span>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
