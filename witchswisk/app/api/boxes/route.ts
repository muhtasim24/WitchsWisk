import { addBoxItems, getBoxes } from "@/lib/boxes";
import { addToCart, decreaseQuantity, deleteFromCart, getCart, increaseQuantity } from "@/lib/cart";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
    // Supabase errors are plain objects, not always Error instances
    const message = (error as { message?: string })?.message ?? "Unknown error";

    if (message === "Unauthorized") {
        return NextResponse.json({ error: message }, { status: 401 });
    }
    if (message === "Out of stock") {
        return NextResponse.json({ error: message }, { status: 409 });
    }
    console.error("Cart API error:", error);
    return NextResponse.json({ error: "Cart update failed" }, { status: 500 });
}

async function parseId(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const id = Number(body?.id);
    if (!Number.isInteger(id)) return null;
    return { id, body} ;
}

export async function GET() {
    try {
        const boxes = await getBoxes();
        return NextResponse.json(boxes);
    } catch (error) {
        return errorResponse(error);
    }
}

export async function POST(request: NextRequest) {
    const {newBoxItem} = await request.json();
    console.log("RES", newBoxItem.id);

    const addBox = await addBoxItems(newBoxItem.id, newBoxItem.product_id);
    return NextResponse.json(addBox);
}

export async function PATCH(request: NextRequest) {
    return NextResponse.json("s");
}