import { Home } from "lucide-react";

const LINKS = [
  { href: "/", label: "Beranda", icon: Home },
];

export function CareersNavBar({
  companyName = "HireIQ",
  currentPath = typeof window !== "undefined"
    ? window.location.pathname + window.location.search
    : "",
}) {
  return (
    <nav
      aria-label="Navigasi karir publik"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 40,
        background: "var(--surface-glass-strong)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0.85rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        {/* Brand */}
        <a
          href="/"
          aria-label={`${companyName} Careers — kembali ke beranda`}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              border: "1px solid var(--gold-border)",
              background: "var(--gold-soft)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <svg
              viewBox="0 0 64 64"
              width="18"
              height="18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M36 12L18 35h13l-3 17 18-23H33l3-17z"
                fill="var(--gold)"
              />
            </svg>
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.62rem",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              {companyName}
            </div>
            <div
              style={{
                color: "var(--n-f0eae0)",
                fontFamily: "var(--font-display)",
                fontSize: "0.95rem",
                fontWeight: 600,
                lineHeight: 1.15,
              }}
            >
              Careers
            </div>
          </div>
        </a>

        {/* Nav links */}
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {LINKS.map(({ href, label, icon: Icon }) => {
            const isActive = currentPath === href;
            return (
              <a
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "0.5rem 0.9rem",
                  borderRadius: 10,
                  textDecoration: "none",
                  color: isActive ? "var(--gold)" : "var(--n-aaa)",
                  background: isActive ? "var(--gold-soft)" : "transparent",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.82rem",
                  fontWeight: isActive ? 600 : 500,
                }}
              >
                <Icon size={14} strokeWidth={1.9} />
                <span>{label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
