import { cookies } from "next/headers";
import { createServerSupabase } from "./supabase/server";
import { BOX_SIZE, CartItem, CartProduct } from "./types";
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

export async function addBoxItems(itemId: string, productId: number) {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();
    let boxId = ""
    if (!user) return [];

    // first check if a box exists
    const {  data: inProgressBox, error: error  } = await supabase
        .from("boxes")
        .select("*, items:box_items(*)")
        .eq('status', "in-progress").eq('user_id', user.id)
        .maybeSingle()

    if (error) throw error;

    if (!inProgressBox) {
        const { data: newBox, error: boxError } = await supabase
            .from("boxes")
            .insert({user_id: user.id, status: "in-progress"})
            .select()
            .maybeSingle();
        console.log("NEW BOX INSERTED", newBox);
        if (newBox) {
            boxId = newBox.id
        }
        if (boxError) throw boxError;
    } else {
        boxId = inProgressBox.id; 
    };

    console.log("FIND IN PROGRES", inProgressBox);

    // check if too many items in box already, server check
    const itemCount : number = inProgressBox?.items.length ?? 0;
    if (itemCount >= BOX_SIZE) return [];

    // // box is created now
    const { data: newBoxItem, error: itemError } = await supabase
        .from("box_items")
        .insert({id: itemId, box_id: boxId, product_id: productId})
        .select()
        .single();
    
    console.log("CREATED ENTRY", newBoxItem);
    if (itemError) throw itemError;
    return { boxId : newBoxItem.box_id };
}