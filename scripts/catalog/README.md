# Best-seller products with pictures

`best-sellers.json` is a list of 30 real toys that other Pakistani toy shops stock widely, each with a picture already
uploaded to this shop's Cloudinary account (`toytale/products/<slug>`) and the exact body the admin's "add a product"
route takes (`payload`). `notes` says where each toy and picture came from. `import-in-admin.js` adds them to the shop.

## Where this came from

The owner's research sheet has three tabs: **Websites** (about 67 shops with traffic estimates), **Products** (49,660 listings
with price, stock and a link to the product page on the other shop) and **Price comparison** (1,032 toys matched across shops).
It has **no sales numbers and no pictures**. So "best seller" here is a proxy: the same product is listed by the most shops
(only 83 toys are stocked by three or more). The 30 are the best of those that fit ToyTale (educational, baby, building,
art, puzzles, board games) and that have a clean product photo.

The pictures were taken from the product pages linked in the sheet (the main photo, one per toy). **They belong to those
shops or brands.** `notes.source_page` and `notes.source_image` say where each came from, so any of them can be replaced by the
shop's own or the supplier's photo (Admin > Products > Edit > picture) or removed. Pictures with another shop's banner or
watermark were left out.

## What is a placeholder (the owner must fill in)

* **Price**: the median of the shops' prices, rounded to Rs 10. Not a recommendation.
* **Stock 0 and hidden**: nothing is for sale until the owner sets stock and publishes.
* **Age range**: the age printed on the box photo where visible, otherwise a default for the category. Check it.
* **Material, description, "what is in the box"**: "To be confirmed" and a plain sentence. No facts were invented.
* **Brand**: all use the new generic brand `other` ("Other brands"); the real maker is in the product name.
* No "Best seller" badge is set: the shop has sold none of these yet.

## How to add them to the shop

1. The live site must have the commit that adds the `other` brand (`src/data/catalog/taxonomy.ts`), otherwise the shop refuses the brand.
2. Log in to the admin, open `/admin/products`, press F12 (Console), paste `import-in-admin.js`, press Enter.
3. Run it again any time: toys that already exist are skipped. Set `PUBLISH = true` at the top to show them in the shop at once.

## How it was checked

All 30 bodies pass the shop's real product schema (`productInputSchema`, including the picture-address rule and a negative
control that rejects a wrong brand, a non-Cloudinary picture and an unknown category). All 30 Cloudinary addresses answer as
images. The paste script was run against a fake admin API twice: 30 added, then 30 skipped. **Nothing was written to the real
database** (that needs the owner's admin login).
