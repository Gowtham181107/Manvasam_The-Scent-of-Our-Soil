export const enDictionary = {
  brand: {
    name: "MANVASAM",
    tamilName: "மண் வாசம்",
    meaning: "Scent of Soil",
    tagline: "Let rural heritage grow, travel and live.",
    subtitle: "Tamil Nadu Heritage, Unified Livelihoods & Immersive Rural Tourism",
    phaseBadge: "Phase 1 · Architecture & Foundation",
  },
  nav: {
    home: "Home",
    villages: "Pilot Villages",
    portals: "Portals",
    touristPortal: "Tourist Portal",
    mitraPortal: "MANVASAM Mitra",
    farmerPortal: "Farmer & Host",
    adminPortal: "Administration",
    signIn: "Sign in",
    register: "Register",
    signOut: "Sign out",
    languageLabel: "Language",
  },
  hero: {
    eyebrow: "Government-Enabled · Community-Centred Ecosystem",
    title: "Where living soil, ancestral seed wisdom, and dignified livelihoods meet.",
    description:
      "MANVASAM connects discerning travellers with Tamil Nadu's farming families, local youth Mitras, rural homestays, and field administrators on a consent-led, transparent platform.",
    exploreVillages: "Explore Pilot Villages",
    portalDirectory: "View Portal Architecture",
    verifiedNote:
      "Preliminary pilot figures, capacities, and partner details remain marked pending verification until formal field readiness approval.",
  },
  home: {
    pillarsTitle: "Four Interconnected Portals, One Central Ledger",
    pillarsSubtitle:
      "Every booking, Mitra assignment, farmer consent, and milestone settlement is linked by unique identifiers and protected by PostgreSQL Row Level Security.",
    villagesTitle: "Preliminary Pilot Villages",
    villagesSubtitle:
      "Three distinct agro-ecological landscapes across Tamil Nadu selected for baseline heritage documentation and community readiness assessment.",
    foundationTitle: "Phase 1 Foundation Status",
    foundationSubtitle:
      "Core security, multilingual architecture, and database governance implemented before portal workflows expand in Phases 2–6.",
    viewVillage: "Inspect Village Registry",
    openPortal: "Open Portal Shell",
  },
  villages: {
    districtLabel: "District",
    codeLabel: "Village Code",
    capacityLabel: "Daily Visitor Capacity",
    capacityPending: "Pending field readiness verification",
    cropsLabel: "Traditional Crops & Seeds",
    craftsLabel: "Heritage & Crafts",
    languagesLabel: "Supported Languages",
    guidelinesLabel: "Visitor Guidelines",
    restrictionsLabel: "Sustainability & Cultural Safeguards",
    uniquenessLabel: "Agricultural & Ecological Uniqueness",
    readinessLabel: "Field Readiness Note",
    backToHome: "Back to MANVASAM Home",
    verificationBadge: {
      pending_verification: "Pending Verification",
      under_review: "Under Field Review",
      verified: "Field Verified",
      rejected: "Not Approved",
      suspended: "Temporarily Suspended",
    },
    pilotTag: "Preliminary Pilot",
    phase2Notice:
      "Experience booking, homestay reservations, and micro-circuit routing for this village open in Phase 2 after host & capacity verification.",
  },
  portals: {
    tourist: {
      title: "Tourist Portal",
      roleLabel: "Traveller Discovery & Bookings",
      summary:
        "Discover pilot villages, heritage experiences, verified rural stays, and curated micro-circuits with transparent milestone pricing.",
      status: "Phase 1 Discovery Shell Ready · Booking Engine in Phase 2",
    },
    mitra: {
      title: "MANVASAM Mitra Portal",
      roleLabel: "Local Youth Coordinators",
      summary:
        "Mobile-first task workspace for bilingual translation, farmer coordination, transport logistics, and farmer-assisted responses.",
      status: "Protected Role Shell Ready · Task Workflows in Phase 3",
    },
    farmer: {
      title: "Farmer & Host Portal",
      roleLabel: "Agricultural & Accommodation Custodians",
      summary:
        "Accessible bilingual interface where farmers retain full control over capacity, blocked dates, photography rules, and sensitive knowledge.",
      status: "Protected Role Shell Ready · Onboarding & Controls in Phase 3",
    },
    admin: {
      title: "Administration Portal",
      roleLabel: "Super Admin & Government / Field Admin",
      summary:
        "Operational command centre separating platform super-administration from government field readiness, verification, and grievance oversight.",
      status: "Dual-Admin RBAC Ready · Verification Console in Phase 4",
    },
  },
  auth: {
    loginTitle: "Sign in to MANVASAM",
    loginSubtitle: "Access your role-authorised workspace across Tamil Nadu's rural tourism ecosystem.",
    registerTitle: "Join the MANVASAM Ecosystem",
    registerSubtitle:
      "Tourists activate immediately. Farmer, Host, and Mitra registrations enter pending verification until approved by an authorised Field Administrator.",
    emailLabel: "Email address",
    passwordLabel: "Password",
    fullNameLabel: "Full name",
    phoneCountryLabel: "Country code",
    phoneNumberLabel: "Mobile number",
    roleLabel: "Intended participation role",
    consentLabel:
      "I consent to MANVASAM processing my registration data strictly for platform coordination and consent-based rural tourism governance.",
    submitSignIn: "Sign in",
    submitRegister: "Create account",
    noAccount: "New to MANVASAM?",
    hasAccount: "Already registered?",
    pendingApprovalTitle: "Account Pending Field Verification",
    pendingApprovalBody:
      "Your profile has been recorded safely, but Farmer, Host, and Mitra accounts cannot publish listings or accept bookings until an authorised administrator completes readiness verification.",
    demoNotice:
      "Authentication uses Supabase Auth with HTTP-only session cookies. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to test live sign-in.",
    roles: {
      tourist: "Tourist / Traveller",
      mitra: "MANVASAM Mitra (Local Youth)",
      farmer: "Farmer / Knowledge Custodian",
      host: "Rural Accommodation Host",
      field_admin: "Government / Field Administrator",
      super_admin: "Platform Super Administrator",
    },
  },
  status: {
    supabaseConnected: "Supabase Configured",
    supabaseUnconfigured: "Supabase Env Pending",
    rbacEnforced: "PostgreSQL RLS + Server Guards Active",
    unauthenticated: "Guest Session",
    authenticatedAs: "Signed in as",
    accountStatus: "Account Status",
    active: "Active",
    pending_approval: "Pending Approval",
    suspended: "Suspended",
    deactivated: "Deactivated",
  },
  footer: {
    mission:
      "Preserving Tamil Nadu's living agricultural heritage through consent-based documentation, direct community livelihoods, and dignified youth employment.",
    governanceNote:
      "No unverified capacities, pricing claims, or raw identity documents are published. Built with strict privacy minimisation.",
    copyright: "MANVASAM · மண் வாசம் · Rural Heritage Ecosystem",
  },
} as const;

type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>;
};

export type TranslationDictionary = DeepStringify<typeof enDictionary>;
