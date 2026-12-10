import { NextResponse } from "next/server";
import { forwardToBackend } from "@/lib/admin/backendClient";

const CANONICAL_ORDER = ["deluxe-king", "deluxe-twin", "deluxe-triple", "king", "twin", "triple", "single", "double", "family", "deluxe", "executive", "premium"];

function sortCategories(categories: any[]) {
  return [...categories].sort((a, b) => {
    const aSlug = (a.slug || a.id || "").toLowerCase().replace(/-room$/, "").replace(/-suite$/, "").replace(/-occupancy$/, "");
    const bSlug = (b.slug || b.id || "").toLowerCase().replace(/-room$/, "").replace(/-suite$/, "").replace(/-occupancy$/, "");
    const aIdx = CANONICAL_ORDER.indexOf(aSlug);
    const bIdx = CANONICAL_ORDER.indexOf(bSlug);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return 0;
  });
}

export async function GET() {
  try {
    const [roomsRes, pricingRes] = await Promise.all([
      forwardToBackend("/rooms", { method: "GET" }).catch(() => null),
      forwardToBackend("/admin/pricing", { method: "GET" }).catch(() => null),
    ]);

    const liveRooms = roomsRes?.data?.data;
    const livePrices = pricingRes?.data?.prices || {};

    if (Array.isArray(liveRooms) && liveRooms.length > 0) {
      const mapped = liveRooms.map((r: any) => {
        const slug = r.slug || r.id;
        const price = Number(livePrices[slug]?.base) || Number(r.pricePerNight) || 0;
        const images = Array.isArray(r.images) && r.images.length > 0 ? r.images : [];
        return {
          id: r.id,
          slug,
          name: r.name,
          badge: r.category || "DELUXE",
          price,
          pricePerNight: price,
          image: images[0] || "",
          images,
          description: r.shortDesc || r.description || "",
          longDescription: r.description || r.shortDesc || "",
          maxGuests: `${r.capacityAdults || 2} Adults`,
          occupancy: r.capacityAdults || 2,
          bedding: r.bedType || "King Bed",
          bedType: r.bedType || "King Bed",
          roomArea: r.roomSizeSqFt ? `${r.roomSizeSqFt} sq. ft.` : "300 sq. ft.",
          size: r.roomSizeSqFt ? `${r.roomSizeSqFt} sq. ft.` : "300 sq. ft.",
          view: "City View",
          amenitiesCount: Array.isArray(r.amenities) ? r.amenities.length : 0,
          amenities: Array.isArray(r.amenities) ? r.amenities : [],
          moreAmenitiesCount: Math.max(0, (r.amenities?.length || 0) - 6),
        };
      });
      return NextResponse.json(
        { success: true, data: sortCategories(mapped) },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const cmsRes = await forwardToBackend("/admin/content/room_categories", { method: "GET" });
    const categories = cmsRes.data?.content?.categories;
    if (Array.isArray(categories) && categories.length > 0) {
      return NextResponse.json(
        { success: true, data: sortCategories(categories) },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    return NextResponse.json({ success: false, data: [], error: "No rooms returned from backend" }, { status: 503 });
  } catch (err: any) {
    return NextResponse.json({ success: false, data: [], error: err.message || "Failed to fetch rooms" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const currentRes = await forwardToBackend("/admin/content/room_categories", { method: "GET" });
    let existing: any[] = currentRes.data?.content?.categories || [];

    if (!Array.isArray(existing)) {
      existing = [];
    }

    if (body.categories && Array.isArray(body.categories)) {
      existing = body.categories;
    } else if (body.newCategory) {
      const newCat = body.newCategory;
      const slug = newCat.slug || newCat.name.toLowerCase().replace(/[^a-z0-9]/g, "-");
      const images = Array.isArray(newCat.images) && newCat.images.length > 0
        ? newCat.images
        : (newCat.image ? [newCat.image] : [`/images/rooms/${slug}/main.jpg`]);
      const occupancy = Number(newCat.occupancy) || parseInt(newCat.maxGuests) || 2;
      const bedding = newCat.bedding || newCat.bedType || "King Bed";
      const roomArea = newCat.roomArea || newCat.size || "300 sq. ft.";

      const created = {
        id: newCat.id || `${slug}-room`,
        slug: slug,
        name: newCat.name,
        badge: newCat.badge || slug.toUpperCase(),
        price: Number(newCat.price) || 2499,
        image: images[0] || `/images/rooms/${slug}/main.jpg`,
        images: images,
        description: newCat.description || newCat.shortDesc || "",
        longDescription: newCat.longDescription || newCat.description || "",
        maxGuests: newCat.maxGuests || `${occupancy} Guests`,
        occupancy: occupancy,
        bedding: bedding,
        bedType: bedding,
        roomArea: roomArea,
        size: roomArea,
        view: newCat.view || "City View",
        amenitiesCount: (newCat.amenities || []).length,
        amenities: newCat.amenities || [
          "King Size Bed",
          "High-Speed Wi-Fi",
          "Air Conditioning",
        ],
        moreAmenitiesCount: Math.max(0, (newCat.amenities?.length || 0) - 6),
      };
      existing = existing.filter((c) => c.id !== created.id && c.slug !== created.slug);
      existing.push(created);
    }

    const sorted = sortCategories(existing);

    await forwardToBackend("/admin/content/room_categories", {
      method: "PUT",
      body: JSON.stringify({ categories: sorted }),
    });

    return NextResponse.json({ success: true, data: sorted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const categories = body.categories || [];
    const sorted = sortCategories(categories);
    await forwardToBackend("/admin/content/room_categories", {
      method: "PUT",
      body: JSON.stringify({ categories: sorted }),
    });
    return NextResponse.json({ success: true, data: sorted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const currentRes = await forwardToBackend("/admin/content/room_categories", { method: "GET" });
    let existing: any[] = currentRes.data?.content?.categories || [];

    if (!Array.isArray(existing)) {
      existing = [];
    }

    existing = existing.filter((c) => c.id !== id && c.slug !== id);
    const sorted = sortCategories(existing);

    await forwardToBackend("/admin/content/room_categories", {
      method: "PUT",
      body: JSON.stringify({ categories: sorted }),
    });

    return NextResponse.json({ success: true, data: sorted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
