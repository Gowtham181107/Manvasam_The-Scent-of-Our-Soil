-- ============================================================================
-- MANVASAM (மண் வாசம்) - Phase 1 Seed Data
-- Seeds canonical roles, permissions, and the 3 preliminary pilot villages.
-- All unverified capacities, operational details, and partner profiles remain
-- NULL / pending_verification. Zero fabricated pricing or personal data.
-- ============================================================================

INSERT INTO public.roles (code, name, description, portal_path, requires_admin_approval)
VALUES
  ('tourist', 'Tourist / Traveller', 'Discovers verified villages, books experiences, and tracks itineraries.', '/', false),
  ('mitra', 'MANVASAM Mitra', 'Local youth coordinator supporting translation, farmer coordination, and visit execution.', '/mitra', true),
  ('farmer', 'Farmer / Knowledge Custodian', 'Primary agricultural experience host retaining control over dates, capacity, and sensitive knowledge.', '/farmer', true),
  ('host', 'Rural Accommodation Host', 'Provides verified homestay, farm stay, hotel, or guesthouse accommodation.', '/farmer', true),
  ('field_admin', 'Government / Field Administrator', 'Conducts village readiness assessments, verifies profiles, and oversees grievances and capacity.', '/admin', true),
  ('super_admin', 'Platform Super Administrator', 'Manages platform roles, village registry configuration, technical settings, and full audit trails.', '/admin', true)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  portal_path = EXCLUDED.portal_path,
  requires_admin_approval = EXCLUDED.requires_admin_approval;

INSERT INTO public.permissions (code, resource, action, description)
VALUES
  ('village:view_public', 'villages', 'read', 'View published pilot and verified village profiles'),
  ('village:create', 'villages', 'create', 'Create new village registry records'),
  ('village:assess_readiness', 'villages', 'update_readiness', 'Update village readiness assessments and verification status'),
  ('farmer:manage_own', 'farmer_profiles', 'manage_own', 'Manage own farmer participation rules, capacity, and calendar'),
  ('farmer:verify', 'farmer_profiles', 'verify', 'Approve or suspend farmer onboarding applications'),
  ('host:manage_own', 'host_profiles', 'manage_own', 'Manage own rural accommodation profile'),
  ('host:verify', 'host_profiles', 'verify', 'Verify rural accommodation listings before publication'),
  ('mitra:manage_own', 'mitra_profiles', 'manage_own', 'Manage own Mitra availability and assigned tasks'),
  ('mitra:verify', 'mitra_profiles', 'verify', 'Approve Mitra applications and assignments'),
  ('user:manage_roles', 'user_roles', 'manage', 'Assign or revoke administrative and operational roles'),
  ('audit:read_operational', 'audit_logs', 'read_operational', 'Read operational audit records'),
  ('audit:read_all', 'audit_logs', 'read_all', 'Read full platform security and configuration audit logs'),
  ('platform:configure', 'platform', 'configure', 'Configure platform-wide rules and technical parameters')
ON CONFLICT (code) DO NOTHING;

-- Map permissions to roles
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON (
  (r.code = 'tourist' AND p.code IN ('village:view_public'))
  OR (r.code = 'mitra' AND p.code IN ('village:view_public', 'mitra:manage_own'))
  OR (r.code = 'farmer' AND p.code IN ('village:view_public', 'farmer:manage_own'))
  OR (r.code = 'host' AND p.code IN ('village:view_public', 'host:manage_own'))
  OR (r.code = 'field_admin' AND p.code IN (
    'village:view_public',
    'village:assess_readiness',
    'farmer:verify',
    'host:verify',
    'mitra:verify',
    'audit:read_operational'
  ))
  OR (r.code = 'super_admin')
)
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Preliminary Pilot Villages (Marked pending_verification; no fabricated capacity or prices)
INSERT INTO public.villages (
  village_code,
  slug,
  name_en,
  name_ta,
  name_hi,
  district,
  state,
  region_classification,
  latitude,
  longitude,
  tagline_en,
  tagline_ta,
  tagline_hi,
  heritage_summary_en,
  heritage_summary_ta,
  heritage_summary_hi,
  agricultural_uniqueness_en,
  traditional_crops,
  traditional_crafts,
  supported_languages,
  visitor_guidelines,
  sustainability_restrictions,
  daily_visitor_capacity,
  seasonal_availability_note,
  is_pilot,
  is_published,
  verification_status,
  readiness_notes
)
VALUES
  (
    'TN-KLR-01',
    'kalrayan-hills',
    'Kalrayan Hills',
    'கல்வராயன் மலை',
    'कलरायन पहाड़ियाँ',
    'Kallakurichi / Salem Border',
    'Tamil Nadu',
    'Eastern Ghats Hill Agro-Ecology',
    11.833300,
    78.666700,
    'Living Indigenous Agricultural Knowledge Hub',
    'வாழும் பூர்வீக வேளாண் அறிவு மையம்',
    'जीवंत स्वदेशी कृषि ज्ञान केंद्र',
    'Preliminary pilot cluster in the Eastern Ghats recognised for indigenous hill farming systems, community seed stewardship, and forest-edge ecological stewardship.',
    'கிழக்குத் தொடர்ச்சி மலையில் பூர்வீக மலை வேளாண்மை, விதைப் பாதுகாப்பு மற்றும் வனச் சூழலியல் அறிவைப் பாதுகாக்கும் முன்னோடித் தொகுப்பு.',
    'पूर्वी घाट में स्वदेशी पहाड़ी कृषि प्रणाली, सामुदायिक बीज संरक्षण और वन-समीप पारिस्थितिकी के लिए प्रसिद्ध प्रारंभिक पायलट क्षेत्र।',
    'Slope-adapted rainfed cultivation, community seed exchange traditions, and biodiverse hill-forest agro-ecosystems awaiting formal baseline field cataloguing.',
    ARRAY['Hill millets (pending crop inventory)', 'Indigenous upland pulses (pending verification)', 'Forest-edge botanical crops (pending verification)'],
    ARRAY['Traditional bamboo & reed utility craft (pending artisan verification)', 'Indigenous culinary heritage (pending verification)'],
    ARRAY['ta', 'en'],
    ARRAY[
      'Obtain explicit host and community consent prior to photography or recording of agricultural knowledge.',
      'Follow Mitra-guided trails and respect sacred groves and forest boundary regulations.'
    ],
    ARRAY[
      'Zero single-use plastics within hill settlements and farm plots.',
      'Strict cap on group sizes to be enforced once daily carrying capacity is field-verified.'
    ],
    NULL,
    'Pending seasonal monsoon and harvest window confirmation by Field Administrator.',
    true,
    true,
    'pending_verification',
    'Preliminary pilot record. Daily visitor capacity, verified hosts, Mitra roster, and exact experience pricing remain pending field readiness assessment.'
  ),
  (
    'TN-STH-01',
    'sitheri-hills',
    'Sitheri Hills',
    'சித்தேரி மலை',
    'सिथेरी पहाड़ियाँ',
    'Dharmapuri',
    'Tamil Nadu',
    'Eastern Ghats Millet & Forest Corridor',
    11.901200,
    78.514500,
    'Millet Heritage and Forest-Living Experience',
    'சிறுதானிய பாரம்பரியம் மற்றும் வன-வாழ்வியல் அனுபவம்',
    'मिलेट विरासत और वन-जीवन अनुभव',
    'Preliminary pilot settlement highlighting minor millet biodiversity, traditional grain processing, and harmonious forest-living customs.',
    'சிறுதானியப் பல்லுயிர், பாரம்பரிய தானியப் பதப்படுத்துதல் மற்றும் வனத்துடன் இணைந்த வாழ்வியலை வெளிப்படுத்தும் முன்னோடி கிராமம்.',
    'लघु श्रीअन्न (मिलेट) जैव-विविधता, पारंपरिक अनाज प्रसंस्करण और वन-सहजीवन परंपराओं को दर्शाने वाला प्रारंभिक पायलट क्षेत्र।',
    'Rainfed small-millet landscapes, traditional stone-milling practices, and seasonal forest-fringe foraging traditions documented only with community consent.',
    ARRAY['Minor millets (Thinai, Samai, Varagu — pending local cultivar verification)', 'Traditional oilseeds & legumes (pending verification)'],
    ARRAY['Traditional grain-storage & basketry practices (pending verification)', 'Heritage millet culinary workshops (pending verification)'],
    ARRAY['ta', 'en'],
    ARRAY[
      'Respect quiet hours in forest-fringe hamlets and never enter non-designated forest zones.',
      'Do not collect seeds or botanical specimens without formal host permission and documentation protocol.'
    ],
    ARRAY[
      'Carrying capacity and vehicle movement restrictions pending Dharmapuri field assessment.',
      'Sensitive ecological knowledge remains community-restricted unless explicitly cleared.'
    ],
    NULL,
    'Pending millet sowing/harvest calendar verification with participating farmer custodians.',
    true,
    true,
    'pending_verification',
    'Preliminary pilot record. Capacities, homestay inspections, and Mitra assignments are pending verification.'
  ),
  (
    'TN-RGN-01',
    'raghunathapuram',
    'Raghunathapuram',
    'ரகுநாதபுரம்',
    'रघुनाथपुरम',
    'Tamil Nadu (District boundary pending final pilot mapping)',
    'Tamil Nadu',
    'Traditional Paddy & Wetland Heritage Cluster',
    NULL,
    NULL,
    'Heritage Rice Conservation Village',
    'பாரம்பரிய நெல் பாதுகாப்பு கிராமம்',
    'विरासत धान संरक्षण गाँव',
    'Preliminary pilot village focused on conserving indigenous Tamil Nadu paddy landraces, traditional water-sharing knowledge, and seed-saving communities.',
    'தமிழ்நாட்டின் பாரம்பரிய நெல் ரகங்கள், நீர் மேலாண்மை அறிவு மற்றும் விதை சேமிப்பு சமூகத்தைப் பாதுகாக்கும் முன்னோடி கிராமம்.',
    'तमिलनाडु की देसी धान किस्मों, पारंपरिक जल-प्रबंधन और सामुदायिक बीज संरक्षण पर केंद्रित प्रारंभिक पायलट गाँव।',
    'Living conservation of traditional rice varieties, organic soil fertility stewardship, and wetland-linked agricultural calendars awaiting verified plot onboarding.',
    ARRAY['Heritage Tamil Nadu rice landraces (pending certified seed registry)', 'Wetland-rotation pulses (pending verification)'],
    ARRAY['Traditional seed-banking & paddy-straw crafts (pending verification)', 'Heritage rice culinary sessions (pending verification)'],
    ARRAY['ta', 'en'],
    ARRAY[
      'Observe bund-walking and paddy-field etiquette guided by the host farmer.',
      'Respect community water channels and seasonal transplanting schedules.'
    ],
    ARRAY[
      'Exact GPS boundaries, daily capacity, and accommodation partnerships remain pending field verification.',
      'No commercial seed transfer or unconsented replication of farmer practices.'
    ],
    NULL,
    'Pending Samba / Kuruvai cropping calendar confirmation by village hosts.',
    true,
    true,
    'pending_verification',
    'Preliminary pilot record. Exact district block coordinates, verified host list, and daily visitor cap are pending Field Administrator review.'
  )
ON CONFLICT (village_code) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_ta = EXCLUDED.name_ta,
  name_hi = EXCLUDED.name_hi,
  tagline_en = EXCLUDED.tagline_en,
  tagline_ta = EXCLUDED.tagline_ta,
  tagline_hi = EXCLUDED.tagline_hi,
  heritage_summary_en = EXCLUDED.heritage_summary_en,
  agricultural_uniqueness_en = EXCLUDED.agricultural_uniqueness_en,
  traditional_crops = EXCLUDED.traditional_crops,
  traditional_crafts = EXCLUDED.traditional_crafts,
  visitor_guidelines = EXCLUDED.visitor_guidelines,
  sustainability_restrictions = EXCLUDED.sustainability_restrictions,
  readiness_notes = EXCLUDED.readiness_notes;

-- ----------------------------------------------------------------------------
-- Phase 2 role grants (migration 202612140001)
-- Role → permission data lives here, matching Phase 1's convention.
-- Idempotent: safe to re-run.
-- ----------------------------------------------------------------------------
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON (
  (r.code = 'tourist' AND p.code IN ('booking:create_own'))
  OR (r.code = 'farmer' AND p.code IN ('knowledge:manage_own', 'booking:decide_as_host'))
  OR (r.code = 'host' AND p.code IN ('knowledge:manage_own', 'booking:decide_as_host'))
  OR (r.code = 'mitra' AND p.code IN ('impact:read'))
  OR (r.code = 'field_admin' AND p.code IN (
    'knowledge:moderate',
    'booking:assign_mitra',
    'booking:oversee',
    'grievance:manage',
    'impact:read'
  ))
  OR (r.code = 'super_admin')
)
ON CONFLICT (role_id, permission_id) DO NOTHING;
