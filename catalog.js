/*
  SEA SOURCED ARTS: THE CATALOG
  This is the only file you need to edit to change the art.
  Each piece sits between { and }, with a comma after the }.
  Keep the quotation marks and commas where they are, and save a copy first.

  title         The name of the piece.
  id            A short, unique name with no spaces. Don't change it later,
                because visitors' saved hearts use it.
  image         The main photo's file name. Put photos in the "assets" folder.
  photos        Optional. More photos of the same piece, in order.
  alt           One sentence describing the main photo for people who can't see it.
  photoFocus    Optional. Which part to keep when the main photo is cropped:
                left to right, then top to bottom. "50% 50%" is the middle.
  heroImage     Optional. A wide photo used only at the top of the page.
  category      "Wall art" or "Objects".
  description   A sentence or two about the piece.
  dimensions    Optional, such as "16 x 20 in". Leave "" to hide it.
  price         Optional, such as "$180". Leave "" to hide it.
  sold          true or false. No quotation marks.
  sample        true means preview art that can't be bought.
                false means a real piece. No quotation marks.
  checkoutUrl   This piece's own checkout link, starting with https://
                Every piece needs a different link.

  The checkout button appears only when sample is false, sold is false and
  checkoutUrl is a proper https:// link that no other piece uses.
*/

window.SEA_SOURCED_ARTS = {

  // The large photo at the top of the page rotates through these ids, in order.
  featured: ["shell-starfish", "walk-on-the-beach", "golden-fish"],

  // Set to true only if the photo in "The artist" section isn't a real one.
  artistPhotoIsSample: false,

  // The collection shows the pieces in this order.
  pieces: [
    {
      title: "Shell Starfish",
      id: "shell-starfish",
      image: "shell-starfish-1.jpg",
      photos: ["shell-starfish-2.jpg", "shell-starfish-3.jpg", "shell-starfish-4.jpg"],
      heroImage: "shell-starfish-wide.jpg",
      alt: "Starfish shape covered in round spiral shells, sand dollars and small orange and gold shells.",
      category: "Objects",
      description: "Round spiral shells, sand dollars and bits of orange and gold cover this starfish from tip to tip.",
      dimensions: "",
      price: "$165",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Shell Bouquet",
      id: "shell-bouquet",
      image: "shell-bouquet-1.jpg",
      photos: ["shell-bouquet-2.jpg"],
      alt: "Five flowers made of scallop shells on twig stems in an oyster shell vase, on a teal canvas.",
      category: "Wall art",
      description: "Five scallop shell flowers on real twig stems, gathered in an oyster shell vase. The canvas is painted in teal swirls.",
      dimensions: "",
      price: "$75",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Walk on the Beach",
      id: "walk-on-the-beach",
      image: "walk-on-the-beach-1.jpg",
      photos: ["walk-on-the-beach-2.jpg", "walk-on-the-beach-3.jpg"],
      heroImage: "walk-on-the-beach-wide.jpg",
      alt: "Two figures made of shells and stone holding hands on orange sand beside a teal sea and swirling blue sky.",
      category: "Wall art",
      description: "Two people made of shells and stone hold hands at the water’s edge, with rolling waves behind them and a swirling blue sky above.",
      dimensions: "",
      price: "$95",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Golden Fish",
      id: "golden-fish",
      image: "golden-fish-1.jpg",
      photos: ["golden-fish-2.jpg", "golden-fish-3.jpg"],
      heroImage: "golden-fish-wide.jpg",
      alt: "Fish made of orange, gold and cream shells on a swirling blue background, with a large pearly shell for a tail.",
      category: "Wall art",
      description: "A fish made of orange, gold and pearly shells, set on swirls of blue. Its shell tail reaches past the edge of the picture.",
      dimensions: "",
      price: "$85",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Beach Glass Mermaid",
      id: "beach-glass-mermaid",
      image: "beach-glass-mermaid-1.jpg",
      photos: ["beach-glass-mermaid-2.jpg"],
      alt: "Mermaid with golden shell hair and a tail of green, white and blue beach glass on a painted sea and sky.",
      category: "Wall art",
      description: "Her hair is a golden shell and her tail is green, white and blue beach glass, ending in a shell fin. She swims through a painted sea and sky.",
      dimensions: "",
      price: "$95",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Painted Lobster",
      id: "painted-lobster",
      image: "painted-lobster-1.jpg",
      photos: ["painted-lobster-2.jpg", "painted-lobster-3.jpg", "painted-lobster-4.jpg"],
      alt: "Red lobster made of painted shells and smooth stones, with mussel shell claws, on a turquoise canvas.",
      category: "Wall art",
      description: "Painted shells and smooth stones make the body, mussel shells make the claws, and turquoise swirls fill the canvas.",
      dimensions: "",
      price: "$95",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Sand Dollar Star",
      id: "sand-dollar-star",
      image: "sand-dollar-star-1.jpg",
      photos: ["sand-dollar-star-2.jpg", "sand-dollar-star-3.jpg", "sand-dollar-star-4.jpg"],
      alt: "Star covered in sand dollars, scallops and spiral shells in white, cream and purple.",
      category: "Objects",
      description: "A star covered in sand dollars, scallops and weathered spiral shells, in white, cream and soft purple.",
      dimensions: "",
      price: "$145",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Evening Walk",
      id: "evening-walk",
      image: "evening-walk-1.jpg",
      photos: ["evening-walk-2.jpg"],
      alt: "Two figures made of stones and shells holding hands in tall green grass under a swirling blue and purple sky.",
      category: "Wall art",
      description: "Two figures made of stones and shells walk hand in hand through tall grass under a swirling blue and purple sky. Small pink gems and pearly beads add some sparkle.",
      dimensions: "",
      price: "$95",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Green-Tailed Bird",
      id: "green-tailed-bird",
      image: "green-tailed-bird-1.jpg",
      photos: ["green-tailed-bird-2.jpg", "green-tailed-bird-3.jpg"],
      alt: "Small blue painted shell bird with a green beach glass tail, standing on a cork with a white shell base.",
      category: "Objects",
      description: "A little blue bird made from a painted shell, with a green beach glass tail. It stands on a twine-wrapped cork with a white shell for a base.",
      dimensions: "",
      price: "$35",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Midnight Fish",
      id: "midnight-fish",
      image: "midnight-fish-1.jpg",
      photos: ["midnight-fish-2.jpg", "midnight-fish-3.jpg"],
      alt: "Fish made of dark, shimmery shells touched with gold, with pale shell fins, on a sea-blue canvas.",
      category: "Wall art",
      description: "Dark, shimmery shells touched with gold make the body, with pale shell fins and a bright pink mouth. The canvas is painted sea blue.",
      dimensions: "",
      price: "$85",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Gone Fishing",
      id: "gone-fishing",
      image: "gone-fishing-1.jpg",
      photos: ["gone-fishing-2.jpg"],
      alt: "Painted shell fish hanging from a curved twig fishing rod, on a canvas with bands of sky blue, deep blue and turquoise.",
      category: "Wall art",
      description: "A painted shell fish hangs from a rod made of a curved twig and a wire line. Bands of sky, deep blue and turquoise fill the canvas.",
      dimensions: "",
      price: "$65",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Shell Orchids",
      id: "shell-orchids",
      image: "shell-orchids-1.jpg",
      photos: ["shell-orchids-2.jpg"],
      alt: "Orchid-like flowers made of purple and white shell pieces with green beach glass leaves on a plain white canvas.",
      category: "Wall art",
      description: "Purple and white shell pieces become orchids, with green beach glass leaves and a shell for the pot. The canvas is left plain so the colors stand out.",
      dimensions: "",
      price: "$65",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Purple Reef Hook Rack",
      id: "purple-reef-hook-rack",
      image: "purple-reef-hook-rack-1.jpg",
      photos: ["purple-reef-hook-rack-2.jpg", "purple-reef-hook-rack-3.jpg", "purple-reef-hook-rack-4.jpg", "purple-reef-hook-rack-5.jpg", "purple-reef-hook-rack-6.jpg"],
      alt: "Long piece of whitewashed wood in purple netting, with a large purple spiral shell, two white hooks and three painted shell fish.",
      category: "Objects",
      description: "Whitewashed wood wrapped in purple netting, with two white hooks, three little shell fish and a large purple spiral shell at one end.",
      dimensions: "",
      price: "$85",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Blue Blossoms",
      id: "blue-blossoms",
      image: "blue-blossoms-1.jpg",
      photos: ["blue-blossoms-2.jpg"],
      alt: "Raised flower made of blue painted shells with a yellow center, on a canvas of painted blue and yellow flowers.",
      category: "Wall art",
      description: "One raised flower made of painted blue shells, with a yellow center, sits among painted blue and yellow blooms.",
      dimensions: "",
      price: "$55",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Deep Blue Fish",
      id: "deep-blue-fish",
      image: "deep-blue-fish-1.jpg",
      photos: ["deep-blue-fish-2.jpg", "deep-blue-fish-3.jpg", "deep-blue-fish-4.jpg"],
      alt: "Fish made of glossy blue and green painted shells on a deep blue canvas with a soft white border.",
      category: "Wall art",
      description: "Shells painted in glossy blues and greens make a fish on a deep blue background, with a soft white border around the edge.",
      dimensions: "",
      price: "$85",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "The Blue Handbag",
      id: "blue-handbag",
      image: "blue-handbag-1.jpg",
      photos: ["blue-handbag-2.jpg"],
      alt: "Figure with bright yellow hair, a striped shell skirt and a deep blue glass handbag, on a narrow sky-blue panel with a gold edge.",
      category: "Wall art",
      description: "All dressed up, with bright yellow hair, a striped shell skirt and a deep blue glass handbag. Set on a narrow sky-blue panel with a gold edge.",
      dimensions: "",
      price: "$75",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Blue-Tailed Bird",
      id: "blue-tailed-bird",
      image: "blue-tailed-bird-1.jpg",
      photos: [],
      alt: "Small blue painted shell bird with a deep blue beach glass tail, standing on a cork with a gray and white shell base.",
      category: "Objects",
      description: "A little blue bird made from a painted shell, with a deep blue beach glass tail. It stands on a twine-wrapped cork with a shell for a base.",
      dimensions: "",
      price: "$35",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Beach Glass Tree",
      id: "beach-glass-tree",
      image: "beach-glass-tree-1.jpg",
      photos: ["beach-glass-tree-2.jpg"],
      alt: "Tree made of beach glass, with green, white and clear pieces for leaves and brown pieces for the trunk, on a white canvas.",
      category: "Wall art",
      description: "Green, white and clear beach glass fans out like leaves above a trunk of warm brown glass, on a plain white canvas.",
      dimensions: "",
      price: "$55",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Out for a Walk",
      id: "out-for-a-walk",
      image: "out-for-a-walk-1.jpg",
      photos: ["out-for-a-walk-2.jpg", "out-for-a-walk-3.jpg"],
      alt: "Woman with a beach glass handbag holding a child’s hand, both made of stone, shell and twigs, on a swirling green canvas.",
      category: "Wall art",
      description: "A woman with a beach glass handbag holds a child’s hand. They’re made of stone, shell and twigs, with a few beads and sequins, on swirls of green.",
      dimensions: "",
      price: "$75",
      sold: false,
      sample: false,
      checkoutUrl: ""
    },
    {
      title: "Driftwood Fish",
      id: "driftwood-fish",
      image: "driftwood-fish-1.jpg",
      photos: ["driftwood-fish-2.jpg", "driftwood-fish-3.jpg"],
      alt: "Small shell fish on a long piece of driftwood decorated with rope, sand dollars and spiral shells.",
      category: "Objects",
      description: "A little fish made of shells swims along a piece of weathered driftwood, with rope, sand dollars and spiral shells around it.",
      dimensions: "",
      price: "$75",
      sold: false,
      sample: false,
      checkoutUrl: ""
    }
  ]
};
