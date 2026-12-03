'use client';

import { useState } from "react";
import { BoxItem, Product, BOX_SIZE } from "@/lib/types";
import { useCart } from "@/app/context/cartContext";
import Image from "next/image";

type Props = {
    products: Product[];
}
export default function BoxBuilder( {products}: Props ) {
    const {addToCart, cartItems, boxItems, addToBox} = useCart()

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
                        </div>
                    );
                })}
            </div>
            <button>Add to Cart</button>
        </div>
    )
}