'use client';
import { useCart } from "@/app/context/cartContext";
import { supabase } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import { useRouter } from "next/navigation";
import { Plus, Minus } from "lucide-react";

type Props = {
    product: Product;
};

export default function AddToBoxBtn({ product }: Props) {
    const { boxItems, addToBox, removeFromBox, slotsLeft } = useCart();
    const router = useRouter();

    // derived from the box every render, never stored
    const itemsOfProduct = boxItems.filter(item => item.product_id === product.id); // id from product match to # of that item in box already
    const count = itemsOfProduct.length;
    const isFull = slotsLeft === 0;

    async function handleFirstAdd(e: React.MouseEvent) {
        e.stopPropagation();

        // if user doesn't exist, redirect to sign up
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push("/signUp");
            return;
        }

        addToBox(product.id);
    }

    function handleIncrease(e: React.MouseEvent) {
        e.stopPropagation();
        addToBox(product.id);
    }

    function handleDecrease(e: React.MouseEvent) {
        e.stopPropagation();
        // remove the most recently added slot of this cookie
        const lastItem = itemsOfProduct[itemsOfProduct.length - 1];
        if (lastItem) removeFromBox(lastItem.id);
    }

    // not in the box yet
    if (count === 0) {
        return (
            <button
                onClick={handleFirstAdd}
                disabled={isFull}
                className={`px-6 py-2 rounded-lg font-semibold transition-all active:scale-95 bg-white text-brand ${
                    isFull ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:scale-105"
                }`}
            >
                {isFull ? "Box Full" : "Add to Box"}
            </button>
        );
    }

    return (
        <div className="flex items-center gap-5">
            <button
                onClick={handleDecrease}
                aria-label="Remove one"
                className="p-2 rounded-lg bg-white text-brand cursor-pointer transition-all hover:scale-110 active:scale-95"
            >
                <Minus size={20} />
            </button>

            <span className="w-8 text-center text-lg font-bold text-white">{count}</span>

            <button
                onClick={handleIncrease}
                disabled={isFull}
                aria-label="Add one"
                className="p-2 rounded-lg bg-white text-brand cursor-pointer transition-all hover:scale-110 active:scale-95
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:active:scale-100"
            >
                <Plus size={20} />
            </button>
        </div>
    );
}