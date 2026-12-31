/*
  SEA SOURCED ARTS: THE CATALOG
  The edit page changes this file, so get the latest version (git pull) before
  changing it by hand. Keep the quotation marks and commas where they are.

  contactEmail is where buyers write, and everyone can see it. payWith says how they pay.
  featured lists the ids shown in the large photo at the top of the page.
  artistText is the text under "Meet the Artist", one paragraph per line.
  pieces are shown in this order. In each piece:
    id never changes, because visitors' saved hearts use it.
    image is the main photo, and photos lists more of the same piece. The files are
    in assets, with small copies in assets/thumbs.
    heroImage is an optional wide photo for the top of the page.
    photoFocus is the part of the main photo to keep when it's cropped: across, then down.
    alt describes the main photo for people who can't see it.
    sold true means sold. hidden true keeps the piece off the website.
    sample true means preview art that can't be bought.
    checkoutUrl is an optional https:// payment link that replaces the email button.
*/

window.SEA_SOURCED_ARTS = {
  "contactEmail": "rosestherapist@gmail.com",
  "payWith": "Venmo or Zelle",
  "artistText": [
    "Inspired by miles and miles of beach walks along the East Coast, from the shores of Massachusetts to the southernmost reaches of the Florida Keys, each piece of artwork begins with a found treasure.",
    "Every shell, piece of sea glass, and natural element incorporated into the artwork has been personally discovered during these beach walks, then thoughtfully repurposed into something new.",
    "Canvas backgrounds are typically hand-painted in watercolor, sometimes acrylic, creating the perfect setting for these one-of-a-kind coastal creations.",
    "Each piece tells a little story of the sea, bringing together nature, creativity, and the beauty of things discovered along the shore. No two pieces are ever exactly alike."
  ],
  "artistPhotoIsSample": false,
  "featured": [
    "shell-starfish",
    "walk-on-the-beach",
    "golden-fish"
  ],
  "pieces": [
    {
      "title": "Lobster",
      "id": "lobster",
      "image": "piece-my8y61qm.jpg",
      "photos": [],
      "alt": "",
      "category": "Wall art",
      "description": "Hand painted lobster and canvas repurposing muscle shells and other materials sourced on beach",
      "dimensions": "",
      "price": "",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Shell Starfish",
      "id": "shell-starfish",
      "image": "shell-starfish-1.jpg",
      "photos": [
        "shell-starfish-2.jpg",
        "shell-starfish-3.jpg",
        "shell-starfish-4.jpg"
      ],
      "heroImage": "shell-starfish-wide.jpg",
      "alt": "Starfish shape covered in round spiral shells, sand dollars and small orange and gold shells.",
      "category": "Objects",
      "description": "Round spiral shells, sand dollars and bits of orange and gold cover this starfish from tip to tip.",
      "dimensions": "24 inches",
      "price": "$175",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Shell Bouquet",
      "id": "shell-bouquet",
      "image": "shell-bouquet-1.jpg",
      "photos": [
        "shell-bouquet-2.jpg"
      ],
      "alt": "Five flowers made of scallop shells on twig stems in an oyster shell vase, on a teal canvas.",
      "category": "Wall art",
      "description": "Five scallop shell flowers on real twig stems, gathered in an oyster shell vase. The canvas is painted in teal swirls.",
      "dimensions": "8 x 10 inches",
      "price": "$39",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Walk on the Beach",
      "id": "walk-on-the-beach",
      "image": "walk-on-the-beach-1.jpg",
      "photos": [
        "walk-on-the-beach-2.jpg",
        "walk-on-the-beach-3.jpg"
      ],
      "heroImage": "walk-on-the-beach-wide.jpg",
      "alt": "Two figures made of shells and stone holding hands on orange sand beside a teal sea and swirling blue sky.",
      "category": "Wall art",
      "description": "Two people made of shells and stone hold hands at the water’s edge, with rolling waves behind them and a swirling blue sky above.",
      "dimensions": "8 x 10 inches",
      "price": "$65",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Golden Fish",
      "id": "golden-fish",
      "image": "golden-fish-1.jpg",
      "photos": [
        "golden-fish-2.jpg",
        "golden-fish-3.jpg"
      ],
      "heroImage": "golden-fish-wide.jpg",
      "alt": "Fish made of orange, gold and cream shells on a swirling blue background, with a large pearly shell for a tail.",
      "category": "Wall art",
      "description": "A fish made of orange, gold and pearly shells, set on swirls of blue. Its shell tail reaches past the edge of the picture.",
      "dimensions": "8 x 10 inches",
      "price": "$49",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Beach Glass Mermaid",
      "id": "beach-glass-mermaid",
      "image": "beach-glass-mermaid-1.jpg",
      "photos": [
        "beach-glass-mermaid-2.jpg"
      ],
      "alt": "Mermaid with golden shell hair and a tail of green, white and blue beach glass on a painted sea and sky.",
      "category": "Wall art",
      "description": "Her hair is a golden shell and her tail is green, white and blue beach glass, ending in a shell fin. She swims through a painted sea and sky.Hand painted canvas.",
      "dimensions": "8 x 10 inches",
      "price": "$75",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Sand Dollar Star",
      "id": "sand-dollar-star",
      "image": "sand-dollar-star-1.jpg",
      "photos": [
        "sand-dollar-star-2.jpg",
        "sand-dollar-star-3.jpg",
        "sand-dollar-star-4.jpg"
      ],
      "alt": "Star covered in sand dollars, scallops and spiral shells in white, cream and purple.",
      "category": "Objects",
      "description": "A star covered in sand dollars, scallops and weathered spiral shells, in white, cream and soft purple.",
      "dimensions": "11 inches",
      "price": "$79",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Evening Walk",
      "id": "evening-walk",
      "image": "evening-walk-1.jpg",
      "photos": [
        "evening-walk-2.jpg"
      ],
      "alt": "Two figures made of stones and shells holding hands in tall green grass under a swirling blue and purple sky.",
      "category": "Wall art",
      "description": "Two figures made of stones and shells walk hand in hand through tall grass under a swirling blue and purple sky. Small pink gems and pearly beads add some sparkle.",
      "dimensions": "About 9 x 12 inches",
      "price": "$65",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Green-Tailed Bird",
      "id": "green-tailed-bird",
      "image": "green-tailed-bird-1.jpg",
      "photos": [
        "green-tailed-bird-2.jpg",
        "green-tailed-bird-3.jpg"
      ],
      "alt": "Small blue painted shell bird with a green beach glass tail, standing on a cork with a white shell base.",
      "category": "Objects",
      "description": "A little blue bird made from a painted shell, with a green beach glass tail. It stands on a twine-wrapped cork with a white shell for a base.",
      "dimensions": "About 5 inches tall",
      "price": "$28",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Gone Fishing",
      "id": "gone-fishing",
      "image": "gone-fishing-1.jpg",
      "photos": [
        "gone-fishing-2.jpg"
      ],
      "alt": "Painted shell fish hanging from a curved twig fishing rod, on a canvas with bands of sky blue, deep blue and turquoise.",
      "category": "Wall art",
      "description": "A painted shell fish hangs from a rod made of a curved twig and a wire line. Bands of sky, deep blue and turquoise fill the canvas.",
      "dimensions": "About 9 x 12 inches",
      "price": "$45",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Shell Orchids",
      "id": "shell-orchids",
      "image": "shell-orchids-1.jpg",
      "photos": [
        "shell-orchids-2.jpg"
      ],
      "alt": "Orchid-like flowers made of purple and white shell pieces with green beach glass leaves on a plain white canvas.",
      "category": "Wall art",
      "description": "Purple and white shell pieces become orchids, with green beach glass leaves and a shell for the pot. The canvas is left plain so the colors stand out.",
      "dimensions": "About 11 x 14 inches",
      "price": "$65",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Purple Reef Hook Rack",
      "id": "purple-reef-hook-rack",
      "image": "purple-reef-hook-rack-1.jpg",
      "photos": [
        "purple-reef-hook-rack-2.jpg",
        "purple-reef-hook-rack-3.jpg",
        "purple-reef-hook-rack-4.jpg",
        "purple-reef-hook-rack-5.jpg",
        "purple-reef-hook-rack-6.jpg"
      ],
      "alt": "Long piece of whitewashed wood in purple netting, with a large purple spiral shell, two white hooks and three painted shell fish.",
      "category": "Objects",
      "description": "Created entirely from treasures found along the shore, this one-of-a-kind piece brings together weathered driftwood, beach-found netting, and broken seashells transformed into charming fish. Each fish is individually shaped and hand-painted, giving new life to materials naturally gathered from the beach. A unique celebration of coastal beauty, creativity, and the art of giving discarded treasures a second life.",
      "dimensions": "About 24 inches long",
      "price": "$49",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Blue Blossoms",
      "id": "blue-blossoms",
      "image": "blue-blossoms-1.jpg",
      "photos": [
        "blue-blossoms-2.jpg"
      ],
      "alt": "Raised flower made of blue painted shells with a yellow center, on a canvas of painted blue and yellow flowers.",
      "category": "Wall art",
      "description": "One raised flower made of painted blue shells, with a yellow center, sits among painted blue and yellow blooms.",
      "dimensions": "5 x 7 inches",
      "price": "$24",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Deep Blue Fish",
      "id": "deep-blue-fish",
      "image": "deep-blue-fish-1.jpg",
      "photos": [
        "deep-blue-fish-2.jpg",
        "deep-blue-fish-3.jpg",
        "deep-blue-fish-4.jpg"
      ],
      "alt": "Fish made of glossy blue and green painted shells on a deep blue canvas with a soft white border.",
      "category": "Wall art",
      "description": "Shells painted in glossy blues and greens make a fish on a deep blue background, with a soft white border around the edge.",
      "dimensions": "About 9 x 12 inches",
      "price": "$42",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "The Blue Handbag",
      "id": "blue-handbag",
      "image": "blue-handbag-1.jpg",
      "photos": [
        "blue-handbag-2.jpg"
      ],
      "alt": "Figure with bright yellow hair, a striped shell skirt and a deep blue glass handbag, on a narrow sky-blue panel with a gold edge.",
      "category": "Wall art",
      "description": "All dressed up, with bright yellow hair, a striped shell skirt and a deep blue glass handbag. Set on a narrow sky-blue panel with a gold edge.",
      "dimensions": "About 4 x 10 inches",
      "price": "$40",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Blue-Tailed Bird",
      "id": "blue-tailed-bird",
      "image": "blue-tailed-bird-1.jpg",
      "photos": [],
      "alt": "Small blue painted shell bird with a deep blue beach glass tail, standing on a cork with a gray and white shell base.",
      "category": "Objects",
      "description": "A little blue bird made from a painted shell, with a deep blue beach glass tail. It stands on a twine-wrapped cork with a shell for a base.",
      "dimensions": "About 4.5 inches tall",
      "price": "$17",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    },
    {
      "title": "Driftwood Fish",
      "id": "driftwood-fish",
      "image": "driftwood-fish-1.jpg",
      "photos": [
        "driftwood-fish-2.jpg",
        "driftwood-fish-3.jpg"
      ],
      "alt": "Small shell fish on a long piece of driftwood decorated with rope, sand dollars and spiral shells.",
      "category": "Objects",
      "description": "A little fish made of shells swims along a piece of weathered driftwood, with rope, sand dollars and spiral shells around it.",
      "dimensions": "About 24 inches long",
      "price": "$75",
      "sold": false,
      "sample": false,
      "checkoutUrl": ""
    }
  ]
};
