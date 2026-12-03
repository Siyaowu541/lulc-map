Synchronization 2026-12-03: {"papers": 860, "withYearIndex": 841, "globalDomains": 27, "withBoundary": 141, "countryOrFinerContext": 743}.

Year filters use the tracker actual-experiment field, not publication years. Mixed windows are explicitly marked. Local boundaries pending recovery remain unresolved; country context is not converted into a false local polygon. Sources and per-paper evidence: tracker-sync-audit.csv.

# LULC Reference Atlas

Public Leaflet map: https://siyaowu541.github.io/lulc-map/

Updated 2026-12-03: 860 verified tracker papers; original 90 atlas records preserved.

- Select study/result years from 2000 to 2026, or All years. Publication year never determines the time filter.
- Independent observation epochs retain gaps. For example, the Potapov global release appears in 2000 and 2020, not every intermediate year. Forecast years are excluded from observed map results.
- Mixed-date composite maps are labelled and controlled by the Include mixed-year results checkbox.
- Click a study boundary to show its publications; Read paper opens the uploaded PDF.
- Solid green lines show named administrative regions or published image tiles. Dashed orange lines show reconstructed / approximate research outlines. The exact original GIS clipping mask has not been recovered for every study. Boundaries remain study scope, not classified pixels or reference-label availability.
- Global studies use a separate domain indicator; a global thematic product does not imply every pixel has samples or a class of interest.

## Paper counts on the map

The previous pie charts are removed. Numbers show unique paper IDs per named region for the selected result year. A paper is counted once per region, even when it has several samples or result years there. Multi-region papers can count in several regions, so regional numbers are not additive. Global domains remain a separate count; unknown/distributed locations are not assigned arbitrary map positions.

Zoom below 3 shows continent counts, 3–5 shows country counts, and 5 or higher stays at explicitly indexed province/state counts. A text summary below the map follows the same zoom and result-year filters; country/province entries cover regions intersecting the current map view. Country-wide papers are not attributed to every province. Missing local boundaries therefore reduce what can be counted at finer scales. Nearby labels are suppressed to avoid overlap; zoom in to see smaller regions. Click any number to filter the paper list to its exact unique paper IDs.

Boundary / temporal evidence for the new batch: [batch50-audit.csv](batch50-audit.csv). Earlier 40-paper audit: [study-area-audit.csv](study-area-audit.csv). Named administrative boundaries are current geographic references and may differ from the historical boundaries used by authors. Figure-derived outlines are for browsing, not measurement.

Sources: Natural Earth public-domain countries and admin-1 boundaries; geoBoundaries (see original footer licenses); Alibaba DataV named county/city boundaries; the cited publications and their figures; JAXA mosaic tile identifiers in the cited methods; original IGN FLAIR / MOLCA / USGS / INPE regional sources retained from the previous map.

Basemap: OpenStreetMap. Leaflet 1.9.4, BSD-2-Clause. The site contains no PDF bytes: it links to the user-authorized Google Drive uploads. Serve the directory with any static HTTP server. GitHub Pages publishes the main branch root.
