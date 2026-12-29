import { useLayoutEffect, useState } from "react";
import AccountMenu from "./AccountMenu.jsx";
import MobileNavigation from "./MobileNavigation.jsx";

export default function Masthead({
  page,
  route,
  user,
  profile,
  loginAvailable,
  onNavigate,
  onLogin,
  onLogout,
}) {
  const [header, setHeader] = useState(null);

  useLayoutEffect(() => {
    if (!header) return;
    const root = document.documentElement;
    const measure = () =>
      root.style.setProperty(
        "--masthead-height",
        `${header.getBoundingClientRect().height}px`,
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--masthead-height");
    };
  }, [header]);

  return (
    <header className="masthead" ref={setHeader}>
      <button
        className="wordmark"
        onClick={() => onNavigate("type")}
        aria-label="Keysmash home"
      >
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect width="64" height="64" rx="15" fill="var(--key-green-side)" />
          <rect
            x="7"
            y="4"
            width="50"
            height="50"
            rx="12"
            fill="var(--key-green)"
          />
          <g fill="#fff">
            <circle cx="18.5" cy="29" r="4.8" />
            <circle cx="32" cy="29" r="4.8" />
            <circle cx="45.5" cy="29" r="4.8" />
          </g>
        </svg>
        Keysmash
      </button>
      {page === "type" && <h1 className="sr-only">Typing test</h1>}
      <nav className="desktop-navigation" aria-label="Main navigation">
        <button
          aria-current={page === "type" ? "page" : undefined}
          onClick={() => onNavigate("type")}
        >
          Type
        </button>
        <button
          aria-current={page === "daily" ? "page" : undefined}
          onClick={() => onNavigate("/daily")}
        >
          Daily
        </button>
        <button
          aria-current={page === "room" ? "page" : undefined}
          onClick={() => onNavigate("/room")}
        >
          Friends
        </button>
        {user ? (
          <AccountMenu
            current={page === "owner"}
            route={route}
            profile={profile}
            onNavigate={onNavigate}
            onLogout={onLogout}
          />
        ) : (
          <>
            <button
              aria-current={page === "stats" ? "page" : undefined}
              onClick={() => onNavigate("stats")}
            >
              Stats
            </button>
            {loginAvailable && <button onClick={onLogin}>Log in</button>}
          </>
        )}
      </nav>
      <MobileNavigation
        page={page}
        route={route}
        user={user}
        profile={profile}
        loginAvailable={loginAvailable}
        onNavigate={onNavigate}
        onLogin={onLogin}
        onLogout={onLogout}
      />
    </header>
  );
}
