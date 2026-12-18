'use client'
import { useCart } from "@/app/context/cartContext";
import type { Product } from "@/lib/types";
import { useEffect } from "react";
import Link from "next/link"
import BoxSlot from "./boxSlot";

type Props = {
    products: Product[];
}

export default function CartView( { products } : Props) {

    const { cartBoxes } = useCart();

    if (cartBoxes.length === 0) {
        return (
            <div className="flex flex-col items-center">
                <p className="text-white text-2xl text-center py-8 font-dancing">Empty Cart</p>
                <Link href={"/cookies"} className="text-lg px-2 py-2 rounded-lg font-semibold transition-all active:scale-95 bg-white text-brand">SHOP COOKIES</Link>
            </div>
        )
    }

    return (

        <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto lg:pr-2">
            {cartBoxes.map((box, index) => (
                <BoxSlot
                    key={box.id}
                    box={box}
                    boxNumber={index + 1}
                    products={products}
                />
            ))}
        </div>
    )
}