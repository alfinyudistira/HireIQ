import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

export function NavBar({ active, setActive }) {
  const tabs = [
    { id: "calculator", label: "Fit Calculator", icon: "⚡" },
    { id: "funnel", label: "Hiring Funnel", icon: "🔻" },
    { id: "salary", label: "Salary Bench", icon: "💴" },
    { id: "scorecard", label: "Scorecard", icon: "📋" },
    { id: "di", label: "D&I Dashboard", icon: "🌐" },
    { id: "onboarding", label: "Onboarding", icon: "🗓" },
    { id: "questions", label: "Question Bank", icon: "💬" },
    { id: "bi", label: "Executive BI", icon: "📈" },
  ];

  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const navRef = useRef(null);
  const buttonRefs = useRef({});

  useEffect(() => {
    const activeBtn = buttonRefs.current[active];
    if (activeBtn && navRef.current) {
      const navRect = navRef.current.getBoundingClientRect();
      const btnRect = activeBtn.getBoundingClientRect();
      setIndicatorStyle({
        left: btnRect.left - navRect.left + navRef.current.scrollLeft,
        width: btnRect.width,
      });
    }
  }, [active]);

  return (
    <nav ref={navRef} style={{ background: "var(--n-0d0d0d)", borderBottom: "1px solid var(--n-2a2a2a)", padding: "0 2rem", display: "flex", gap: "0.25rem", overflowX: "auto", flexShrink: 0, position: "relative" }}>
      {/* Animated sliding indicator */}
      <motion.div
        animate={{ left: indicatorStyle.left, width: indicatorStyle.width }}
        transition={{ type: "spring", stiffness: 400, damping: 35 }}
        style={{ position: "absolute", bottom: 0, height: 2, background: "#C8A97E", borderRadius: 2, boxShadow: "0 0 8px #C8A97E88" }}
      />
      {tabs.map(t => (
        <button
          key={t.id}
          ref={el => buttonRefs.current[t.id] = el}
          onClick={() => setActive(t.id)}
          style={{
            background: active === t.id ? "var(--n-1a1a1a)" : "transparent",
            border: "none",
            borderBottom: "2px solid transparent",
            color: active === t.id ? "#C8A97E" : "var(--n-666)",
            padding: "1rem 1.25rem",
            cursor: "pointer",
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.72rem",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            transition: "color 0.2s, background 0.2s",
            position: "relative",
            zIndex: 1,
          }}
        >
          {t.icon} {t.label}
        </button>
      ))}
    </nav>
  );
}
