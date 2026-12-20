# UPFI ISAD(G) bundle for CollectionBuilder-CSV

These files overlay the stock CollectionBuilder-CSV template. They configure it for ISAD(G) descriptions with a fonds > series > file hierarchy.

## Steps (all in the GitHub web interface, no server needed)
1. Open https://github.com/CollectionBuilder/collectionbuilder-csv, click **Use this template > Create a new repository**, name it e.g. `upfi-archives`, set it Public.
2. Unzip this bundle. In your new repo, click **Add file > Upload files**, drag in `_config.yml` and the `_data` folder contents (including `theme.yml`). Accept replacing existing files (commit to main). Do it in two uploads if GitHub rejects folders: first `_config.yml`, then open `_data/` and upload the CSVs there.
3. Edit `_config.yml`: set `url:` (`https://YOURNAME.github.io`) and `baseurl:` (`/upfi-archives`).
4. Repo **Settings > Pages**: Source "Deploy from a branch", branch `main`, folder `/ (root)`. Wait a few minutes; the site is at `https://YOURNAME.github.io/upfi-archives`.
5. Optional cleanup: delete `_data/demo-*.csv` and the demo images in `objects/`.

## Editing records
Open `_data/upfi-isadg-metadata.csv` in Google Sheets or Excel (UTF-8), edit, export as CSV, upload over the old file.
- `objectid`: unique, no spaces (e.g. `upfi-f001-s01-f01`).
- `parentid`: the objectid of the record one level up; blank for a fonds. This builds the hierarchy.
- Use `display_template` = `compound_object` for any record that has children (fonds, series), `record` for metadata-only records. For scanned items add `image`/`pdf` and fill `object_location` (e.g. `/objects/file.pdf`, or a full URL), `image_small`, `image_thumb`.
- Columns follow the ISAD(G) 26 elements: reference code, title, date, level, extent (3.1); creator, bio history, archival history, source (3.2); scope, appraisal, accruals, arrangement (3.3); access, reproduction, language, physical characteristics, finding aids (3.4); originals, copies, related units, publication note (3.5); note (3.6); archivist's note, rules, description date (3.7).
- Config files in `_data/config-*.csv` control which fields appear on item pages, browse facets, search and the table.

## Known limitations
- CollectionBuilder shows a record's direct children on its page, but there is no full tree view or breadcrumb beyond that; deeper levels are reached via parent pages.
- Tested: builds cleanly with Jekyll locally and generates a page for every level. `_config.yml` has `page_gen` set so series and files get their own pages (stock CB only makes pages for top-level records). If a GitHub build fails, check the Actions tab.
- The 4 rows are SAMPLE data; delete them.
