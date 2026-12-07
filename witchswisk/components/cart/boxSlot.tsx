'use client';
import { useState } from "react";
import Image from "next/image";
import { X, ChevronDown } from "lucide-react";
import type { Box, Product } from "@/lib/types";
import { BOX_PRICE } from "@/lib/types";
import { useCart } from "@/app/context/cartContext";

type Props = {
    box: Box;
    boxNumber: number;
    products: Product[];
};

export default function BoxSlot({ box, boxNumber, products }: Props) {
    const {removeBoxFromCart} = useCart();
    const [isExpanded, setIsExpanded] = useState(false);

    // count each flavor, keeping the order they were added
    const flavorCounts = new Map<number, number>();
    for (const item of box.items) {
        flavorCounts.set(item.product_id, (flavorCounts.get(item.product_id) ?? 0) + 1);
    }

    // "Choc Chip ×2 · Sugar · Oatmeal"
    const summary = Array.from(flavorCounts, ([productId, count]) => {
        const name = products.find(p => p.id === productId)?.name ?? "Unavailable";
        return count > 1 ? `${name} ×${count}` : name;
    }).join(" · ");

    return (
        <div className="bg-input rounded-xl p-4 sm:p-5">
            {/* header */}
            <div className="flex items-start justify-between gap-4">
                <button
                    onClick={() => setIsExpanded(open => !open)}
                    aria-expanded={isExpanded}
                    aria-label={`${isExpanded ? "Hide" : "Show"} Box ${boxNumber} contents`}
                    className="flex-1 min-w-0 text-left cursor-pointer group"
                >
                    <div className="flex items-center gap-2">
                        <h2 className="text-3xl font-bold text-white font-dancing">Box {boxNumber}</h2>
                        <ChevronDown
                            size={22}
                            className={`text-white/70 group-hover:text-white transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                    </div>
                    <p className="text-white/70 text-sm truncate">12 Pack Box: {summary}</p>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                    <p className="font-bold text-lg text-white">${BOX_PRICE.toFixed(2)}</p>
                    <button
                        // onClick: remove this box from the cart
                        onClick = {() => removeBoxFromCart(box.id)}
                        aria-label={`Remove Box ${boxNumber}`}
                        className="text-white/70 hover:text-white cursor-pointer transition-all hover:scale-110"
                    >
                        <X size={22} />
                    </button>
                </div>
            </div>

            {/* expanded contents */}
            {isExpanded && (
                <>
                    <div className="my-4 border-b-2 border-dashed border-white/30" />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {box.items.map(item => {
                            const product = products.find(p => p.id === item.product_id);

                            return (
                                <div key={item.id} className="flex items-center gap-3">
                                    <div className="relative w-16 h-16 shrink-0 rounded-md overflow-hidden bg-black/20">
                                        {product && (
                                            <Image src={product.image} alt={product.name} fill sizes="64px" className="object-cover" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-white font-semibold text-sm truncate">
                                            {product?.name ?? "Unavailable"} (3x)
                                        </h3>
                                        <p className="text-white/70 text-xs line-clamp-2">{product?.description}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}