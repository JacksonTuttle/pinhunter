# Course artwork

## Winter lighting

The existing terrain shader adds a fixed warm sky highlight, filtered backlight at foliage edges and reflections on mapped water. The lighting is decorative and independent of time and conditions. No course geometry, licensing or imagery changed. Swing review displays only clips the golfer selects during the session.

The [Eagle Hills tee](previews/tall-grass.png), [greenside bunkers](previews/bunker-depth.png), [downhill arrows on Eagle Hills 3](previews/green-slope.png) and [Willow Lakes 6](previews/willow-lakes-6.png) show the app in a touch-enabled browser. The 3D renderer adds mowing patterns, blade clusters and raked sand over the aerial. See [surface sources and limitations](COURSE_DATA.md#grass-and-bunker-surfaces).

Home uses the nearest playable course’s aerial when available. Without a location result, the saved course or Eagle Hills supplies the portrait. The 130 additional [preview maps](COURSE_DATA.md#preview-maps) use public aerials, elevation and derived OSM geometry. Willow Lakes, Benson Park, Bay Hills, Ashland and [River Wilds](COURSE_DATA.md#river-wilds-and-quarry-oaks) use 4,096-pixel USDA NAIP aerials over their existing terrain. Stone Creek, Eagle Run, Indian Creek and Tiburon use [USDA NAIP aerials and USGS elevation](COURSE_DATA.md#map-provenance). See the map notes for acquisition, processing, credits and limitations. A nearby listing does not identify the golfer’s position on the image.

Earlier Home previews used [fairway.jpg](../assets/fairway.jpg), a fictional landscape generated with the built-in imagegen tool and encoded as JPEG for the app. It is not a survey, a photograph of Eagle Hills, or evidence of any hole geometry. The PinTheory mark, [app icon](../assets/icon.png) and UI illustrations use original vector geometry.

The active Home hero, Profile, round thumbnails and Play setup use close crops of the selected course’s [USDA NAIP aerial](COURSE_DATA.md). The flag, caddie bag and golfer marker are original vector drawings. The [green preview](previews/green-gps.png) uses a test location in a browser. The earlier flyover clip shows a previous visual treatment.

## Generation prompt

Photorealistic high-end golf course architecture photograph, square composition, edge to edge. A spectacular lush American Midwest parkland golf course at golden hour, late summer. Elevated view just above a smooth contoured bright emerald putting green in the foreground. The single hero is one very crisp, sunlit, rich golden yellow triangular golf pennant waving right from a slim white pin on the right third of frame at x=72%, top at y=30%, the pin goes into the hole at y=62% on the green casting a very long shadow. Keep the bright yellow flag clearly visible against a dark line of trees. Beyond the green are two graceful curving white sand bunkers, deep alternating mowing stripes sweeping up the fairway into the distance in the center, a sparkling small winding pond reflecting sunlight on the left, tall oaks and distant rolling low forested Nebraska hills down into the valley in soft morning mist. Beautiful raking amber sunlight shining from high left through mature dark trees, diagonal shadows across vivid deep greens. Upper fifth is darker dusky blue sky with wispy clouds fading to pale honey near horizon. Lower quarter extensively shadowed cool dark green grass. Editorial destination sports photography with rich cinematic colors, high contrast light and shadow, premium, gorgeous, immersive, natural. No mountains, buildings, golfers, carts, text, logos, watermarks, UI or borders.

## Phase 2 imagery

Four new original assets were created with the built-in imagegen tool and encoded locally as JPEGs. The fictional aerial and tee illustrations remain in Training and Events. They do not document Eagle Hills or actual playing conditions. The practice images illustrate the activities, with no endorsement implied.

### [aerial.jpg](../assets/aerial.jpg)

A single tall 2:3 portrait golf course photograph for an immersive golf GPS app background, edge to edge with NO interface at all. An expertly composed realistic drone photo of a single beautiful Midwestern parkland golf hole. Camera high above the tee pointing downward at a steep oblique angle directly up a perfectly vertically centered hole. No sky, horizon or distant landscape. Composition is precise: the bright putting green centered horizontally at x=50%, y=22% from the top, with pale cream sculpted sand bunkers flanking it, NO visible flagstick (a pin will be drawn in the app). Dark oak trees fill top fifth. A broad emerald fairway with beautiful alternating longitudinal light and dark mown stripes, gently curving through the center, fills the frame from that green down through the entire lower foreground. Left rough has two small organic white sand bunkers about two thirds down. A deep blue reflective lake tucked on the far right at mid-height, dark dense trees surround edges of fairway. Lovely late afternoon sunlight from upper left, long angled shadows across edges of grass, saturated yellow-greens, deep forest shadows, photographic clarity. The center of the bottom third is open green grass. Premium golf resort drone photography. No golf balls, no people, no buildings, no carts, no additional holes, no diagrams, no UI, no lines or graphics, no lettering, no annotations, no logos, no border.

### [tee.jpg](../assets/tee.jpg)

Portrait 2:3 realistic luxury golf course landscape photograph at golfer's eye level from the tee, looking straight up one long pristine emerald fairway with strongly striped mowing lines converging into the distance, one small putting green centered at x50% y36% surrounded by two cream sand bunkers in distance. Framed on both sides by tall old dark oak trees in Nebraska with a small blue pond in right rough. No visible flag, no people, no tee markers or balls. Early morning sunlight through trees from left, gentle rolling terrain and mist, deep green luminous grass, top 20% muted blue and gold sky. Detailed, immersive, premium editorial nature photography, no text, logos, UI or graphics. Foreground central half completely open bright teeing ground.

### [practice.jpg](../assets/practice.jpg)

Wide landscape editorial sports photograph for a luxury golf magazine, golden hour outdoor practice on a golf green. Extreme close up in front of an adult male golfer practicing putting: single gleaming silver blade putter perfectly aligned just behind one bright white dimpled golf ball on fine emerald grass, blade and ball positioned to the RIGHT OF CENTER. Low perspective near the ground, enough room on top and bottom for a wide crop, dark navy trouser legs and clean white golf shoes in soft focus behind to right, stunning sunlit green and dark trees bokeh in distance. Left third is simple green softly shaded grass. Rich cinematic warm rim light, beautifully authentic golf details. No faces, no text, no UI, no logos.

### [swing.jpg](../assets/swing.jpg)

Landscape wide 3:2 cinematic sports photography. A single adult male golfer viewed from behind on the right third of the frame in a balanced full high follow-through after hitting a tee shot with driver. He wears a white cap, deep navy polo and light khaki trousers. Warm afternoon light rim lights his shoulders and arms. Long fairway in the distance towards left, beautiful oak trees, Nebraska parkland, mist, long shadows. Low sun. Editorial golf magazine coaching photograph. No letters, logos, diagrams or UI.

## Terrain and golfer

See [course data and credits](COURSE_DATA.md) for 2D photography, online previews and all bundled 3D surfaces. Canopies, pitched roofs, facade shading and water highlights are original procedural illustrations. The golfer, golf bag, cap and flag are original vector shapes with a choice of polo and skin colors. The [Tara Hills tee](previews/tara-tee.png), [active 3D](previews/play3d.png) and [green distances](previews/green-distances.png) previews are browser captures with a simulated golfer. The [club picker](previews/club-picker.png) shows the starter set in the same browser. The [landing zone](previews/landing-club.png) uses a browser test bag with a 181-yard 7-iron. Older captures, including the [earlier pin sheet](previews/pin-card.png), show previous controls and terrain.

## Public site

The decorative landscape in `site/media/fairway.jpg` is the original [fairway illustration](../assets/fairway.jpg). The pennant is a local vector adaptation of the PinTheory icon. The three phone views are browser captures of guest Scout at Eagle Hills 1 on December 27, 2026. They retain demo and imagery credits. Use the Hole, Tee and Green cameras at 393 × 852 CSS pixels. Replace these captures when the UI changes. Only signed iPhone captures belong in the App Store listing.

The self-hosted Playfair Display Medium file comes from the installed `@expo-google-fonts/playfair-display` package and includes the [SIL Open Font License](../site/media/OFL.txt). Body text uses system fonts. No third-party assets load at page view.
