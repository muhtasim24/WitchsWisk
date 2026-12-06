'use client';

import { useState } from "react";
import { BoxItem, Product, BOX_SIZE } from "@/lib/types";
import { useCart } from "@/app/context/cartContext";
import Image from "next/image";
import { X } from "lucide-react";

type Props = {
    products: Product[];
}
export default function BoxBuilder( {products}: Props ) {
    const {addToCart, cartItems, boxItems, removeFromBox, clearBox, slotsLeft} = useCart()

    return (
        <div className="relative bg-brand flex items-center justify-between px-4 sm:px-6">
            <div className="flex gap-3">
                {Array.from({ length: BOX_SIZE }, (_, index) => {
                    const item = boxItems[index];

                    if (!item) {
                        return (
                            <div
                                key={`empty-${index}`}
                                className="w-24 h-24 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center"
                            >
                                <span>+</span>
                            </div>
                        );
                    }

                    const product = products.find(p => p.id === item.product_id);

                    return (
                        <div key={item.id} className="relative w-24 h-24 rounded-lg overflow-hidden">
                            {product && (
                                <Image src={product.image} alt={product.name} fill sizes="96px" className="object-cover" />
                            )}
                            <button
                                onClick={() => removeFromBox(item.id)}
                                aria-label={product ? `Remove ${product.name}` : "Remove"}
                                className="absolute top-1 right-1 bg-black/50 rounded-full p-0.5 text-white/80 hover:text-white cursor-pointer"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
            <div className="flex flex-col gap-4">
                <button disabled={slotsLeft > 0}>Add to Cart</button>
                <button onClick={() => clearBox()}>Clear Box</button>
            </div>
        </div>
    )
}