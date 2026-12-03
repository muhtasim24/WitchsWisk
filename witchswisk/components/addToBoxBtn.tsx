'use client';
import { useCart } from "@/app/context/cartContext";
import { supabase } from "@/lib/supabase/client";
import type { Product } from "@/lib/types";
import { useRouter } from "next/navigation";
import { useState } from "react";


type Props = { 
    product: Product;
};


export default function AddToBoxBtn( { product } : Props) {
    const {addToCart, cartItems, boxItems, addToBox} = useCart()
    // const[boxItems, setBoxItems] = useState<BoxItem[]>([])
    const inBox = boxItems.find(item => item.product_id === product.id);    
    const router = useRouter();

    async function handleClick(e: React.MouseEvent) {
        e.stopPropagation()
        // if user doesnt exist, redirect to login page
        
        const { data: { user }} = await supabase.auth.getUser();

        if (!user) {
            router.push("/signUp");
            return;
        }
        
        addToBox(product.id);
    
    }

    return (
        <button onClick={handleClick} disabled={!!inBox} className={`px-6 py-2 rounded-lg font-semibold transition-all active:scale-95 ${
            inBox
            ? "bg-white text-brand cursor-not-allowed"
            : "bg-white text-brand hover:text-bg-brand cursor-pointer hover:scale-105"
        }`}>
            {inBox ? "Added" : "Add to Box"}
        </button>
    )

}