# Orchard harvest tracker

A standalone GitHub Pages app for MH, KBL and NGD. Tracks harvest, cold-storage transfers and post-shelf-life assessments, plus tree counts and average fruit weights.

Protocol: early cultivars 3 weeks and late cultivars 7 weeks at +0.5°C, then 7 days at 20°C. DECG (DEC/Dec) is excluded from scheduling. The orchard grid contains all 396 workbook tree rows; 360 study trees form 30 scheduled batches.

## Publish

Upload these files into the root of a GitHub repository. Under **Settings → Pages**, choose **Deploy from a branch**, **main**, **/ (root)** and save. The site URL appears in that panel after deployment.

The site uses only static files. No Python server, build or external scripts are needed. `site-data.js` contains orchard identifiers, protocol definitions and a blanked Excel template. Historical measurements and personal records are not included.

## Records and backups

Records stay in this browser's local storage. They do not sync to GitHub or other devices. Download JSON backups regularly and before clearing browser data. Restore backup accepts backups from the local Python app. Storage periods are always set by the protocol, including when importing older backups.

Excel export preserves the supplied workbook site layout and writes counts, average weights and total weights. The template's old measurement cells and historical support-sheet data are cleared. JSON backups include scheduling information; the Excel download contains measurements.

Use arrow keys in the numeric grid to move between cells; Enter moves down. Actual transfer dates determine assessment dates. Planned dates remain forecasts until physical events are recorded.
