-- ============================================================================
-- MANVASAM (மண் வாசம்) - Phase 2 Preliminary Catalog & Policy Seed
-- Preserves all Phase 1 pilot villages and roles.
-- Marks all unverified prices, capacities, and partner details as pending verification.
-- ============================================================================

-- Default configurable payment milestone policy (30% before / 30% during / 40% after)
INSERT INTO public.platform_payment_policies (
  id,
  village_id,
  before_visit_pct,
  during_visit_pct,
  after_visit_pct,
  platform_fee_pct,
  is_active,
  notes
)
SELECT
  '11111111-1111-4111-8111-111111111101'::uuid,
  NULL,
  30.00,
  30.00,
  40.00,
  8.00,
  true,
  'Proposed configurable milestone schedule (30% before / 30% during / 40% after). Sandbox only until licensed settlement provider onboarding.'
WHERE NOT EXISTS (
  SELECT 1 FROM public.platform_payment_policies WHERE village_id IS NULL AND is_active = true
);

-- Preliminary pilot experiences across the 3 villages (prices NULL / pending verification)
INSERT INTO public.village_experiences (
  village_id,
  slug,
  title_en,
  title_ta,
  title_hi,
  category,
  description_en,
  duration_hours,
  max_participants,
  price_per_person_inr,
  is_price_verified,
  photography_allowed,
  requires_mitra_translation,
  seasonal_notes,
  image_url,
  verification_status,
  is_active
)
SELECT
  v.id,
  x.slug,
  x.title_en,
  x.title_ta,
  x.title_hi,
  x.category::public.experience_category,
  x.description_en,
  x.duration_hours,
  -- Every seeded row leaves max_participants NULL, so the VALUES column is
  -- typed as text; cast it explicitly or the insert fails.
  x.max_participants::integer,
  NULL,
  false,
  x.photography_allowed,
  x.requires_mitra_translation,
  x.seasonal_notes,
  x.image_url,
  'pending_verification'::public.verification_status,
  true
FROM (
  VALUES
    (
      'kalrayan-hills',
      'kalrayan-indigenous-seed-walk',
      'Indigenous Hill Seed & Slope Farming Walk',
      'பூர்வீக மலை விதை மற்றும் சாய்வு வேளாண் நடை',
      'स्वदेशी पहाड़ी बीज एवं ढलान कृषि भ्रमण',
      'seed_crop_knowledge',
      'Guided walk with hill-farming custodians introducing rainfed slope cultivation, community seed preservation, and forest-edge ecology. Exact group size and tariff pending field readiness verification.',
      3.5,
      NULL,
      false,
      true,
      'Pending monsoon & harvest window confirmation.',
      '/images/kalrayan-hills.png'
    ),
    (
      'kalrayan-hills',
      'kalrayan-bamboo-craft-circle',
      'Traditional Bamboo & Reed Craft Circle',
      'பாரம்பரிய மூங்கில் மற்றும் நாணல் கைவினைப் பயிற்சி',
      'पारंपरिक बांस और नरकट शिल्प कार्यशाला',
      'traditional_craft',
      'Hands-on cultural session observing bamboo and reed utility weaving traditions alongside community elders. Artisan tariff pending verification.',
      2.5,
      NULL,
      false,
      true,
      'Available year-round subject to artisan schedule.',
      '/images/rural-craft.png'
    ),
    (
      'sitheri-hills',
      'sitheri-millet-biodiversity-immersive',
      'Minor Millet Heritage & Stone-Milling Experience',
      'சிறுதானிய பாரம்பரியம் மற்றும் கல் அரைப்பு அனுபவம்',
      'लघु मिलेट विरासत और पारंपरिक प्रसंस्करण अनुभव',
      'millet_food_workshop',
      'Explore Thinai, Samai, and Varagu cultivation plots on forest-edge slopes followed by traditional grain cleaning and culinary preparation.',
      4.0,
      NULL,
      false,
      true,
      'Aligned with post-harvest millet season (pending calendar verification).',
      '/images/sitheri-hills.png'
    ),
    (
      'sitheri-hills',
      'sitheri-forest-fringe-ecology-trail',
      'Forest-Living & Agro-Ecological Trail',
      'வன-வாழ்வியல் மற்றும் வேளாண் சூழலியல் பாதை',
      'वन-जीवन एवं कृषि-पारिस्थितिक पगडंडी',
      'ecological_nature',
      'Slow nature trail along village boundaries highlighting sustainable foraging norms, watershed conservation, and forest-community stewardship.',
      3.0,
      NULL,
      false,
      true,
      'Restricted during heavy monsoon weeks.',
      '/images/sitheri-hills.png'
    ),
    (
      'raghunathapuram',
      'raghunathapuram-heritage-paddy-conservation',
      'Heritage Rice Landrace & Water-Sharing Walk',
      'பாரம்பரிய நெல் ரகங்கள் மற்றும் நீர் பகிர்வு நடை',
      'विरासत धान किस्में और जल-साझाकरण भ्रमण',
      'agricultural_learning',
      'Learn how village seed-savers conserve native Tamil Nadu paddy varieties, organic soil fertility, and traditional bund irrigation.',
      3.5,
      NULL,
      false,
      true,
      'Best experienced during Samba and Kuruvai cultivation windows.',
      '/images/raghunathapuram.png'
    ),
    (
      'raghunathapuram',
      'raghunathapuram-village-kitchen-folklore',
      'Heirloom Rice Culinary & Seed-Bank Gathering',
      'பாரம்பரிய அரிசி சமையல் மற்றும் விதை வங்கி சந்திப்பு',
      'देसी धान पाककला और बीज बैंक संवाद',
      'culinary_cultural',
      'Community meal preparation using heirloom rice varieties paired with oral agricultural folklore and seed-exchange stories.',
      3.0,
      NULL,
      false,
      true,
      'Subject to host family availability.',
      '/images/millet-cuisine.png'
    )
) AS x(
  village_slug,
  slug,
  title_en,
  title_ta,
  title_hi,
  category,
  description_en,
  duration_hours,
  max_participants,
  photography_allowed,
  requires_mitra_translation,
  seasonal_notes,
  image_url
)
JOIN public.villages v ON v.slug = x.village_slug
ON CONFLICT (slug) DO NOTHING;

-- Preliminary Rural Accommodation Previews (pending host & safety inspection)
INSERT INTO public.accommodations (
  village_id,
  slug,
  name,
  accommodation_type,
  description,
  max_guests,
  nightly_rate_inr,
  is_price_verified,
  amenities,
  image_url,
  verification_status,
  is_active
)
SELECT
  v.id,
  x.slug,
  x.name,
  x.accommodation_type::public.accommodation_type,
  x.description,
  NULL,
  NULL,
  false,
  x.amenities,
  x.image_url,
  'pending_verification'::public.verification_status,
  true
FROM (
  VALUES
    (
      'kalrayan-hills',
      'kalrayan-thinnai-homestay-preview',
      'Kalrayan Courtyard Homestay (Pilot Preview)',
      'homestay',
      'Traditional lime-plastered hill home with shaded thinnai verandah. Safety, room count, and tariff remain pending field verification.',
      ARRAY['Home-cooked local meals (optional)', 'Shaded courtyard', 'Mitra coordination'],
      '/images/tamil-homestay.png'
    ),
    (
      'sitheri-hills',
      'sitheri-millet-farmstay-preview',
      'Sitheri Forest-Edge Farm Stay (Pilot Preview)',
      'farm_stay',
      'Quiet rural farm stay overlooking small-millet terraces. Exact guest capacity and tariff pending Field Administrator readiness sign-off.',
      ARRAY['Farm-to-table millet kitchen', 'Quiet forest-fringe setting', 'Drinking water'],
      '/images/tamil-homestay.png'
    ),
    (
      'raghunathapuram',
      'raghunathapuram-paddy-guesthouse-preview',
      'Raghunathapuram Village Guesthouse (Pilot Preview)',
      'guesthouse',
      'Community-linked rural stay near heritage paddy fields. Inspection, capacity limits, and nightly rate pending verification.',
      ARRAY['Courtyard dining', 'Cycle-friendly village lanes', 'Host family support'],
      '/images/tamil-homestay.png'
    )
) AS x(village_slug, slug, name, accommodation_type, description, amenities, image_url)
JOIN public.villages v ON v.slug = x.village_slug
ON CONFLICT (slug) DO NOTHING;

-- Preliminary Local Food Offerings
INSERT INTO public.food_offerings (
  village_id,
  name,
  meal_type,
  dietary_tags,
  description,
  price_per_person_inr,
  is_price_verified,
  image_url,
  verification_status,
  is_active
)
SELECT
  v.id,
  x.name,
  x.meal_type,
  x.dietary_tags,
  x.description,
  NULL,
  false,
  '/images/millet-cuisine.png',
  'pending_verification'::public.verification_status,
  true
FROM (
  VALUES
    ('kalrayan-hills', 'Hill Millet & Forest Greens Banana-Leaf Lunch', 'lunch', ARRAY['vegetarian', 'millet-based', 'local-harvest'], 'Traditional afternoon meal cooked by host families using seasonal hill produce. Tariff pending verification.'),
    ('sitheri-hills', 'Thinai & Samai Heritage Harvest Supper', 'dinner', ARRAY['vegetarian', 'gluten-free-option', 'traditional'], 'Stone-milled minor millet dishes with regional chutneys and tamarind broth. Tariff pending verification.'),
    ('raghunathapuram', 'Heirloom Rice Morning Kanji & Village Breakfast', 'breakfast', ARRAY['vegetarian', 'heirloom-rice', 'traditional'], 'Wholesome morning nourishment prepared with conserved traditional paddy varieties. Tariff pending verification.')
) AS x(village_slug, name, meal_type, dietary_tags, description)
JOIN public.villages v ON v.slug = x.village_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.food_offerings fo WHERE fo.village_id = v.id AND fo.name = x.name
);

-- Micro-circuits (connecting Morning / Afternoon / Evening / Night)
INSERT INTO public.micro_circuits (
  village_id,
  slug,
  title,
  summary,
  morning_plan,
  afternoon_plan,
  evening_plan,
  night_plan,
  transport_notes,
  additional_price_inr,
  is_price_verified,
  verification_status,
  is_active
)
SELECT
  v.id,
  x.slug,
  x.title,
  x.summary,
  x.morning_plan,
  x.afternoon_plan,
  x.evening_plan,
  x.night_plan,
  x.transport_notes,
  NULL,
  false,
  'pending_verification'::public.verification_status,
  true
FROM (
  VALUES
    (
      'kalrayan-hills',
      'kalrayan-living-hills-circuit',
      'Kalrayan Living Hills Day-to-Dusk Micro-Circuit',
      'Full-day rhythm linking hill-slope seed heritage, bamboo craft, and authorised forest-edge viewpoints.',
      'Farmer-led walk through indigenous hill millet and pulse plots with seed-saving storytelling.',
      'Banana-leaf village lunch followed by bamboo & reed weaving circle with elders.',
      'Guided walk to authorised hillside lake/viewpoint (route access subject to local clearance).',
      'Optional verified courtyard homestay overnight with quiet stargazing.',
      'Local jeep/shared village transport coordinated by assigned MANVASAM Mitra.'
    ),
    (
      'sitheri-hills',
      'sitheri-millet-forest-circuit',
      'Sitheri Millet & Forest-Fringe Micro-Circuit',
      'A slow agro-ecological journey across millet terraces, stone mills, and forest-boundary watersheds.',
      'Sunrise millet terrace walk and soil stewardship briefing with host farmer.',
      'Millet food workshop, stone-milling demonstration, and community lunch.',
      'Watershed trail and evening village folklore gathering.',
      'Optional forest-edge farm stay overnight.',
      'Mitra coordinates pickup from Harur/Dharmapuri feeder road.'
    ),
    (
      'raghunathapuram',
      'raghunathapuram-paddy-wetland-circuit',
      'Raghunathapuram Heritage Paddy & Tank Circuit',
      'Wetland rice conservation circuit exploring seed banks, traditional irrigation tanks, and temple-pond heritage.',
      'Bund walk across traditional rice landrace plots and organic nursery demonstration.',
      'Heirloom rice lunch and seed-conservation dialogue.',
      'Visit to nearby village irrigation tank, heritage shrine perimeter, and local craft market (subject to access rules).',
      'Optional village guesthouse overnight stay.',
      'Bicycle or village auto transport arranged via Mitra.'
    )
) AS x(village_slug, slug, title, summary, morning_plan, afternoon_plan, evening_plan, night_plan, transport_notes)
JOIN public.villages v ON v.slug = x.village_slug
ON CONFLICT (slug) DO NOTHING;

-- Nearby Attractions (distinguishing authorized vs pending access permission)
INSERT INTO public.attractions (
  village_id,
  name,
  category,
  description,
  distance_km,
  estimated_travel_minutes,
  access_permission_required,
  access_notes,
  is_authorized_for_tourism,
  latitude,
  longitude
)
SELECT
  v.id,
  x.name,
  x.category,
  x.description,
  x.distance_km,
  x.estimated_travel_minutes,
  x.access_permission_required,
  x.access_notes,
  x.is_authorized_for_tourism,
  x.latitude,
  x.longitude
FROM (
  VALUES
    ('kalrayan-hills', 'Gomukhi Reservoir Perimeter (Viewpoint)', 'Waterbody & Landscape', 'Scenic reservoir overlook on the foothills approach; routing subject to seasonal water-board norms.', 14.5, 35, true, 'Public roadside viewpoint open; boat/restricted zones prohibited.', true, 11.789000, 78.795000),
    ('kalrayan-hills', 'Sacred Grove Conservation Patch', 'Ecological Heritage', 'Community-protected forest patch near settlement boundary.', 3.2, 20, true, 'Requires village elder & forest permission; restricted entry.', false, 11.838000, 78.662000),
    ('sitheri-hills', 'Sitheri Hilltop Watershed Trail', 'Ecological Trail', 'Community-maintained contour bunds and hillside stream viewpoint.', 2.8, 18, false, 'Accessible on foot with Mitra accompaniment.', true, 11.904000, 78.518000),
    ('raghunathapuram', 'Village Irrigation Tank & Bund Walk', 'Water Heritage', 'Historic earthen irrigation tank supporting traditional paddy cultivation.', 1.5, 10, false, 'Open along designated public bunds during daylight.', true, NULL, NULL)
) AS x(village_slug, name, category, description, distance_km, estimated_travel_minutes, access_permission_required, access_notes, is_authorized_for_tourism, latitude, longitude)
JOIN public.villages v ON v.slug = x.village_slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.attractions a WHERE a.village_id = v.id AND a.name = x.name
);
