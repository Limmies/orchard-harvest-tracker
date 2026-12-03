# Orchard harvest tracker

A standalone GitHub Pages app for MH, KBL and NGD. Tracks harvest, cold-storage transfers and post-shelf-life assessments, plus tree counts and average fruit weights.

Protocol: early cultivars 3 weeks and late cultivars 7 weeks at +0.5°C, then 7 days at 20°C. DECG (DEC/Dec) is excluded from scheduling. The orchard grid contains all 396 workbook tree rows; 360 study trees form 30 scheduled batches.

## Publish

Upload these files into the root of a GitHub repository. Under **Settings → Pages**, choose **Deploy from a branch**, **main**, **/ (root)** and save. The site URL appears in that panel after deployment.

The site uses only static files. No Python server, build or external scripts are needed. `site-data.js` contains orchard identifiers, protocol definitions and a freshly generated Excel template. Historical measurements and personal records are not included.

## Records and backups

Records stay in this browser's local storage. They do not sync to GitHub or other devices. Download JSON backups regularly and before clearing browser data. Restore backup accepts backups from the local Python app. Storage periods are always set by the protocol, including when importing older backups.

Excel export creates a new workbook with KBL, MH and NGD sheets in the required column and tree order, writing counts, average weights and total weights. Original workbook metadata, support sheets and buffer rows are not included. JSON backups include scheduling information; the Excel download contains measurements.

Use arrow keys in the numeric grid to move between cells; Enter moves down. Actual transfer dates determine assessment dates. Planned dates remain forecasts until physical events are recorded.

## Public asset audit

The Excel template is generated from scratch using only the orchard identifiers needed by the app. No XML or other assets are copied from the source workbook. The package contains three site sheets, minimal workbook relationships and newly written styles. It contains no support sheets, document properties, shared-string cache, external links, local paths or historical measurements. Each measurement cell starts empty. Tests verify Excel ZIP checksums, XML, entered values, zeros and blank cells.

The Calendar tab combines expected and actual harvest dates, entered cold-storage dates, projected or recorded transfers, and projected or completed PSL assessments. Forecasts use dashed edges and recorded events use solid edges. Navigate by month, select a day for its agenda, filter by site/cultivar/stage, or click an event to open its batch.
