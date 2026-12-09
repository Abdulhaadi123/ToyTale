# The real catalogue (108 toys from the owner's sheet)

`best-sellers.json` lists 108 real toys, each with a picture already uploaded to this shop's Cloudinary account
(`toytale/products/<slug>`) and the exact body the admin's "add a product" route takes (`payload`). `notes` says where each toy and
picture came from. `/public/catalog/real-catalog.json` is the same list (without the sources) plus which toys go in each of the 7
collections, the home page's featured and hero toys, and the ids of the starter toys to remove. `import-in-admin.js` does the work.

## Where this came from

The owner's research sheet has three tabs: **Websites** (about 67 shops with traffic estimates), **Products** (49,660 listings with
price, stock and a link to the product page on the other shop) and **Price comparison** (1,032 toys matched across shops). It has
**no sales numbers and no pictures**. So "best seller" is a proxy: the same product is listed by the most shops. The 108 are the
best of those that sit in 14 allowed shops' catalogues and have a clean product photo (pictures with another shop's banner or
watermark were left out). The names are the sheet's; the **price is the lower median of the shops' in-stock prices**, rounded to Rs 10.

The pictures are the main photo from each product page linked in the sheet. **They belong to those shops or brands.**
`notes.source_page` and `notes.source_image` say where each came from, so any of them can be replaced by the shop's own or the
supplier's photo (Admin > Products > Edit > picture) or removed.

## What is a placeholder (the owner must check)

* **Stock**: the script sets 10 for every toy (`STOCK` at the top). **Change it to the real stock before real orders.**
* **Price**: market price from the sheet, not a recommendation.
* **Age range**: an age printed on the shop's page where there was one (the top age is then a default), otherwise a default for the category.
* **Material, description, "what is in the box"**: "See the pack for details", a plain sentence and nothing. No facts were invented.
* **Brand**: all use the generic brand `other` ("Other brands"); the real maker is in the name.
* The top 12 by shops stocking them carry the "Best seller" badge, because the owner asked for the best sellers; the shop itself has sold none yet.

## What the script does (in the admin, one paste)

1. Adds the 108 toys (published, stock 10). Existing toys are skipped.
2. Fills the 7 collections with them, and sets the home page's 3 hero toys and 6 featured toys.
3. Deletes the 91 made-up starter toys. **The 6 ToyTale story toys stay**: the shop locks them because the Characters, Play Room and
   Picture Book pages are built on them (they are still made-up toys with the ToyTale brand).
4. Switches off the categories that have no toy left in them.

Steps 2 to 4 only run when step 1 had no failures, and the script can be run again safely.

## How to run it

1. The live site must have this commit (the `other` brand and `/catalog/real-catalog.json`): merge the branch, or use its Vercel Preview.
2. Log in to the admin, open `/admin/products`, press F12 (Console), paste `import-in-admin.js`, press Enter.
3. To go back: Admin > Products > **Import the starter toys** brings the made-up toys back (it never undoes edits).

## How it was checked

All 108 bodies pass the shop's real product schema (`productInputSchema`, including the picture-address rule; a negative control
rejects a wrong brand, a non-Cloudinary picture and an unknown category). All Cloudinary addresses answer as images. The script was
run twice against a fake admin API: 108 added, 7 collections, hero and featured set, 91 deleted, 6 story toys kept, empty categories
hidden, and the second run changed nothing. **Nothing was written to the real database** (that needs the owner's admin login).
