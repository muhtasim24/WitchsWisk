'use client';

import { useState } from "react";
import AddCartBtn from "./cart/addCartBtn";
import { BoxItem } from "@/lib/types";


export default function BoxBuilder() {
    const[boxItems, setBoxItems] = useState<BoxItem[]>([])

    function addToBox(id: number) {
    // wait for intial cart landing first

        setBoxItems(currItems => {
            // if we dont find the item, in the arrayList add it
            const findItem = currItems.find(item => item.product_id === id);

            if (!findItem) {
                return [...currItems, {product_id: product_id}]
            } else {
                return currItems;
            }
        });
    }
    
    return (
        <div className="relative bg-brand flex items-center justify-between px-4 sm:px-6">
            <div className="flex gap-3">
                {[1, 2, 3, 4].map((slot) => (
                    <div
                        key={slot}
                        className="w-24 h-24 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center"
                    >
                        <span>+</span>
                    </div>
                ))}
            </div>
            <button>Add to Cart</button>
        </div>
    )
}