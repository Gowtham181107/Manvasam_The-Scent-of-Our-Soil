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
  farmer: {
    nav: {
      dashboard: "Dashboard",
      knowledge: "Knowledge",
      experiences: "Experiences",
      availability: "Availability",
      requests: "Requests",
      earnings: "Earnings",
    },
    dashboard: {
      title: "Farmer & Host Workspace",
      subtitle:
        "You keep control of your calendar, your visitor limits and what knowledge is shared.",
      profileHeading: "Your custodian profile",
      profileMissing:
        "Your farmer profile is not created yet. A MANVASAM field officer completes this with you during onboarding.",
      village: "Village",
      verification: "Verification",
      capacity: "Visitors per session",
      accepting: "Accepting bookings",
      acceptingYes: "Yes",
      acceptingNo: "Paused by you",
      incomingRequests: "Requests awaiting your decision",
      knowledgeEntries: "Knowledge entries",
      activeExperiences: "Live experiences",
      upcomingStays: "Upcoming confirmed stays",
    },
    knowledge: {
      title: "Agricultural knowledge",
      subtitle:
        "Record what you are willing to share. Nothing is published until you record consent and an administrator verifies it.",
      newEntry: "Add a knowledge entry",
      titleField: "Title",
      summaryField: "What the knowledge is",
      bodyField: "Details (optional)",
      permissionLevel: "Who may see it",
      attribution: "Credited to",
      attributionRole: "Their role (optional)",
      attributionConsent: "The custodian agrees to be named",
      photography: "Photography allowed",
      recording: "Audio or video recording allowed",
      consentAgreement: "Consent agreement",
      consentRequired:
        "Public levels need a recorded consent agreement. Restricted levels can be saved without one.",
      save: "Save entry",
      withdraw: "Withdraw",
      withdrawReason: "Reason for withdrawal",
      empty: "No knowledge entries yet.",
      pendingNote: "Awaiting administrator verification. Not visible to tourists.",
      saved: "Knowledge entry saved.",
      withdrawn: "Entry withdrawn and unpublished.",
      levelPublic: "Public, with attribution",
      levelAttributed: "Public, attribution always shown",
      levelOnRequest: "Shared on request after booking",
      levelRestricted: "Restricted to me and administrators",
      levelSacred: "Sacred or private — never recorded",
    },
    experiences: {
      title: "Experiences",
      subtitle:
        "Submit what a visitor would actually do with you. Prices stay blank until the field officer verifies them with you.",
      newExperience: "Submit an experience",
      nameField: "Experience title",
      category: "Category",
      duration: "Duration in hours",
      maxParticipants: "Maximum participants",
      description: "What the visitor will do",
      save: "Submit for verification",
      empty: "No experiences submitted yet.",
      pendingNote: "Pending verification. Not shown as a verified listing.",
      active: "Live",
      paused: "Paused",
    },
    availability: {
      title: "Availability and capacity",
      subtitle:
        "Block dates you cannot host and set the most visitors you will take in one session.",
      capacityLabel: "Maximum visitors per session",
      acceptingLabel: "Accept new booking requests",
      saveCapacity: "Save settings",
      blockDate: "Block a date",
      reason: "Reason (optional)",
      block: "Block this date",
      unblock: "Reopen",
      empty: "No blocked dates in the next 90 days.",
      note: "Blocked dates refuse new requests automatically. Existing confirmed stays are not affected.",
      saved: "Availability updated.",
    },
    requests: {
      title: "Incoming requests",
      subtitle:
        "A request only reaches you after capacity has been checked. Accept or decline it yourself.",
      empty: "No requests are waiting for your decision.",
      accept: "Accept",
      reject: "Decline",
      decisionNote: "Note to the visitor (optional)",
      visitors: "visitors",
      dates: "Dates",
      language: "Language support requested",
      earnings: "Your share, once confirmed",
      pending: "Awaiting your decision",
    },
    earnings: {
      title: "Earnings",
      subtitle:
        "Every amount comes from the booking record. MANVASAM does not recalculate your share in the browser.",
      total: "Total recorded",
      pendingTotal: "Awaiting completion",
      settledTotal: "Completed or settled",
      perBooking: "Per booking",
      empty: "No bookings yet.",
      balanced: "The breakdown adds up to the booking total.",
      unbalanced: "This breakdown does not add up. Report it to MANVASAM before paying out.",
      yourShare: "Your share",
    },
  },
} as const;

type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>;
};

export type TranslationDictionary = DeepStringify<typeof enDictionary>;
