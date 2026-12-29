# Orchard harvest tracker

A standalone GitHub Pages app for MH, KBL and NGD. Tracks harvest, cold-storage transfers and post-shelf-life assessments, plus tree counts and average fruit weights.

Protocol: early cultivars 3 weeks and late cultivars 7 weeks at +0.5°C, then 7 days at 20°C. DECG (DEC/Dec) is excluded from scheduling. The orchard grid contains all 396 workbook tree rows; 360 study trees form 30 scheduled batches.

## Publish

Upload these files into the root of a GitHub repository. Under **Settings → Pages**, choose **Deploy from a branch**, **main**, **/ (root)** and save. The site URL appears in that panel after deployment.

The site uses only static files. No Python server, build or external scripts are needed. `site-data.js` contains orchard identifiers, protocol definitions and a freshly generated Excel template. Historical measurements and personal records are not included.

## Records and backups

Records save in this browser and sync through a private Supabase backend when signed in. Watch counts upload through Garmin Connect; the website refreshes every 15 seconds while idle, or with Sync now. Sign in with the existing fishing journal owner account. Offline browser changes remain queued locally. Existing browser records migrate only into fields without cloud measurements. Download JSON backups regularly and before clearing browser data. Restore backup accepts backups from the local Python app. Storage periods are always set by the protocol, including when importing older backups.

Excel export creates a new workbook with KBL, MH and NGD sheets in the required column and tree order, writing counts, average weights and total weights. Original workbook metadata, support sheets and buffer rows are not included. JSON backups include scheduling information. The Excel download contains measurements in the original three site sheets, plus Harvest schedule and Export details sheets. Export syncs first; if the cloud is unavailable, the user must explicitly choose to download the possibly incomplete local copy.

Use arrow keys in the numeric grid to move between cells; Enter moves down. Actual transfer dates determine assessment dates. Planned dates remain forecasts until physical events are recorded.

## Public asset audit

The Excel template is generated from scratch using only the orchard identifiers needed by the app. No XML or other assets are copied from the source workbook. The package contains three site sheets, minimal workbook relationships and newly written styles. It contains no support sheets, document properties, shared-string cache, external links, local paths or historical measurements. Each measurement cell starts empty. Tests verify Excel ZIP checksums, XML, entered values, zeros and blank cells.

The Calendar tab combines expected and actual harvest dates, entered cold-storage dates, projected or recorded transfers, and projected or completed PSL assessments. Forecasts use dashed edges and recorded events use solid edges. Navigate by month, select a day for its agenda, filter by site/cultivar/stage, or click an event to open its batch.

Phone layout: bottom navigation; expandable harvest cards; labelled count/weight cards; a compact month calendar with event counts and a daily agenda; 44px or larger primary touch targets; numeric keypads. Desktop retains spreadsheet tables.

Stage colours: purple unharvested; blue cold storage; amber transfer due; rose shelf life; red assessment due; green complete. Cards include four-stage progress indicators. Due badges pulse twice and stop; reduced-motion preferences disable animation. Phone calendar marks use the event legend colours.

## Watch collection

The Garmin app retains its chosen site and cultivar. Hold MENU to change either selection. Counts save offline first and are marked synced only after server acknowledgement. Weights and scheduling dates remain intact when watch counts arrive. The 2026 dataset is shared; raw accepted revisions remain in the backend audit history. Unsynced watch records are not visible on the website until uploaded.

The new runtime files `sync-config.js`, `orchard-sync.js` and `vendor/supabase.js` must be published with the existing site assets. The vendored Supabase client is distributed with its MIT license; only public configuration is included. Never publish configured Garmin binaries or credentials.

## Automatic harvest scheduling

The first confirmed watch fruit count records the harvest date for its site and cultivar, using the original collection day in Africa/Johannesburg. Offline upload dates do not replace collection dates. Dates edited manually take priority. The Harvest view shows how many of the cultivar's trees have a recorded count.

The calendar updates harvest events and protocol forecasts automatically: early cultivars 3 weeks of cold storage, late cultivars 7 weeks, then 7 days at 20°C. Actual cold-entry and transfer dates adjust the schedule. Physical moves and completed assessments are recorded explicitly when they happen. The Harvest schedule Excel sheet contains separate planned-transfer, actual-transfer, assessment-due and assessment-completed columns. Watch counts use three digits (0–999); existing older records remain compatible.
