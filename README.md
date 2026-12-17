# BP Glossary

A mobile-first, installable reference for blackpill and looksmaxxing terminology. This edition contains 695 distinct entries. The **Slang** category includes 166 terms used in current livestreams, edits, forum posts and dating discussions. Some predate their recent popularity. 80 entries include a short **Forum preference** beneath the definition. These notes describe preferences from the linked discussions, which sometimes disagree. Community sources document usage. Research and clinical references provide context. Favorites are stored on the current browser/device. The glossary works offline once its first online visit finishes caching. External source pages require internet access.

## Finding and adding slang

Search by spelling or phrase. For example, “yad stopping” and “yadstop” both open **Yad stop**. Choose **Slang** to narrow the results. A creator’s name in an entry identifies a usage example, without implying they invented the phrase.

For new entries, check [Looksmax.org discussions](https://looksmax.org/threads/master-x-hexumlite-clips-megathread.2047777/), the [Incel Wiki](https://incels.wiki/w/Mogging) and the [LOOKSMAX Wiki dictionary](https://lookmaxxin.com/wiki/glossary) for leads. Confirm the intended sense from the actual post, a second glossary or a dated report. Add the direct source to the entry. For letter-indexed references, use Find on Page for the headword. Add spelling variants to `aliases` and use `Slang` for the category.

## Edit or expand the glossary

1. Open [glossary.json](glossary.json) in GitHub and choose the pencil icon to edit it. Find the term you want, or copy an existing entry and change its fields. Separate entries with a comma and leave the final entry without a trailing comma.
2. Choose **Commit changes** and save to the publishing branch, usually `main`. If you use a separate branch, merge the change into the publishing branch.
3. Wait for GitHub Pages to finish deploying and reload the glossary online. The app checks for new data on each load. Installed copies keep the last usable glossary when a request fails, takes too long, or returns invalid JSON. Data edits need only this one file.

[glossary.schema.json](glossary.schema.json) describes the fields and their allowed values.

- Give each entry a unique, stable lowercase `id`. Keep existing IDs stable so favorite and shared links continue working.
- Set the term, category, type and original definition. Put abbreviations and spelling variants in `aliases`. Add `context` when the term makes a scientific or clinical claim or when the meaning depends on community practices.
- For an optional **Forum preference**, add a `preference` object alongside the definition. Give it a short `text` and a `sources` list of verified community source keys. For example, the facial width-to-height ratio entry uses the following field.

  ```json
  "preference": {
    "text": "About 2:1 using the bottom of the brows and the top of the upper lip.",
    "sources": ["fwhr"]
  }
  ```

  Keep any measurement landmarks clear. Attribute differing ranges to the relevant guides. Leave this field out if the sources do not specify a preference. A source can appear in both lists and will be displayed once.
- Cite at least one existing source key or add a new source record with its title, source type, verified HTTPS URL and verification date. Use the direct page, a relevant PDF page, or a reliable archival copy. Forum and wiki citations establish usage. Verify empirical claims against the underlying study or an appropriate expert source.
- Expand in reviewed batches. Start with candidate headings in the Incel Wiki glossary and Looksmax.org threads, then check every candidate in context, combine variants, write a fresh paraphrase and reject entries that would reproduce harassment or unsafe advice. Keep distinct anatomy and research terms only when they help interpret the topic. Check links and search results before merging a batch.
- For changes to the app itself, such as the HTML, styles, JavaScript or icons, increment `VERSION` in `sw.js` and update the asset list if files are added. An updated app shell activates after the last open instance of the older version closes.

## Install on iPhone

1. Open the published HTTPS link in Safari.
2. Open the page's **Share** menu and tap **Add to Home Screen**. Use **Edit Actions** if the action is hidden.
3. Turn on **Open as Web App** if Safari shows that option, then tap **Add**.
4. Launch BP Glossary from the new icon while connected and wait for the offline status in the footer. Then reopen it in Airplane Mode to confirm local access.

[Apple's iPhone web app instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)

## Preview locally

From the project root, run `python3 -m http.server 8000` and open `http://localhost:8000/`. To simulate a GitHub Pages project path, start the server in its parent folder and open `http://localhost:8000/bp-glossary/`.

## GitHub Pages configuration

The project publishes from the root of the `main` branch. Keep the app files, icons, manifest and JSON files together in that folder. To publish a copy, choose **Settings → Pages → Deploy from a branch → main → /(root)**, then **Save**. The published address appears in Pages settings when deployment finishes.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
