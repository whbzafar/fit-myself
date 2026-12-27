# Fit Raho

[Open the planner](https://whbzafar.github.io/fit-myself/)

Use your wardrobe to plan up to three days. Add a piece from a photo, set preferences and try “rainy dinner with flat shoes” in the style coach. Follow up with “another look” or “how do I prepare?” and apply the preview when ready.

The coach uses English keyword matching, styling rules and similarity to your last 30 rated outfits. Select weather manually or open Weather & outfits for a forecast. No location, cloud model or account is required. Review photo estimates before saving. The coach can clear ratings separately from the style profile.

Photos and preferences stay in local browser storage under the original Fit Myself key. Anyone using the same browser profile can see them. Clearing site data removes them. Chat messages are held in the open dialog only.

Run locally with `python -m http.server 8000` and open http://localhost:8000/. Run `node planner.test.js` for the planner, image and coach tests. GitHub Pages serves the repository root.
## My plan

Select My plan above the planner to check off packed pieces, set the first day, add personal reminders and download unfinished tasks as an all-day calendar file. Changing the start date resets checkmarks. Weather and dress levels are suggestions. The guest guide shares only the preview and includes dates only when selected. Review custom notes before sharing. The calendar may contain private reminders.

Use Swap one piece on an unlocked look. Choosing a replacement locks that day. Unlock it to try alternatives. Your other days keep their current combinations while eligible.

Run `node trip.test.js` for packing, privacy, calendar and replacement tests. Run `node build.cjs` to create a standalone Fit-Raho.html one directory above the source. Local files and the hosted site have separate browser storage.

## Hair and grooming

Open Hair & grooming on the planner or choose Hair ideas in the coach. Save a style separately for each day. The assistant compares options using the length, texture, available styling time, finish and facial hair preferences you enter. Times are estimates for hair styling only. Rules provide styling ideas without a selfie or facial analysis.

Download a personal stylist note before a visit. Packing exports include suggested grooming tools. Calendar reminders are optional and use a general label. The guest guide excludes grooming details. Remove a saved choice inside the assistant for that day.

Run `node groom.test.js` to check the suggestions, time budgets and guest privacy.

## Daily routines

Open Daily routine and select Habits to create morning or evening steps for selected weekdays. The four suggested habits are optional. Pause, resume or edit individual steps. Changes apply from today onward. Progress shows seven days of editable check-ins and a 30-day summary. Days without scheduled habits are excluded. The device’s local date determines each day.

When a plan has a start date and a grooming reminder is enabled, that reminder links to the preparation list on the corresponding day. It is separate from recurring habit counts.

Under Habits, open Calendar reminders and import the downloaded file into your calendar. It contains general local-time alerts for upcoming routine sessions over seven days. Private habit names stay in local browser storage. The app does not send background notifications or update previously imported events. Delete the routine and its history independently under Progress.

Run `node care.test.js` for date, scheduling, history and export checks.

## Style insights

Open Style insights under the outfit preview. Compare Balanced, Tonal and Contrast palettes before applying one to a day. These are styling heuristics based on wardrobe colour tags. Lighting, patterns and garment proportions can change the effect. The Wardrobe tab excludes samples, counts outfits and checks for multi-day conflicts. An unavailable item is offered only if reactivating it can cover the whole plan with owned pieces.

Your taste shows patterns inferred from the last 30 outfit ratings. A detail needs at least two ratings for the same occasion and a consistent signal. The planner uses weighted similarities, attribute votes and coordination rules locally. A vote is for the whole outfit, so attribute-level conclusions can be wrong. Clear ratings from the style coach.

Run `node insights.test.js` to test palette choices, multi-day ranking, learned preferences, gaps and recovery.

## Milestone 12

Select English, Urdu, Hindi or Arabic above the planner. Urdu and Arabic use right-to-left layout. This first translation pass covers planner controls, wardrobe forms, outfit explanations, packing lists and selected secondary controls. Some advice, help, reports, calendar exports and guest content remain in English. Coach input recognizes a limited set of translated keywords. Native-language and device accessibility review are still needed.

Wardrobe → Add a piece offers eight optional garment templates. Check the category, colour, dress level and coverage before saving. Select Traditional in the profile to prioritize tagged garments. Language never sets a clothing preference.

Lite mode replaces outfit photos with icons and defaults on when the browser reports Save-Data. It does not delete photos. The standalone HTML still embeds the sample image for offline use. Language and Lite mode are stored locally.

Run node build.cjs followed by node global.test.cjs with jsdom 26 installed for the multilingual offline smoke test.

## Milestone 13

Open Style DNA below the outfit feedback buttons. Choose Wore this today to log the outfit for the local date. Tap again to undo, or remove an entry in Wear history. The browser keeps the latest 30 wear entries, without copying photos. Removing a wardrobe item also removes wear entries containing it. Saved outfit snapshots remain independent.

Each distinct combination of garment IDs counts once. An explicit rating (+1 or -1) takes precedence over wear (+0.8) and saving (+0.5). Opposite ratings for the same outfit cancel across occasions. A category and attribute need at least two distinct outfits and a mean signal of at least 0.35 in magnitude. View outfits shows the evidence. These are estimates from whole looks, including samples. A repeated detail might simply reflect limited wardrobe choices.

By default, traits with evidence from another occasion add a bounded adjustment of at most 0.63 points either way to eligible looks. Switch off Use patterns across occasions to disable this adjustment. Day filters, locks, personal profile and same-occasion feedback are independent. Wear logging updates the history immediately and leaves the current outfit in place until replanning.

Run node dna.test.js for ranking tests. After node build.cjs run node dna-ui.test.cjs and node global.test.cjs with jsdom 26 available.

## Milestone 14

Choose a day and occasion in the planner, then open Smart shopping. Add your own clothes in Wardrobe first. Compare a prospective item by entering its details, price and expected number of wears. Use the same currency throughout the shortlist. An empty budget has no limit, zero allows only free items, and Spend nothing in the style profile takes priority for paid items.

The assistant counts eligible combinations containing the proposed item and previews up to three. It applies dress level, colour exclusions, sleeve, coverage and flat shoe rules. These are possible combinations for a single day. It ignores other days, locks, sample pieces and unavailable clothes. The count does not predict physical fit or visual harmony. A similar item means the same category and colour, including unavailable pieces. Review these manually.

The shortlist compares alternatives one at a time. The budget is per item. Estimated cost per wear is price divided by expected wears. The assistant uses manually entered prices and stores the shortlist and shared budget locally. It does not contact shops, place orders or add purchases to the wardrobe.

Run node shopping.test.js for scoring checks. After node build.cjs run node shopping-ui.test.cjs and node global.test.cjs with jsdom 26 available.

## Milestone 15

Open Visual Style Studio from the outfit preview. A starts with the current plan. B starts with an alternative when one is available. Select a card and tap a wardrobe piece, or drag a piece onto either card. Select a layer and use arrow keys or drag inside the artwork. Replacing separates with a one-piece removes both separates. Studio edits are independent of the day plan and can include partial outfits or pieces outside its filters.

Choose a paper colour and pin up to 12 designs in this browser. Unpinned edits disappear on close. Pins reference current wardrobe images and store garment IDs, categories and layout coordinates. Removing a garment removes its layer from pins. Hiding a garment from planning leaves it on existing pins.

Download PNG saves the active card at 1080 by 1350 pixels. Visible garment photos appear on the card, including any details already visible in the original pictures. Names, wear history and profile fields are omitted. Lite mode uses icons. Native file sharing depends on browser and device support.

After node build.cjs run node studio.test.cjs with jsdom 26 and @napi-rs/canvas 0.1.80 installed. Add --preview to write a sample card to the parent directory.

## Milestone 16

Open 30-day style journey and choose a goal. The style profile supplies the initial choice. The calendar unlocks one mission per local date and leaves missed days available. Use Complete mission or Undo completion independently of outfit ratings and wear logs. The five report intervals cover days 1–7, 8–14, 15–21, 22–28 and 29–30.

Journal entries are saved explicitly, once per journey date. Attach current look references the active planner outfit, including sample items if present. The journal compares the first and most recent entries by date. Garment names and images follow the wardrobe. Anyone using the same browser profile can read saved entries. Deleting the journey clears its entries and check-ins, allowing a new start.

The progress view uses the existing rolling history of 30 wear records, filtered to the journey dates. Removing a wear record, logging newer outfits or deleting a garment may change reported counts. Only wholly owned outfits count. A piece used in two or more distinct combinations counts once as remixed. The PNG only displays the counts of missions, outfits and remixed pieces.

Run node build.cjs, then node journey-ui.test.cjs and node journey.test.cjs with jsdom 26 and @napi-rs/canvas 0.1.80 available. The latter accepts --preview to render a sample progress card.

## Milestone 17

The daily dashboard starts with the selected outfit, planner and journey. On smaller screens use the bottom navigation to reach Today, Planner, Wardrobe and Tools. The display settings button in the header includes System, Light and Dark themes, language and Lite mode. Settings are stored locally. The optional setup guide is also available in the footer.

When a compatible alternative from your own wardrobe is available, Try a different piece offers a preview. Suggestions prioritize the least recently worn items in the retained history, then favourite colours and styles. The suggestion rotates among equal candidates by local date. Use and lock look applies the change. Previewing or cancelling leaves the plan untouched.

Run node build.cjs and node dashboard.test.cjs with jsdom 26 available. The latter covers theme changes, RTL dates, leap-day trips, onboarding, wardrobe access and daily outfit suggestions.

## Milestone 18

Use App & backups in the display menu or footer. On HTTPS or localhost, the manifest and service worker support installation in compatible browsers. Wait for Ready offline before disconnecting. Install through the browser menu or the install button if offered. The standalone HTML is self-contained and does not register a worker. Storage belongs to the browser and origin. A downloaded HTML file and the hosted app may have separate records.

Download backup creates an unencrypted Fit Raho version 1 JSON file with the wardrobe, photos, profile, saved looks, plans, routines, ratings, wear history, shortlist, mood board and journal. Keep it private. Move it yourself to the other device. Download the destination's existing backup first. Choose Restore from file, review the counts, then Replace and reload. Restoring replaces the application record in one storage write. It does not merge records. Open tabs refresh on changes. Language, appearance and Lite mode remain local. Backup previews reject unsupported formats, invalid image data and files above 12 MiB. Storage capacity also depends on the browser. The storage figures estimate serialized app and photo sizes, excluding the offline application cache.

For releases, publish the project directory with index.html, sw.js, manifest.webmanifest, the PNG icons, JS, CSS and pieces.jpg together. Increment the cache version in sw.js with every release, keep the asset list and query strings in sync with index.html, then run node build.cjs. Existing installations update after all old tabs close. No personal backup or photo upload is required for offline access.

Run node mobile.test.cjs with playwright-core and Edge installed after building. It serves the local directory on a loopback port under /fit-myself/ and checks offline startup, image upload, backup portability, failed imports, concurrent tabs, updates and standalone behavior. Add --preview for a screenshot.

## Milestone 19

Open More occasions under the four quick choices. Pick a specific event, venue and minimum dress level. Preview before applying. Applying a change unlocks only the selected day. Traditional is a preference for tagged items. Modest coverage requires long sleeves and full-length bottoms or a full-length one-piece. Global profile requirements still apply. Neither language nor event automatically selects a cultural preference. Choose conditions manually or apply a forecast preview.

The coach recognizes specific prompts such as “rainy garden Mehndi”, “video call job interview” and “formal graduation”. It uses local keyword matching. Specific plans retain their original broad category for ratings, grooming and Style DNA. Saved looks distinguish specific events. Packing lists and preparation tasks can include event guidance. Guest guides omit specific event and venue names unless you check Include event and venue. Review the preview and any free text before sharing.

The dress levels are editable suggestions. Check the actual host or venue first. Examples used in designing the prompts include [UC Santa Barbara interview advice](https://career.ucsb.edu/get-hired/interviews-and-offers/arrange-your-attire), [UCL graduation guidance](https://www.ucl.ac.uk/study/current-students/graduation/gowns-and-photography) and [Sheikh Zayed Grand Mosque visitor information](https://www.szgmc.gov.ae/en/worshippers/en-od-faqs).

Run node occasions.test.cjs and node build.cjs. With playwright-core and Edge, run node occasion-browser.test.cjs and node mobile.test.cjs for the event workflow, backups and offline updates.

## Milestone 20

Open Style tools > Personal colours to compare three pairs of shades in similar lighting. The result describes your preferences and cannot determine your skin undertone. Clear comparison removes the saved choices without changing your style profile.

Try the current occasion suggestion in Simulator or choose your own combination. Preview matches from your wardrobe before applying one to the selected day. The Wardrobe tab counts your own pieces by colour. Download a 1080 x 1350 PNG colour passport with swatches, names and hex codes. It omits photos and event details.

Run node colour.test.cjs for palette checks. With playwright-core and Edge available, run node colour-browser.test.cjs for the interactive flow and export.

## Milestone 21

Open Wardrobe > Scan wardrobe. Choose up to 12 JPEG, PNG or WebP photos (16 MB each), or take a photo on a supported device. Place one garment on a plain contrasting surface and leave a border. Processing runs locally, one image at a time. Review the suggested category, nearest wardrobe colour and optional background removal. Dress level starts at Smart. Select missing details yourself if the outline is unclear.

Save each piece or skip it. Closing drops unreviewed photos and retains saved pieces. A matching processed image or a similar saved silhouette in the same category and colour raises a warning. These hints can miss duplicates or flag different pieces. Storage depends on browser quota. Keep a backup before clearing site data.

Run node build.cjs then node digitize.test.cjs with playwright-core and Edge installed. The test uses synthetic fixtures and file input simulation. Physical camera behaviour depends on the device.

## Milestone 22

Open Style tools > Virtual fitting room or switch views inside Visual Style Studio. Pick A or B, swap pieces from the menu and copy one look to the other side for a direct comparison. Frame and tone apply to both figures. The tuck control applies to the active top and bottom. Pin an outfit to retain the illustration settings or export the selected card as a PNG. Native sharing depends on device support.

This is a 2D illustration based on garment category, colour, sleeve and length tags. It uses generic shapes, with grey placeholders for missing garments. It does not reproduce fabric prints or estimate size, fit or drape. Use Flat lay to see available photos. Changing views and editing outfits leave the daily plan untouched.

Run node build.cjs and node fitting.test.cjs with playwright-core and Edge installed. Add --preview to the test for a phone screenshot and example export.

## Milestone 23

Open Ask your style coach. Try "Tomorrow for dinner", "Keep the top", "Swap shoes", "Avoid black", "My clothes only" or a unique piece name. Ask why, undo a change or type "start over". The stylist uses local language rules and the existing recommendation engine, ratings and Style DNA. It cannot answer arbitrary questions or fetch a weather forecast. Enter weather when relevant.

Today and tomorrow use your local calendar and the My plan start date. Without a date, Day 1 means today. A preview can add the next consecutive day up to three days. Only Use this suggestion updates the outfit plan. Keep and avoid requests are temporary. The preview respects locks and reserves other days' tops. Chat text is not included in backups.

Run node build.cjs then node stylist.test.cjs with Edge and playwright-core. FIT_TEST_URL optionally selects the hosted build in an isolated browser context.

## Milestone 24

Open Weather & outfits below the manual weather selector. Search for a city or grant browser location access. Choose today or tomorrow in the forecast location's time zone, then morning (06-12), afternoon (12-18) or evening (18-24). Use Refresh to update readings. Forecasts require a connection. Manual weather remains available offline.

Air temperature, apparent temperature and humidity are six-hour means. Precipitation probability and wind are the highest hourly readings in that window. These are styling heuristics. Below 13 C feels cold, 26 C or higher feels hot and a peak precipitation chance of 40% activates rain styling alongside temperature. High humidity favours breathable fabric in warm weather. Strong wind favours sleeves in cool weather. These suggestions cannot assess water resistance or grip.

The assistant opens on the morning forecast and offers preparation tips for tomorrow. The selected date must be in the plan or the next consecutive day, up to three days. Undated plans treat Day 1 as today. Locked days cannot be overwritten. Applying saves the selected outfit preference and a broad weather category. It never schedules a background refresh or sends notifications.

[Open-Meteo forecasts](https://open-meteo.com/en/docs) and [city search](https://open-meteo.com/en/docs/geocoding-api) are requested only after an explicit action. The provider receives the search term or coordinates rounded to 0.1 degrees and ordinary network metadata. No wardrobe or profile is transmitted. Location is not written to app storage. Weather data by Open-Meteo, city data via GeoNames, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free endpoint is for non-commercial use subject to [usage limits](https://open-meteo.com/en/terms). Before commercial use, arrange an appropriate plan and keep any API secret off the client.

Run node build.cjs then node forecast.test.cjs with Edge and playwright-core. Add --live for a real city lookup or set FIT_TEST_URL to check a deployment.

## Milestone 25 | Daily briefing

Open Daily briefing above the planner. The calendar uses the device date, even while browsing another day. Undated plans start today. Tap a look to jump to that day. Routine checkboxes share the existing habit history. Prepare shows unfinished tasks due today and future outfits in the plan. The 30-day wardrobe count uses distinct personal pieces in wear logs and excludes samples.

After an optional weather lookup, the briefing can show the last viewed forecast period for today's date for up to an hour when opened. It may be for a different city. Reloading clears it. No background requests or push reminders.

Run node build.cjs then node briefing.test.cjs with Edge and playwright-core. Set FIT_TEST_URL for a hosted check.

## Milestone 26 | Adaptive personal style

Open Style memory below the outfit vote or in Style DNA. Mark a piece comfortable or uncomfortable for this occasion category. Tap again to remove. Review the preview and save, or cancel to discard. Comfort is a ranking preference, not a garment exclusion. Locks and explicit selections still take precedence.

The planner, stylist and weather assistant learn pairs from the latest 30 ratings. Two more positive than negative distinct combinations for the same occasion favour a pair, and the reverse reduces its score. Remove individual votes to correct the evidence. Switching off comfort and pairings preserves notes and leaves regular ratings and Style DNA independent. Daily rediscovery skips uncomfortable alternatives when active and avoids previously rejected combinations.

Notes stay in browser storage and local backups. Run node build.cjs and node adaptive.test.cjs with Edge and playwright-core.
