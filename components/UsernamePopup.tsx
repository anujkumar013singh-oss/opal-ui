"use client";

import { useState, useEffect } from "react";

interface UsernamePopupProps {
  onComplete: (name: string) => void;
  onSkip?: () => void;
}

export default function UsernamePopup({ onComplete, onSkip }: UsernamePopupProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Small delay so dashboard renders first, then popup fades in
    const t = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(t);
  }, []);

  function getInitials(fullName: string): string {
    return fullName
      .trim()
      .split(" ")
      .filter(Boolean)
      .map(w => w[0].toUpperCase())
      .slice(0, 2)
      .join("");
  }

  async function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter your name.");
      return;
    }
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (trimmed.length > 40) {
      setError("Name must be under 40 characters.");
      return;
    }

    setSaving(true);
    setError("");

    // Layer 1: Save to localStorage
    localStorage.setItem("opal_display_name", trimmed);
    
    // Layer 2: Save to cookie (expires in 365 days)
    document.cookie = `opal_display_name=${encodeURIComponent(trimmed)}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    
    // Clear the signup flags
    localStorage.removeItem("opal_needs_username");
    localStorage.removeItem("opal_is_new_signup");
    document.cookie = "opal_needs_username=; path=/; max-age=0";

    // Layer 3: Save to database (fire and forget — don't await, don't block UI)
    fetch("/api/user/display-name", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName: trimmed }),
    }).catch(() => {}); // silent fail — localStorage and cookie are the fallback

    setSaving(false);
    onComplete(trimmed);
  }

  function handleSkip() {
    // Clear the signup flags even when skipping
    localStorage.removeItem("opal_needs_username");
    localStorage.removeItem("opal_is_new_signup");
    document.cookie = "opal_needs_username=; path=/; max-age=0";
    if (onSkip) {
      onSkip();
    }
  }

  const initials = getInitials(name || "?");

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.7)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "16px",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.35s ease",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        style={{
          background: "#0a0a0a", borderRadius: "20px",
          padding: "36px 32px", width: "100%", maxWidth: "420px",
          boxShadow: "0 0 0 1px rgba(14,165,233,0.15), 0 24px 80px rgba(0,0,0,0.8), 0 0 60px rgba(14,165,233,0.1)",
          transform: visible ? "translateY(0) scale(1)" : "translateY(20px) scale(0.97)",
          transition: "transform 0.4s cubic-bezier(0.22,1,0.36,1)",
          fontFamily: "var(--font-primary), system-ui, sans-serif",
          border: "1px solid rgba(14,165,233,0.2)",
        }}
      >
        {/* Top glow line */}
        <div style={{
          position: "absolute",
          top: 0, left: "20px", right: "20px",
          height: "2px",
          background: "linear-gradient(90deg, transparent, #0284c7, #0ea5e9, transparent)",
          borderRadius: "2px"
        }} />

        {/* Avatar Preview */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px", marginTop: "8px" }}>
          <div
            style={{
              width: "72px", height: "72px", borderRadius: "50%",
              background: "linear-gradient(135deg, #0284c7, #0ea5e9)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "24px", fontWeight: "700", color: "#fff",
              letterSpacing: "0.05em",
              transition: "all 0.2s ease",
              boxShadow: "0 0 0 4px rgba(14,165,233,0.15), 0 0 20px rgba(14,165,233,0.2)",
            }}
          >
            {name.trim() ? initials : "?"}
          </div>
        </div>

        <h2 style={{
          fontSize: "22px", fontWeight: "400", color: "#ffffff",
          letterSpacing: "0.03em", textAlign: "center", marginBottom: "6px",
          fontFamily: "var(--font-primary), monospace",
          textTransform: "uppercase",
        }}>
          What should we call you?
        </h2>
        <p style={{
          fontSize: "13px", color: "rgba(148,163,184,0.6)", textAlign: "center",
          marginBottom: "24px", lineHeight: "1.5",
          fontFamily: "var(--font-secondary), sans-serif",
        }}>
          This is your display name inside Opal. You can change it later in settings.
        </p>

        <input
          type="text"
          placeholder="e.g. Anuj Singh"
          value={name}
          onChange={e => { setName(e.target.value); setError(""); }}
          onKeyDown={e => e.key === "Enter" && handleSubmit()}
          autoFocus
          maxLength={40}
          style={{
            width: "100%", padding: "13px 16px",
            border: `1.5px solid ${error ? "rgba(239,68,68,0.5)" : "rgba(14,165,233,0.2)"}`,
            borderRadius: "12px", fontSize: "15px", fontWeight: "500",
            color: "#ffffff", outline: "none",
            fontFamily: "var(--font-secondary), sans-serif",
            transition: "border-color 0.18s, box-shadow 0.18s",
            marginBottom: error ? "6px" : "20px",
            background: "rgba(14,165,233,0.05)",
            boxSizing: "border-box",
          }}
          onFocus={e => { 
            e.target.style.borderColor = "rgba(14,165,233,0.5)"; 
            e.target.style.boxShadow = "0 0 0 3px rgba(14,165,233,0.1)";
          }}
          onBlur={e => { 
            if (!error) {
              e.target.style.borderColor = "rgba(14,165,233,0.2)"; 
              e.target.style.boxShadow = "none";
            }
          }}
        />

        {error && (
          <p style={{
            fontSize: "12px", color: "#ef4444",
            marginBottom: "16px", marginTop: "2px",
            fontFamily: "var(--font-secondary), sans-serif",
          }}>{error}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={saving}
          style={{
            width: "100%", padding: "14px",
            background: saving ? "rgba(14,165,233,0.3)" : "linear-gradient(135deg, #0284c7, #0ea5e9)",
            color: "#fff", border: "none", borderRadius: "12px",
            fontSize: "15px", fontWeight: "400",
            cursor: saving ? "not-allowed" : "pointer",
            fontFamily: "var(--font-primary), monospace",
            transition: "all 0.18s",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            opacity: saving ? 0.7 : 1,
          }}
          onMouseEnter={e => {
            if (!saving) {
              (e.target as HTMLButtonElement).style.transform = "translateY(-1px)";
              (e.target as HTMLButtonElement).style.boxShadow = "0 8px 24px rgba(14,165,233,0.4)";
            }
          }}
          onMouseLeave={e => {
            if (!saving) {
              (e.target as HTMLButtonElement).style.transform = "none";
              (e.target as HTMLButtonElement).style.boxShadow = "none";
            }
          }}
        >
          {saving ? "Saving..." : "Let's go →"}
        </button>

        {onSkip && (
          <button
            onClick={handleSkip}
            style={{
              background: "none",
              border: "none",
              fontFamily: "var(--font-secondary), sans-serif",
              fontSize: "0.78rem",
              color: "rgba(148,163,184,0.4)",
              marginTop: "16px",
              cursor: "pointer",
              padding: "4px 8px",
              textDecoration: "none",
              display: "block",
              marginLeft: "auto",
              marginRight: "auto",
            }}
            onMouseEnter={e => {
              (e.target as HTMLButtonElement).style.color = "rgba(148,163,184,0.7)";
              (e.target as HTMLButtonElement).style.textDecoration = "underline";
            }}
            onMouseLeave={e => {
              (e.target as HTMLButtonElement).style.color = "rgba(148,163,184,0.4)";
              (e.target as HTMLButtonElement).style.textDecoration = "none";
            }}
          >
            Skip for now
          </button>
        )}
      </div>
    </div>
  );
}
