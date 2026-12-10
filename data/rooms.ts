import { Room } from "@/types/room";

export const roomsData: Room[] = [
  {
    id: "deluxe-room",
    slug: "deluxe-king",
    name: "Deluxe Room — King Size",
    description: "Spacious Deluxe Room featuring a plush King Size bed, executive workstation, modern ensuite washroom, and 24/7 room service.",
    longDescription: "Our Deluxe Room — King Size offers a perfect blend of space, comfort, and elegance. Designed with warm wood accents, it features a plush King Size bed, lounge seating, high-speed Wi-Fi, air conditioning, and a modern ensuite washroom.",
    images: [
      "/images/Hotel Reliance New Pic/SingleOccupancy1.jpg",
      "/images/Hotel Reliance New Pic/SingleOccupancy2.jpg",
      "/images/Hotel Reliance New Pic/SingleOccupancy3.jpg",
      "/images/Hotel Reliance New Pic/Washroom1.jpg",
      "/images/Hotel Reliance New Pic/Washroom2.jpg"
    ],
    amenities: [
      "King Size Bed",
      "High-Speed Wi-Fi",
      "Air Conditioning",
      "Flat Screen TV",
      "Tea/Coffee Maker",
      "Mini Fridge",
      "24/7 Room Service",
      "Modern Washroom",
      "Electronic Safe",
      "Complimentary Bottled Water"
    ],
    occupancy: 2,
    bedType: "King Size Bed",
    price: 2800,
    featured: true,
    size: "280 sq. ft.",
    view: "City View"
  },
  {
    id: "executive-room",
    slug: "deluxe-twin",
    name: "Deluxe Room — Twin Bed",
    description: "Well-appointed Deluxe Room with two comfortable twin beds, lounge seating, modern ensuite washroom, and high-speed Wi-Fi.",
    longDescription: "Our Deluxe Room — Twin Bed is thoughtfully designed for corporate colleagues, friends, and travelers who prefer separate beds without compromising on comfort. Includes two plush twin beds, a seating lounge, smart TV, and a modern ensuite washroom.",
    images: [
      "/images/rooms/double/2.jpg",
      "/images/rooms/double/1.jpg",
      "/images/Hotel Reliance New Pic/Washroom1.jpg",
      "/images/Hotel Reliance New Pic/Washroom2.jpg"
    ],
    amenities: [
      "2 Twin Beds",
      "High-Speed Wi-Fi",
      "Air Conditioning",
      "Smart LED TV",
      "Lounge Seating",
      "Tea/Coffee Maker",
      "Mini Fridge",
      "Luxury Toiletries",
      "24/7 Room Service",
      "Modern Washroom"
    ],
    occupancy: 2,
    bedType: "Twin Beds (2 Single Beds)",
    price: 2800,
    featured: true,
    size: "320 sq. ft.",
    view: "City View"
  },
  {
    id: "family-suite",
    slug: "deluxe-triple",
    name: "Deluxe Room — Triple Bed",
    description: "Generously sized Deluxe Room with triple bed accommodation, seating lounge, and modern ensuite washroom.",
    longDescription: "Crafted for families and small groups, our Deluxe Room — Triple Bed features a comfortable triple-bed layout (King bed + Single bed), dedicated lounge chairs, tea/coffee station, smart TV, and a modern ensuite washroom.",
    images: [
      "/images/Hotel Reliance New Pic/FamilyRoom1.jpg",
      "/images/Hotel Reliance New Pic/FamilyRoom2.jpg",
      "/images/Hotel Reliance New Pic/FamliyRoom3.jpg",
      "/images/Hotel Reliance New Pic/Washroom1.jpg",
      "/images/Hotel Reliance New Pic/Washroom2.jpg"
    ],
    amenities: [
      "Triple Bed Setup",
      "Lounge Seating",
      "Modern Washroom",
      "High-Speed Wi-Fi",
      "Smart LED TV",
      "Tea/Coffee Maker & Mini Fridge",
      "24/7 Room Service",
      "Air Conditioning"
    ],
    occupancy: 3,
    bedType: "Triple Bed (1 King + 1 Single)",
    price: 3360,
    featured: true,
    size: "420 sq. ft.",
    view: "City View"
  }
];

/**
 * Backwards compatibility helper to resolve legacy or alternative slugs
 * to canonical Deluxe room categories (deluxe-king, deluxe-twin, deluxe-triple).
 */
export function resolveRoomSlug(slugOrId?: string): string {
  if (!slugOrId) return "deluxe-king";
  const s = slugOrId.toLowerCase().trim();
  if (s === "deluxe-king" || s === "king" || s === "single" || s === "single-room" || s === "single-occupancy" || s === "deluxe" || s === "deluxe-room") return "deluxe-king";
  if (s === "deluxe-twin" || s === "twin" || s === "double" || s === "double-room" || s === "double-occupancy" || s === "executive" || s === "executive-room") return "deluxe-twin";
  if (s === "deluxe-triple" || s === "triple" || s === "triple-room" || s === "family" || s === "family-room" || s === "family-suite" || s === "premium" || s === "premium-room" || s === "premium-suite") return "deluxe-triple";
  return s;
}
