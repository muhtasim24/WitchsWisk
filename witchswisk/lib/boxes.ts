import { cookies } from "next/headers";
import { createServerSupabase } from "./supabase/server";
import { BOX_SIZE, CartItem, CartProduct } from "./types";
import CartSlot from "@/components/cart/cartSlot";
import { supabaseAdmin } from "./supabase/admin";


export async function getBoxes() {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    const { data, error } = await supabase
        .from('boxes')
        .select('id, status, created_at, items:box_items(id, product_id, created_at)')
        .eq('user_id', user.id)
        .order('created_at', { ascending : true })
        .order('created_at', { referencedTable: 'items', ascending: true});

    if (error) throw error;
    return data;
}

export async function addBoxItems(itemId: string, productId: number) {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    // first check if a box exists
    const {  data: inProgressBox, error: error  } = await supabase
        .from("boxes")
        .select("*, items:box_items(*)")
        .eq('status', "in-progress").eq('user_id', user.id)
        .maybeSingle()

    if (error) throw error;

    let boxId: string = ""
    let itemCount: number = 0;

    if (inProgressBox) {
        boxId = inProgressBox.id;
        itemCount = inProgressBox.items.length;
    } else {
        const { data: newBox, error: boxError } = await supabase
            .from("boxes")
            .insert( { user_id: user.id, status: "in-progress" })
            .select()
            .single()
        
        if (boxError) throw boxError;
        boxId = newBox.id;
    }

    // check if box is full
    if (itemCount >= BOX_SIZE) throw new Error("Box is full");

    // // box is created now
    const { data: newBoxItem, error: itemError } = await supabase
        .from("box_items")
        .insert({id: itemId, box_id: boxId, product_id: productId})
        .select()
        .single();
    
    if (itemError) throw itemError;
    return { boxId : newBoxItem.box_id };
}

export async function addToCart() {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    // retrieve the in-progress box
    const { data: inProgressBox, error: boxError } = await supabase
        .from("boxes")
        .select("*, items:box_items(*)")
        .eq('status', "in-progress").eq('user_id', user.id)
        .maybeSingle()

    if (boxError) throw boxError;
    if (!inProgressBox) throw new Error("No box found");

    // check if box is full, so it can be added to cart
    const itemCount : number = inProgressBox.items.length;
    if (itemCount !== BOX_SIZE) throw new Error("Box not full");
    const boxId = inProgressBox.id;

    // in-progress box exists, so update the status to complete
    const { data: updateBox, error: updateError } = await supabase
        .from("boxes")
        .update( {status: "complete"})
        .eq("id", boxId).eq('user_id', user.id)
        .select()
        .single();

    if (updateError) throw updateError;
    return updateBox;
}

export async function deleteItem(itemId: string) {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Unauthorized");

    // retrieve the in-progress box
    const { data: inProgressBox, error: boxError } = await supabase
        .from("boxes")
        .select("id")
        .eq('status', "in-progress").eq('user_id', user.id)
        .maybeSingle()
    
    if (boxError) throw boxError;
    if (!inProgressBox) throw new Error("No box found");

    const { data: deleteBoxItem, error: deleteItemError } = await supabase
        .from('box_items')
        .delete()
        .eq('id', itemId).eq('box_id', inProgressBox.id)
        .select()
        .single();
    
    if (deleteItemError) throw deleteItemError;
    return deleteBoxItem;
}

export async function deleteBox(boxId: string) {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();
    
    // if user doesnt exist, error unauth
    if (!user) throw new Error("Unauthorized");

    const { data: deletedBox, error: deleteBoxError } = await supabase
        .from('boxes')
        .delete()
        .eq('id', boxId).eq('user_id', user.id)
        .select()
        .single();
    
    if (deleteBoxError) throw deleteBoxError;
    return deletedBox;
}