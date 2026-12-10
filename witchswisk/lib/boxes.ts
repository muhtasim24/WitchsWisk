import { cookies } from "next/headers";
import { createServerSupabase } from "./supabase/server";
import { CartItem, CartProduct } from "./types";
import CartSlot from "@/components/cart/cartSlot";
import { supabaseAdmin } from "./supabase/admin";


export async function getBoxes() {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
        .from('boxes')
        .select('id, status, created_at, items:box_items(id, product_id, created_at)')
        .eq('user_id', user.id)
        .order('created_at', { ascending : true })
        .order('created_at', { referencedTable: 'items', ascending: true});

    if (error || !data) {
        console.error(error);
        return [];
    }
    console.log(data);
    return data;
}

export async function addBoxItems() {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();

    if (!user) return [];
}