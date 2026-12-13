# MANVASAM — Google Stitch Design Brief

Use this brief together with the attached screenshots of the current MANVASAM prototype. The screenshots are the source of truth for existing page content and product behavior; this document explains the design direction and the parts that should be made clearer and more polished.

## Product

MANVASAM (மண் வாசம், “Scent of Soil”) is a consent-led rural tourism and livelihoods platform for Tamil Nadu. It connects visitors with farming families, rural hosts, local youth coordinators (Mitra), and field administrators. The experience should feel rooted in place and community, trustworthy, calm, and operationally clear—not like a generic travel marketplace or government back-office template.

Design the pages as one coherent product with a shared brand and navigation, while giving each role a layout suited to its work. Keep the existing prototype’s intent and information architecture. Do not invent features, verified statistics, prices, partner claims, or completed bookings.

## Screens to design

Create polished desktop and mobile layouts for these five screens:

1. **Tourist home / discovery (`/`)** — branded editorial hero, pilot-village cards, clear verification state and pending-capacity language, followed by the four-portal directory.
2. **Village detail and visit request (`/villages/[slug]`)** — village identity and heritage summary, readiness and visitor safeguards, experience catalogue, and an easy-to-find visit-request form. Keep preliminary capacity and tariffs explicitly unverified.
3. **Tourist journey (`/account`)** — bookings and their statuses, notifications, and an inviting but useful empty state when there are no bookings.
4. **Mitra workspace (`/mitra`)** — assigned-work overview, assignment list/empty state, and a distinct farmer-decision attribution form. Make clear that Mitra records the farmer’s decision and must not impersonate the farmer.
5. **Farmer & Host workspace (`/farmer`)** — incoming visit requests, pending/all-visit/verified-earnings summary, and clear accept/reject controls that preserve the farmer’s control and consent.
6. **Administration workspace (`/admin`)** — operational summary cards, recent booking activity, open grievances, and a compact platform-status panel. Distinguish field administration from platform super-administration without implying an unbuilt government integration.

The current screenshot may show zero records or empty states; design these as intentional, well-composed states, not as errors. Also show a populated example only where the screenshot provides genuine data. Never invent real visitor names, identities, or settlement amounts.

## Existing visual identity to preserve

- **Palette:** evergreen `#092A20`, forest `#123D2B`, forest soft `#285C3F`, leaf `#79A94A`, sage `#B8C9A6`, warm background `#F6F4E9`, surface `#EDE9D8`, elevated surface `#FFFEF8`, terracotta `#B86D4C`, gold `#C2A56B`, border `#D8D7C5`, foreground `#183126`.
- **Typography:** Playfair Display for editorial headings; Plus Jakarta Sans for interface text. Ensure Tamil and Devanagari fallbacks remain legible.
- **Motifs:** restrained agrarian/nature imagery, seed/leaf/landscape cues, subtle warm textures, and bilingual Tamil/English identity. Keep imagery respectful and documentary in tone; do not romanticize communities.
- **UI language:** rounded cards and controls, clear status badges, quiet borders, generous spacing, readable labels, and strong contrast. Use terracotta/gold as accents, not as substitutes for status text.
- **Shared shell:** MANVASAM wordmark, language options for English / தமிழ் / हिन्दी, role-aware links, account/sign-in controls, and a consistent footer. Portal pages use the evergreen identity banner and a light warm workspace.

## Role-specific hierarchy

- **Tourist:** discover a place, understand what is verified, then make a visit request. Give the village story and practical details priority over account metrics.
- **Mitra:** see assignments and coordination details first; keep the farmer-decision attribution safeguard prominent next to its form.
- **Farmer / Host:** put incoming requests and the farmer’s own decision actions first. Show earnings only as verified data; use an explicit “no settlement data recorded” state otherwise.
- **Administrator:** prioritize current operational counts, review queues, and recent activity. Label real database counts as live registry data and distinguish sandbox payment status from actual payments.

## Interaction, responsive, and accessibility requirements

- Use semantic headings and a clear page-level title. Make primary actions visually distinct and keep secondary navigation quiet.
- Design loading, empty, pending-verification, success, and error states alongside the happy path. Never make an unverified status look approved.
- Provide confirmation/feedback for actions such as submitting a request or accepting/rejecting one. Make destructive or consequential decisions unambiguous.
- On small screens, collapse navigation cleanly, stack cards and forms, keep controls full-width where helpful, and avoid horizontal scrolling. Preserve the same content and role hierarchy as desktop.
- Use accessible contrast, visible keyboard focus, large touch targets, persistent field labels, and text/icons in addition to color for statuses. Respect reduced-motion preferences.
- Allow longer Tamil and Hindi strings without clipping or breaking the layout.

## Ready-to-use Stitch prompt

> Using the attached MANVASAM prototype screenshots as references and the design brief above, create a cohesive responsive design system and polished desktop/mobile screen designs for Tourist Discovery, Village Detail + Visit Request, Tourist Journey, Mitra Workspace, Farmer & Host Workspace, and Administration Workspace. Preserve the existing product meaning, role boundaries, page content, and warm evergreen / Tamil Nadu agrarian visual identity. Improve hierarchy, spacing, responsive behavior, accessibility, status clarity, and empty/loading/error states. Do not invent product capabilities, verified village readiness, prices, partners, booking activity, or real personal data. Treat “pending verification” and zero-record states as genuine, intentional states. Keep the tourist flow welcoming and story-led; keep staff portals focused, practical, and trustworthy. Return reusable components and a consistent design language across all screens.

## Handoff note

Treat Stitch output as a design proposal, not an instruction to replace application code or backend behavior. Keep the current routes, role permissions, database truth, verification wording, and consent safeguards intact when translating approved designs into the prototype.
