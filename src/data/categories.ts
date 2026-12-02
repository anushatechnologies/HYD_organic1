import { Category } from "@/types";

export const CATEGORIES: Category[] = [
  {
    id: "cat-1",
    slug: "vegetables",
    name: "Fresh Vegetables",
    localSubtitle: "Daily Telangana harvest",
    description:
      "Seasonal gourds, country tomatoes, tender okra, and heirloom brinjals picked before dawn from small farms around Vikarabad and Chevella.",
    image: "/images/cat-vegetables.jpg",
    accentColor: "#E2EBD4",
    featured: true,
  },
  {
    id: "cat-2",
    slug: "leafy-greens",
    name: "Leafy Greens & Herbs",
    localSubtitle: "Gongura, palak & aromatics",
    description:
      "Crisp red-stemmed gongura, baby palak, coriander, and curry leaves harvested in cool morning hours and packed in breathable wraps.",
    image: "/images/cat-greens.jpg",
    accentColor: "#DCE7CE",
    featured: true,
  },
  {
    id: "cat-3",
    slug: "seasonal-fruits",
    name: "Seasonal Fruits",
    localSubtitle: "Tree-ripened & orchard fresh",
    description:
      "Naturally ripened Bhagwa pomegranates, pink guavas, and sweet Yelakki bananas sourced directly from Deccan orchards.",
    image: "/images/cat-fruits.jpg",
    accentColor: "#EFE9DC",
    featured: true,
  },
  {
    id: "cat-4",
    slug: "dairy-oils",
    name: "A2 Dairy & Cold-Pressed Oils",
    localSubtitle: "Bilona ghee & wood-pressed oils",
    description:
      "Slow-churned bilona Gir cow ghee and single-press wooden-ghani groundnut oil crafted in small weekly batches.",
    image: "/images/cat-dairy-oils.jpg",
    accentColor: "#EDE6D3",
    featured: true,
  },
  {
    id: "cat-5",
    slug: "millets-grains",
    name: "Millets & Ancient Grains",
    localSubtitle: "Unpolished rainfed staples",
    description:
      "Unpolished foxtail millet (Korralu) and traditional Deccan dryland grains grown in Zaheerabad's biodiverse rainfed soils.",
    image: "/images/cat-millets.jpg",
    accentColor: "#E6E9D8",
    featured: true,
  },
  {
    id: "cat-6",
    slug: "spices-sweeteners",
    name: "Spices & Natural Pantry",
    localSubtitle: "Single-origin Telangana pantry",
    description:
      "Sun-dried Nizamabad turmeric, chemical-free sugarcane jaggery blocks, and wild forest honey from local collectors.",
    image: "/images/cat-spices.jpg",
    accentColor: "#EFE7D6",
    featured: true,
  },
  {
    id: "cat-7",
    slug: "farm-boxes",
    name: "Weekly Harvest Boxes",
    localSubtitle: "Curated farm-to-kitchen crates",
    description:
      "Pre-packed and customizable weekly vegetable boxes harvested to order for Hyderabad households.",
    image: "/images/cat-subscriptions.jpg",
    accentColor: "#E2EBD4",
    featured: false,
  },
];
