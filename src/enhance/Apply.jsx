import React, { useEffect, useRef, useState } from "react";
import {
  Briefcase, Mail, User, Link2, Check, AlertTriangle,
  ShieldCheck, ArrowRight, Loader2,
} from "lucide-react";
import { db } from "./cloud.jsx";
import { CareersNavBar } from "./CareersNavBar.jsx";
import "./theme.css";

const SITE = import.meta.env?.VITE_TURNSTILE_SITE_KEY;

const inputStyle = {
  width: "100%",
  padding: "11px 14px",
  borderRadius: 10,
  border: "1px solid var(--border-subtle)",
  background: "var(--surface-elevated)",
  color: "var(--n-f0eae0)",
  fontFamily: "var(--font-sans)",
  fontSize: "var(--fs-md)",
};

const labelStyle = {
  color: "var(--n-f0eae0)",
  fontSize: "var(--fs-sm)",
  fontWeight: 500,
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
};

export default function Apply({ jobId }) {
  const [job, setJob] = useState();
  const [state, setState] = useState("");
  const [error, setError] = useState("");
  const [f, setF] = useState({ name: "", email: "", cv_url: "", consent: false });

  useEffect(() => {
    if (!db) return setJob(null);
    db.from("jobs")
      .select("title,description")
      .eq("id", jobId)
      .eq("open", true)
      .maybeSingle()
      .then(
        (r) => setJob(r.data),
        () => setJob(null)
      );
  }, [jobId]);

  const box = useRef(null);
  const widget = useRef(null);
  const token = useRef("");

  useEffect(() => {
    if (!SITE || !job || state === "done") return;
    const draw = () => {
      if (box.current && widget.current === null) {
        widget.current = window.turnstile.render(box.current, {
          sitekey: SITE,
          callback: (t) => {
            token.current = t;
          },
          "expired-callback": () => {
            token.current = "";
          },
        });
      }
    };
    if (window.turnstile) return draw();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.onload = draw;
    s.onerror = () => setError("CAPTCHA gagal dimuat, muat ulang halaman.");
    document.head.append(s);
  }, [job, state === "done"]);

  const submit = async (row) => {
    if (!SITE) return (await db.from("applications").insert(row)).error;
    const r = await fetch("/api/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...row, token: token.current }),
    });
    if (r.ok) return null;
    token.current = "";
    window.turnstile?.reset(widget.current);
    return { message: (await r.json().catch(() => ({}))).error };
  };

  const send = async (e) => {
    e.preventDefault();
    if (
      f.name.trim().length < 2 ||
      !/^\S+@\S+\.\S+$/.test(f.email) ||
      !f.cv_url.startsWith("https://") ||
      !f.consent
    ) {
      return setError(
        "Lengkapi nama, email, link CV (https://), dan centang persetujuan."
      );
    }
    if (SITE && !token.current) return setError("Selesaikan verifikasi CAPTCHA dulu.");
    setError("");
    setState("send");
    const err = await submit({
      ...f,
      name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      job_id: jobId,
    }).catch(() => ({}));
    setState(err ? "" : "done");
    if (err) {
      setError(
        err.code === "23505"
          ? "Email ini sudah melamar posisi ini."
          : err.message || "Gagal mengirim, coba lagi."
      );
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--n-0d0d0d)" }}>
      <CareersNavBar />

      <main
        style={{
          maxWidth: 640,
          margin: "0 auto",
          padding: "2.5rem 1.5rem 4rem",
        }}
      >
        {/* ─── Loading ─── */}
        {job === undefined && (
          <div className="pd-skel" role="status" aria-label="Memuat lowongan" />
        )}

        {/* ─── Job not found / closed ─── */}
        {job === null && (
          <div className="pd-empty" role="alert">
            <AlertTriangle size={28} style={{ color: "var(--warn-fg)" }} />
            <strong style={{ color: "var(--n-f0eae0)" }}>
              Lowongan tidak ditemukan atau sudah ditutup
            </strong>
            <span style={{ color: "var(--n-999)", fontSize: "var(--fs-sm)" }}>
              Mungkin lowongan sudah dihapus atau tidak dipublikasikan.
            </span>
            <a
              href="/"
              style={{
                color: "var(--gold)",
                fontSize: "var(--fs-sm)",
                marginTop: 8,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              <ArrowRight size={14} /> Kembali ke beranda
            </a>
          </div>
        )}

        {/* ─── Success ─── */}
        {job && state === "done" && (
          <div className="pd-empty" role="status">
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: "50%",
                background: "var(--ok-bg)",
                border: "1px solid var(--ok-bd)",
                display: "grid",
                placeItems: "center",
                marginBottom: 8,
              }}
            >
              <Check size={28} style={{ color: "var(--ok-fg)" }} strokeWidth={2.5} />
            </div>
            <strong
              style={{ color: "var(--n-f0eae0)", fontSize: "var(--fs-lg)" }}
            >
              Lamaran berhasil dikirim
            </strong>
            <p
              style={{
                color: "var(--n-aaa)",
                maxWidth: 400,
                margin: 0,
                textAlign: "center",
                fontSize: "var(--fs-sm)",
                lineHeight: 1.6,
              }}
            >
              Terima kasih telah melamar posisi{" "}
              <strong style={{ color: "var(--n-f0eae0)" }}>{job.title}</strong>.
              Tim rekrutmen akan menghubungi lewat email dalam beberapa hari.
            </p>
            <a
              href="/"
              style={{
                color: "var(--gold)",
                fontSize: "var(--fs-sm)",
                marginTop: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                textDecoration: "none",
                padding: "8px 16px",
                borderRadius: 10,
                border: "1px solid var(--gold-border)",
                background: "var(--gold-soft)",
                fontWeight: 600,
              }}
            >
              Kembali ke beranda
            </a>
          </div>
        )}

        {/* ─── Application Form ─── */}
        {job && state !== "done" && (
          <>
            {/* Job Header */}
            <div
              style={{
                marginBottom: "2rem",
                paddingBottom: "1.5rem",
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "var(--gold)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  marginBottom: "0.75rem",
                }}
              >
                <Briefcase size={13} />
                <span>Lowongan Terbuka</span>
              </div>
              <h1
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                  color: "var(--n-f0eae0)",
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  lineHeight: 1.15,
                  margin: "0 0 1rem",
                }}
              >
                {job.title}
              </h1>
              {job.description && (
                <div
                  style={{
                    color: "var(--n-aaa)",
                    fontSize: "var(--fs-md)",
                    lineHeight: 1.7,
                    whiteSpace: "pre-wrap",
                    maxWidth: 600,
                  }}
                >
                  {job.description}
                </div>
              )}
            </div>

            {/* Form */}
            <form onSubmit={send} noValidate>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "var(--gold)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  fontWeight: 600,
                  marginBottom: "1.25rem",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--gold)",
                  }}
                />
                <span>Form Lamaran</span>
              </div>

              <div style={{ display: "grid", gap: "1rem", marginBottom: "1.25rem" }}>
                {/* Name */}
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={labelStyle}>
                    <User size={13} style={{ color: "var(--n-999)" }} />
                    Nama lengkap
                  </span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="mis. Budi Santoso"
                    value={f.name}
                    onChange={(e) => setF({ ...f, name: e.target.value })}
                    style={inputStyle}
                  />
                </label>

                {/* Email */}
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={labelStyle}>
                    <Mail size={13} style={{ color: "var(--n-999)" }} />
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="nama@email.com"
                    value={f.email}
                    onChange={(e) => setF({ ...f, email: e.target.value })}
                    style={inputStyle}
                  />
                </label>

                {/* CV URL */}
                <label style={{ display: "grid", gap: 6 }}>
                  <span style={labelStyle}>
                    <Link2 size={13} style={{ color: "var(--n-999)" }} />
                    Link CV
                  </span>
                  <input
                    type="url"
                    required
                    autoComplete="url"
                    placeholder="https://drive.google.com/… atau LinkedIn"
                    value={f.cv_url}
                    onChange={(e) => setF({ ...f, cv_url: e.target.value })}
                    style={inputStyle}
                  />
                  <span
                    style={{
                      color: "var(--n-888)",
                      fontSize: "var(--fs-xs)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    Harus mulai dengan{" "}
                    <code
                      style={{
                        background: "var(--surface-glass)",
                        padding: "1px 5px",
                        borderRadius: 4,
                        color: "var(--gold)",
                      }}
                    >
                      https://
                    </code>
                  </span>
                </label>
              </div>

              {/* Consent */}
              <label
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "var(--surface-glass)",
                  border: "1px solid var(--border-subtle)",
                  marginBottom: "1rem",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={f.consent}
                  onChange={(e) => setF({ ...f, consent: e.target.checked })}
                  style={{
                    marginTop: 3,
                    accentColor: "var(--gold)",
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    color: "var(--n-ccc)",
                    fontSize: "var(--fs-sm)",
                    lineHeight: 1.5,
                  }}
                >
                  Saya setuju data ini dipakai untuk proses rekrutmen posisi ini.
                </span>
              </label>

              {/* Privacy Details */}
              <details
                style={{
                  marginBottom: "1.5rem",
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "var(--surface-glass)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <summary
                  style={{
                    cursor: "pointer",
                    color: "var(--n-aaa)",
                    fontSize: "var(--fs-sm)",
                    fontWeight: 500,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <ShieldCheck size={14} style={{ color: "var(--gold)" }} />
                  Bagaimana data saya dipakai?
                </summary>
                <p
                  style={{
                    color: "var(--n-999)",
                    fontSize: "var(--fs-xs)",
                    lineHeight: 1.65,
                    marginTop: 10,
                    marginBottom: 0,
                  }}
                >
                  Nama, email, dan link CV hanya dilihat tim rekrutmen untuk
                  memproses lamaran ini. Layanan disimpan di Supabase dan
                  verifikasi anti-bot memakai Cloudflare. Kamu bisa meminta
                  datamu dihapus dengan menghubungi perekrut.
                </p>
              </details>

              {/* Turnstile widget */}
              {SITE && <div ref={box} style={{ marginBottom: "1rem" }} />}

              {/* Error */}
              {error && (
                <p
                  role="alert"
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    color: "var(--err-fg)",
                    background: "var(--err-bg)",
                    border: "1px solid var(--err-bd)",
                    borderRadius: 10,
                    padding: "10px 14px",
                    fontSize: "var(--fs-sm)",
                    marginBottom: "1rem",
                    marginTop: 0,
                  }}
                >
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{error}</span>
                </p>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={state === "send"}
                style={{
                  width: "100%",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  background: "linear-gradient(125deg, #c8a97e, #ebd2aa)",
                  border: "none",
                  color: "#141210",
                  padding: "13px 20px",
                  borderRadius: 12,
                  cursor: state === "send" ? "wait" : "pointer",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.92rem",
                  fontWeight: 700,
                  opacity: state === "send" ? 0.7 : 1,
                  boxShadow: "0 8px 24px rgba(200, 169, 126, 0.28)",
                }}
              >
                {state === "send" ? (
                  <>
                    <Loader2
                      size={16}
                      style={{ animation: "spin 0.9s linear infinite" }}
                    />
                    <span>Mengirim…</span>
                  </>
                ) : (
                  <>
                    <span>Kirim lamaran</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <p
                style={{
                  textAlign: "center",
                  color: "var(--n-888)",
                  fontSize: "var(--fs-xs)",
                  marginTop: "1rem",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Data Anda aman · diproses secara rahasia
              </p>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
