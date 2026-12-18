import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { stripe } from "@/lib/stripe";
import { createServerSupabase } from "@/lib/supabase/server";
import { BOX_PRICE, COOKIES_PER_SLOT, SHIPPING_PRICE } from "@/lib/types";

const BOX_IMAGE_URL = "https://blktgeoqzqapvwvbeuoj.supabase.co/storage/v1/object/public/products/witch-whisk-box-transparent.png";

export async function POST() {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    } 

    const { data: boxes, error } = await supabase
        .from("boxes")
        .select("id, items:box_items(product:products(name, in_stock))")
        .eq("user_id", user.id)
        .eq("status", "complete")
        .order("created_at", { ascending: true })
        .order("created_at", { referencedTable: "items", ascending: true });

    if (error || !boxes || boxes.length === 0) {
        console.log(error);
        return NextResponse.json({ error: "Cart is empty or could not be loaded" }, { status: 400 });
    }
    
    // refuse checkout if any flavor sold out while in the cart
    const hasOutOfStock = boxes.some(box =>
        box.items.some(item => !item.product?.in_stock)
    );
    if (hasOutOfStock) {
        return NextResponse.json(
            { error: "A flavor in your cart just sold out. Please remove that box and try again." },
            { status: 409 }
        );
    }
    
    try {
        // below grabs site URL dynamically
        const headersList = await headers()
        const origin = headersList.get('origin')

        // Create Checkout Session
        const session = await stripe.checkout.sessions.create( {
            line_items: boxes.map((box, index) => {
                // count slots per flavor, keeping the order they were picked
                const flavorCounts = new Map<string, number>();
                for (const item of box.items) {
                    const name = (item.product?.name ?? "Cookie").replace(/\s*cookie$/i, "");
                    flavorCounts.set(name, (flavorCounts.get(name) ?? 0) + 1);
                }

                // "Cookies 'n' Cream ×9 · Nutella ×3"
                const flavors = Array.from(flavorCounts, ([name, slots]) => `${name} ×${slots * COOKIES_PER_SLOT}`)
                    .join(" · ");

                return {
                    price_data: {
                        currency: "usd",
                        product_data: {
                            name: `Box ${index + 1}: 12 Cookie Box`,
                            description: flavors,
                            images: BOX_IMAGE_URL ? [BOX_IMAGE_URL] : [],
                        },
                        unit_amount: BOX_PRICE * 100, // cents
                    },
                    quantity: 1,
                };
            }),

            mode: 'payment',
            metadata: {
                user_id: user.id,
                box_ids: boxes.map(box => box.id).join(","),
            },
            shipping_address_collection: {
                allowed_countries: ["US"],
            },
            phone_number_collection: {
                enabled: true,
            },
            customer_email: user.email,

            shipping_options: [
                {
                    shipping_rate_data: {
                        type: "fixed_amount",
                        fixed_amount: { amount: SHIPPING_PRICE * 100, currency: "usd"},
                        display_name: "Standard Shipping",
                    }
                }
            ],

            //automatic_tax: { enabled: true},
            
            success_url: `${origin}/profile`,
            cancel_url: `${origin}/cart`,
            
        })
        if (!session.url) {
            console.log("Stripe session created but no URL returned");
            return NextResponse.json( {error: "Failed to create checkout session"}, { status: 500});
        }
        return NextResponse.json( { url: session.url })
    } catch (err) {
        console.log(err);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: `Checkout error: ${errorMessage}` }, { status: 500 });
    }
}