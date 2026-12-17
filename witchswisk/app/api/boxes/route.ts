import { addBoxItems, getBoxes, addToCart, deleteItem, deleteBox } from "@/lib/boxes";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function errorResponse(error: unknown) {
    // Supabase errors are plain objects, not always Error instances
    const message = (error as { message?: string })?.message ?? "Unknown error";

    if (message === "Unauthorized") {
        return NextResponse.json({ error: message }, { status: 401 });
    }
    if (message === "No box found") {
        return NextResponse.json({ error: message }, { status: 404 });
    }
    if (message === "Out of stock") {
        return NextResponse.json({ error: message }, { status: 409 });
    }
    if (message === "Box is full") {
        return NextResponse.json({ error: message }, { status: 409 });
    }
    if (message === "Box not full") {
        return NextResponse.json({ error: message }, { status: 400 });
    }
    console.error("Box API error:", error);
    return NextResponse.json({ error: "Box update failed" }, { status: 500 });
}

export async function GET() {
    try {
        const boxes = await getBoxes();
        return NextResponse.json(boxes);
    } catch (error) {
        return errorResponse(error);
    };
}

// Adding Items to BoxItems, if new Box, create new box as well
export async function POST(request: NextRequest) {
    try {
        const { newBoxItem } = await request.json();

        // validate request type
        if (typeof newBoxItem?.id !== "string" || typeof newBoxItem?.product_id !== "number") {
            return NextResponse.json({ error: "Invalid request" }, { status: 400 });
        }

        const addBox = await addBoxItems(newBoxItem.id, newBoxItem.product_id);
        return NextResponse.json(addBox);
    } catch (error) {
        return errorResponse(error);
    }
}

// To Add a Box to the cart, by changing status to complete
export async function PATCH(request: NextRequest) {
    try {
        const completeBox = await addToCart();
        return NextResponse.json(completeBox);
    } catch (error) {
        return errorResponse(error);
    }
}

// remove one flavor, or a whole box
export async function DELETE(request: NextRequest) {
    try {
        const { id, action } = await request.json();

        if (typeof id !== "string") {
            return NextResponse.json({ error: "Invalid request" }, { status: 400 });
        }

        if (action === "removeItem") {
            const removeBoxItem = await deleteItem(id);
            return NextResponse.json(removeBoxItem);
        }
        if (action === "removeBox") {
            const removeBox = await deleteBox(id);
            return NextResponse.json(removeBox);
        }

        // anything else is a mistake, don't delete anything
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    } catch (error) {
        return errorResponse(error);
    }
}