

// ─── DATA ────────────────────────────────────────────────────────────────────
export const COMPETENCIES = [
  { id: "analytics", label: "Google Analytics 4", short: "Data Analytics", weight: 0.20, critical: true, color: "#C8A97E", icon: "📊" },
  { id: "paid", label: "Paid Advertising", short: "Paid Ads", weight: 0.20, critical: true, color: "#E8835A", icon: "💰" },
  { id: "seo", label: "SEO Strategy & Content", short: "SEO", weight: 0.12, critical: false, color: "#7EB5A6", icon: "🔍" },
  { id: "copy", label: "Strategic Copywriting", short: "Copywriting", weight: 0.15, critical: false, color: "#9B8EC4", icon: "✍️" },
  { id: "abtesting", label: "A/B Testing & CRO", short: "A/B Testing", weight: 0.10, critical: false, color: "#6BAED6", icon: "🧪" },
  { id: "email", label: "Email Marketing Automation", short: "Email Mktg", weight: 0.10, critical: false, color: "#74C476", icon: "📧" },
  { id: "social", label: "Social Media Strategy", short: "Social Media", weight: 0.08, critical: false, color: "#F4A460", icon: "📱" },
  { id: "pm", label: "Marketing Project Mgmt", short: "Project Mgmt", weight: 0.05, critical: false, color: "#BC8F8F", icon: "📋" },
];

export const FUNNEL_DATA = [
  { stage: "Applications", traditional: 150, optimized: 100, day_trad: 14, day_opt: 14 },
  { stage: "Resume Screen", traditional: 30, optimized: 40, day_trad: 17, day_opt: 17 },
  { stage: "Skills Assessment", traditional: 15, optimized: 20, day_trad: 21, day_opt: 18 },
  { stage: "Phone Screen", traditional: 8, optimized: 10, day_trad: 24, day_opt: 21 },
  { stage: "Team Interview", traditional: 4, optimized: 5, day_trad: 28, day_opt: 24 },
  { stage: "Final Round", traditional: 2, optimized: 2, day_trad: 35, day_opt: 27 },
  { stage: "Offer Extended", traditional: 1, optimized: 1, day_trad: 45, day_opt: 30 },
];

export const SALARY_DATA = {
  idr: { entry: [6, 8, 10], mid: [9, 12, 16], senior: [15, 20, 28] },
  usd: { entry: [42, 50, 58], mid: [55, 68, 82], senior: [75, 92, 112] },
  pulse: { idr: [13.75, 18.75], usd: [10.5, 14.5] }
};

export const ONBOARDING_WEEKS = [
  {
    week: "Week 1", theme: "Getting Your Bearings", color: "#C8A97E",
    items: ["Coffee with manager", "IT setup & accounts", "Meet team members", "Review brand guidelines", "Analytics deep dive", "First 3 social posts"]
  },
  {
    week: "Week 2", theme: "Starting to Contribute", color: "#E8835A",
    items: ["Take over daily social", "All-hands meeting", "Setup first ad campaign", "Meet product team", "Email campaign analysis presentation"]
  },
  {
    week: "Week 3", theme: "Finding Your Rhythm", color: "#7EB5A6",
    items: ["Run first marketing standup", "Launch first email campaign", "Propose one strategy improvement", "Attend client call", "Content planning participation"]
  },
  {
    week: "Week 4", theme: "Full Speed Ahead", color: "#9B8EC4",
    items: ["Own all social media", "Present campaign results", "Lead one full project", "30-day check-in with manager & HR"]
  },
  {
    week: "Month 2-3", theme: "Expanding Impact", color: "#6BAED6",
    items: ["Major campaign end-to-end", "Budget planning participation", "Process improvement implementation", "Mentor new members", "60-day review", "90-day comprehensive review"]
  },
];

export const DI_METRICS = [
  { label: "Gender Diversity (Female%)", current: 43, target: 40, status: "exceeded" },
  { label: "Bootcamp / Alt-Education Hires", current: 28, target: 20, status: "exceeded" },
  { label: "Geographic – APAC", current: 38, target: 30, status: "exceeded" },
  { label: "Geographic – Americas", current: 25, target: 25, status: "met" },
  { label: "Geographic – Europe", current: 22, target: 25, status: "progress" },
  { label: "Geographic – MENA", current: 15, target: 20, status: "needs-work" },
  { label: "Diverse Final Candidate Pool", current: 40, target: 40, status: "met" },
  { label: "Blind Screening Adoption", current: 100, target: 100, status: "exceeded" },
];
