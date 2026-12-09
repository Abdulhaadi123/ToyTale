// ToyTale: add the 30 best-seller products (with their pictures) to the shop.
//
// HOW TO RUN (about one minute):
//   1. Log in to the shop's admin and open  /admin/products  on the site you want to change.
//   2. Press F12, open the "Console" tab, paste this whole file, press Enter.
//   3. Watch the lines it prints. Run it again any time: products that already exist are skipped.
//
// It uses your own admin login (nothing is sent anywhere else) and the shop's normal "add a product" checks.
// The pictures are already on Cloudinary; each product is linked to its picture here.

const PUBLISH = false; // false = added as hidden drafts (recommended: set the real price and stock first, then show them)
const STOCK = 0;       // units in stock for every new product; change it per product later in Admin > Inventory

const PRODUCTS = [
 {
  "name": "WinFun Jungle Learning Board",
  "slug": "winfun-jungle-learning-board",
  "tag": "Educational toy",
  "brand": "other",
  "cats": [
   "educational-toys",
   "baby-toddler"
  ],
  "age": [
   1.5,
   4
  ],
  "price": 4650,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "WinFun Jungle Learning Board. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813608/toytale/products/winfun-jungle-learning-board.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Animal Pals Soft Blocks",
  "slug": "winfun-animal-pals-soft-blocks",
  "tag": "Building toy",
  "brand": "other",
  "cats": [
   "building-blocks",
   "baby-toddler"
  ],
  "age": [
   3,
   8
  ],
  "price": 3350,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Animal Pals Soft Blocks. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813608/toytale/products/winfun-animal-pals-soft-blocks.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Easy Grasp Rattle Ball",
  "slug": "winfun-easy-grasp-rattle-ball",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "sensory-toys"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 1000,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Easy Grasp Rattle Ball. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813609/toytale/products/winfun-easy-grasp-rattle-ball.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "UNO Spin Card Game",
  "slug": "uno-spin-card-game",
  "tag": "Board game toy",
  "brand": "other",
  "cats": [
   "board-games"
  ],
  "age": [
   6,
   14
  ],
  "price": 2420,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "UNO Spin Card Game. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813609/toytale/products/uno-spin-card-game.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Groovy Baby Bongo",
  "slug": "winfun-groovy-baby-bongo",
  "tag": "Musical toy",
  "brand": "other",
  "cats": [
   "musical-toys",
   "baby-toddler"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 4850,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Groovy Baby Bongo. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813610/toytale/products/winfun-groovy-baby-bongo.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Shake N Dance Pals - Crab",
  "slug": "winfun-shake-n-dance-pals-crab",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "sensory-toys"
  ],
  "age": [
   0.25,
   2
  ],
  "price": 4470,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Shake N Dance Pals - Crab. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813610/toytale/products/winfun-shake-n-dance-pals-crab.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Write 'N Draw Learning Board",
  "slug": "winfun-write-n-draw-learning-board",
  "tag": "Educational toy",
  "brand": "other",
  "cats": [
   "educational-toys",
   "creative-art-toys"
  ],
  "age": [
   3,
   7
  ],
  "price": 8520,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Write 'N Draw Learning Board. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813611/toytale/products/winfun-write-n-draw-learning-board.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "37 Keys Electronic Keyboard",
  "slug": "37-keys-electronic-keyboard",
  "tag": "Musical toy",
  "brand": "other",
  "cats": [
   "musical-toys"
  ],
  "age": [
   3,
   8
  ],
  "price": 2740,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "37 Keys Electronic Keyboard. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813611/toytale/products/37-keys-electronic-keyboard.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Projector Painting",
  "slug": "projector-painting",
  "tag": "Creative & art toy",
  "brand": "other",
  "cats": [
   "creative-art-toys"
  ],
  "age": [
   3,
   10
  ],
  "price": 3450,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Projector Painting. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813612/toytale/products/projector-painting.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Spin & Pull Snail",
  "slug": "winfun-spin-and-pull-snail",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "preschool-toys"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 4990,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Spin & Pull Snail. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813613/toytale/products/winfun-spin-and-pull-snail.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Time For Fun Learning Clock",
  "slug": "winfun-time-for-fun-learning-clock",
  "tag": "Educational toy",
  "brand": "other",
  "cats": [
   "educational-toys",
   "baby-toddler"
  ],
  "age": [
   3,
   7
  ],
  "price": 4950,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Time For Fun Learning Clock. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813613/toytale/products/winfun-time-for-fun-learning-clock.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "WinFun Baby's Learning Pad",
  "slug": "winfun-babys-learning-pad",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "educational-toys"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 3500,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "WinFun Baby's Learning Pad. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813614/toytale/products/winfun-babys-learning-pad.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "120 Pcs Wooden Colorful Domino Blocks",
  "slug": "120-pcs-wooden-colorful-domino-blocks",
  "tag": "Wooden toy",
  "brand": "other",
  "cats": [
   "wooden-toys",
   "building-blocks"
  ],
  "age": [
   3,
   8
  ],
  "price": 1300,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "120 Pcs Wooden Colorful Domino Blocks. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813614/toytale/products/120-pcs-wooden-colorful-domino-blocks.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Winfun Wobble Cake Stacker",
  "slug": "winfun-wobble-cake-stacker",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 1450,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Winfun Wobble Cake Stacker. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813615/toytale/products/winfun-wobble-cake-stacker.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Happy Ball Pit Baby Activity Gym",
  "slug": "happy-ball-pit-baby-activity-gym",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 6290,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Happy Ball Pit Baby Activity Gym. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813615/toytale/products/happy-ball-pit-baby-activity-gym.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Play-Doh Shape And Learn Numbers And Counting",
  "slug": "play-doh-shape-and-learn-numbers-and-counting",
  "tag": "Creative & art toy",
  "brand": "other",
  "cats": [
   "creative-art-toys",
   "educational-toys"
  ],
  "age": [
   3,
   10
  ],
  "price": 2430,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Play-Doh Shape And Learn Numbers And Counting. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813616/toytale/products/play-doh-shape-and-learn-numbers-and-counting.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Soft Squeezy Builder Blocks Set",
  "slug": "soft-squeezy-builder-blocks-set",
  "tag": "Building toy",
  "brand": "other",
  "cats": [
   "building-blocks",
   "baby-toddler"
  ],
  "age": [
   3,
   8
  ],
  "price": 5220,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Soft Squeezy Builder Blocks Set. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813616/toytale/products/soft-squeezy-builder-blocks-set.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "VTech Peek & Play Baby Book",
  "slug": "vtech-peek-and-play-baby-book",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "educational-toys"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 6590,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "VTech Peek & Play Baby Book. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813617/toytale/products/vtech-peek-and-play-baby-book.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Tinnies Play Gym T702 E-C",
  "slug": "tinnies-play-gym-t702-e-c",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 8100,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Tinnies Play Gym T702 E-C. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813617/toytale/products/tinnies-play-gym-t702-e-c.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Tinnies Play Gym T703 E-C",
  "slug": "tinnies-play-gym-t703-e-c",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 8100,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Tinnies Play Gym T703 E-C. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813618/toytale/products/tinnies-play-gym-t703-e-c.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Art Painting Projector Drawing Board Table",
  "slug": "art-painting-projector-drawing-board-table",
  "tag": "Creative & art toy",
  "brand": "other",
  "cats": [
   "creative-art-toys"
  ],
  "age": [
   3,
   10
  ],
  "price": 2980,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Art Painting Projector Drawing Board Table. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813619/toytale/products/art-painting-projector-drawing-board-table.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "3D Pen Filament Pack Of 10 Assorted Colors",
  "slug": "3d-pen-filament-pack-of-10-assorted-colors",
  "tag": "Creative & art toy",
  "brand": "other",
  "cats": [
   "creative-art-toys"
  ],
  "age": [
   3,
   10
  ],
  "price": 1070,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "3D Pen Filament Pack Of 10 Assorted Colors. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813619/toytale/products/3d-pen-filament-pack-of-10-assorted-colors.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Wind-Up Countdown Puzzle Challenge – Fast-Paced Timed Strategy Board Game",
  "slug": "wind-up-countdown-puzzle-challenge-fast-paced-timed-strategy-board-gam",
  "tag": "Puzzle toy",
  "brand": "other",
  "cats": [
   "puzzle-games"
  ],
  "age": [
   6,
   12
  ],
  "price": 1750,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Wind-Up Countdown Puzzle Challenge – Fast-Paced Timed Strategy Board Game. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813620/toytale/products/wind-up-countdown-puzzle-challenge-fast-paced-timed-strategy-board-gam.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Hot Wheels - Steam Balance Shift",
  "slug": "hot-wheels-steam-balance-shift",
  "tag": "STEM toy",
  "brand": "other",
  "cats": [
   "stem-toys"
  ],
  "age": [
   6,
   12
  ],
  "price": 16620,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Hot Wheels - Steam Balance Shift. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813620/toytale/products/hot-wheels-steam-balance-shift.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Home Pasta Maker",
  "slug": "home-pasta-maker",
  "tag": "Pretend play toy",
  "brand": "other",
  "cats": [
   "pretend-play"
  ],
  "age": [
   3,
   8
  ],
  "price": 11320,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Home Pasta Maker. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813621/toytale/products/home-pasta-maker.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Baby Stacking Toys with Light and Sound",
  "slug": "baby-stacking-toys-with-light-and-sound",
  "tag": "Baby & toddler toy",
  "brand": "other",
  "cats": [
   "baby-toddler",
   "building-blocks"
  ],
  "age": [
   0.5,
   3
  ],
  "price": 4560,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Baby Stacking Toys with Light and Sound. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813621/toytale/products/baby-stacking-toys-with-light-and-sound.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "PlayGo Letter Dough Kit",
  "slug": "playgo-letter-dough-kit",
  "tag": "Creative & art toy",
  "brand": "other",
  "cats": [
   "creative-art-toys",
   "educational-toys"
  ],
  "age": [
   3,
   10
  ],
  "price": 4170,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "PlayGo Letter Dough Kit. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813622/toytale/products/playgo-letter-dough-kit.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Fruit Clip Bead Calculation Toy",
  "slug": "fruit-clip-bead-calculation-toy",
  "tag": "Educational toy",
  "brand": "other",
  "cats": [
   "educational-toys",
   "montessori-toys"
  ],
  "age": [
   3,
   7
  ],
  "price": 2500,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Fruit Clip Bead Calculation Toy. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813622/toytale/products/fruit-clip-bead-calculation-toy.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Wooden Acrylic Rainbow Blocks",
  "slug": "wooden-acrylic-rainbow-blocks",
  "tag": "Wooden toy",
  "brand": "other",
  "cats": [
   "wooden-toys",
   "building-blocks"
  ],
  "age": [
   3,
   8
  ],
  "price": 7690,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Wooden Acrylic Rainbow Blocks. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813623/toytale/products/wooden-acrylic-rainbow-blocks.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 },
 {
  "name": "Wooden Emoji Tic Tac Toe Tache Board Game",
  "slug": "wooden-emoji-tic-tac-toe-tache-board-game",
  "tag": "Wooden toy",
  "brand": "other",
  "cats": [
   "wooden-toys",
   "board-games"
  ],
  "age": [
   3,
   8
  ],
  "price": 2930,
  "stock": 0,
  "skills": [],
  "purposes": [],
  "desc": "Wooden Emoji Tic Tac Toe Tache Board Game. Product details are being added; ask us for the age range, size and what is in the box.",
  "box": [],
  "mat": "To be confirmed",
  "photo": {
   "src": "https://res.cloudinary.com/vwlgjuku/image/upload/v1796813623/toytale/products/wooden-emoji-tic-tac-toe-tache-board-game.jpg",
   "focus": {
    "x": 50,
    "y": 50,
    "zoom": 1
   }
  },
  "trending": false,
  "bestseller": false,
  "published": false
 }
];

(async () => {
  const call = async (path, init) => {
    const res = await fetch(path, { credentials: "same-origin", ...init, headers: { "content-type": "application/json" } });
    let json = null;
    try { json = await res.json(); } catch {}
    return { status: res.status, json };
  };
  const list = await call("/api/admin/products");
  if (list.status !== 200) {
    console.error("This page is not signed in as the shop admin (status " + list.status + "). Log in at /login, open /admin/products, and run it again.");
    return;
  }
  const have = new Set(list.json.products.flatMap((p) => [p.slug, String(p.name).toLowerCase()]));
  let added = 0, skipped = 0, failed = 0;
  for (const product of PRODUCTS) {
    if (have.has(product.slug) || have.has(product.name.toLowerCase())) { skipped++; console.log("skipped (already there):", product.name); continue; }
    const body = JSON.stringify({ ...product, published: PUBLISH, stock: STOCK });
    const res = await call("/api/admin/products", { method: "POST", body });
    if (res.status === 201) { added++; console.log("added:", product.name); }
    else {
      failed++;
      const msg = res.json && res.json.error ? res.json.error.message + " " + JSON.stringify(res.json.error.fields || {}) : "status " + res.status;
      console.error("FAILED:", product.name, "->", msg);
      if (res.status === 422 && /brand/i.test(msg)) { console.error("The shop does not know the brand 'other' yet: this site has not got the latest code. Stop here."); break; }
      if (res.status === 401 || res.status === 403) break;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log("Done. added " + added + ", skipped " + skipped + ", failed " + failed + ". Reload /admin/products to see them.");
})();
