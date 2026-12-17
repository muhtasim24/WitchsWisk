import { cookies } from "next/headers";
import { createServerSupabase } from "./supabase/server";
import { BOX_PRICE, BOX_SIZE, CartItem, CartProduct } from "./types";
import CartSlot from "@/components/cart/cartSlot";
import { supabaseAdmin } from "./supabase/admin";


export async function getBoxes() {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
        .from('boxes')
        .select('id, status, created_at, items:box_items(id, product_id, created_at, product:products(in_stock))')
        .eq('user_id', user.id)
        .order('created_at', { ascending : true })
        .order('created_at', { referencedTable: 'items', ascending: true});

    if (error) throw error;

    const inStockBoxes = [];
    const outofStockBoxIds: string[] = [];
    const outofStockItemIds: string[] = [];

    for (const box of data) {
        const inStockItems = [];
        let outofStock = false;

        for (const item of box.items) {
            if (item.product?.in_stock) {
                inStockItems.push({id: item.id, product_id: item.product_id});
            } else {
                outofStock = true;
                if (box.status === "in-progress") {
                    outofStockItemIds.push(item.id);
                }
            }
        }

        if (box.status === "complete" && outofStock) {
            outofStockBoxIds.push(box.id);
            continue;
        }

        inStockBoxes.push({ id: box.id, status: box.status, items: inStockItems});
    }

    if (outofStockBoxIds.length > 0) {
        const { error: deleteBoxesError } = await supabase.from('boxes').delete().in('id', outofStockBoxIds).eq("user_id", user.id);
        if (deleteBoxesError) console.log("Failed to remove sold-out boxes:", deleteBoxesError);
    }

    if (outofStockItemIds.length > 0) {
        const { error: deleteItemsError } = await supabase.from('box_items').delete().in('id', outofStockItemIds)
        if (deleteItemsError) console.log("Failed to remove sold-out items:", deleteItemsError);
    }

    return inStockBoxes;
}

export async function addBoxItems(itemId: string, productId: number) {
    const supabase = await createServerSupabase();
    const { data: { user }} = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { data: product, error: productError } = await supabase.from('products').select('in_stock').eq('id', productId).maybeSingle();
    if (productError) throw productError;
    if (!product?.in_stock) throw new Error("Out of stock");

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
        .select("*, items:box_items(*, product:products(in_stock))")
        .eq('status', "in-progress").eq('user_id', user.id)
        .maybeSingle()

    if (boxError) throw boxError;
    if (!inProgressBox) throw new Error("No box found");

    // check if box is full, so it can be added to cart
    const itemCount : number = inProgressBox.items.length;
    if (itemCount !== BOX_SIZE) throw new Error("Box not full");

    const hasOutOfStock = inProgressBox.items.some(item => !item.product?.in_stock);
    if (hasOutOfStock) throw new Error("Out of stock"); // if one of the items become out of stock while in boxBuilder and user tries to add to cart
    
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

export async function checkoutCart(
    userId: string,
    boxIds: string[],
    address: string, 
    name: string, 
    email: string, 
    totalPrice: number, 
    session_id: string
): Promise<{ success: true; order: any } | { success: false; error: string }> {
    // so I want to create an entry for orders, so create an insert into 
    // get everything from cart
    // need admin cause this is coming from webhook not logged in user
    const supabase = supabaseAdmin;

    // get all the boxes that are complete from this user and match them with the boxId's coming
    // from the webkhook
    const boxes = await supabase.from("boxes")
        .select('id, items:box_items(product_id, product:products(name))')
        .eq("user_id", userId).eq("status", "complete").in("id", boxIds)
        .order("created_at", { ascending: true })
        .order("created_at", { referencedTable: "items", ascending: true });

    if (boxes.error) {
        console.log(boxes.error);
        return { success: false, error: "Failed to load boxes"};
    }

    if (!boxes.data || boxes.data.length === 0) {
        console.log(`No boxes found for user ${userId}, session ${session_id}`);
        return { success: false, error: 'Box is empty' };
    }

    const orders = await supabase
        .from('orders')
        .insert( {user_id: userId, total_price: totalPrice, status: "Paid", address: address, name: name, email: email, stripe_session_id: session_id})
        .select()

    
    if (orders.error) {
        if (orders.error.code === '23505') {
            // unique constraint violation — another request already inserted this session
            console.log('Duplicate session, already processed by another request');
            const { data: existing, error: fetchError } = await supabase
                .from('orders')
                .select('*')
                .eq('stripe_session_id', session_id)
                .single();
            if (fetchError || !existing) {
                console.log(fetchError);
                return { success: false, error: "Duplicate detected but failed to fetch existing order"}
            }
            return { success: true, order: existing };
        }
        console.log(orders.error);
        return { success: false, error: orders.error.message };
    }

    if (!orders.data || orders.data.length === 0) {
        return { success: false, error: "Order insert returned no data" }; 
    }

    const orderBoxes = boxes.data.map((box, index) => ({
        order_id: orders.data[0].id,
        box_number: (index + 1),
        box_price: BOX_PRICE
    }));

    const orderBoxReceipt = await supabase
        .from('order_boxes')
        .insert(orderBoxes)
        .select();
    
    if (!orderBoxReceipt.data || orderBoxReceipt.error) {
        console.log(orderBoxReceipt.error);
        return { success: false, error: 'Failed to create order boxes'};
    }

    // now go through each orderBox, to create the orderBoxItems
    const orderBoxItems = [];
    
    // go through each box from our complete boxes 
    for (let i = 0; i < boxes.data.length; i++) {
        const box = boxes.data[i];

        // find the orderBox that matches up with the box_number
        const orderBox = orderBoxReceipt.data.find(row => row.box_number === i + 1);
        if (!orderBox) {
            return { success: false, error: `Missing order box for box ${i + 1}` };
        }

        // one row per slot in this box
        for (const item of box.items) {
            orderBoxItems.push({
                order_box_id: orderBox.id,
                product_id: item.product_id,
                product_name: item.product.name,
            });
        };
    };
    const orderBoxItemsReceipt = await supabase
        .from("order_box_items")
        .insert(orderBoxItems)
        .select();

    if (orderBoxItemsReceipt.error) {
        console.log(orderBoxItemsReceipt.error);
        return { success: false, error: "Failed to create order box items" };
    }
    
    const deletePaidBoxes = await supabase
        .from('boxes')
        .delete()
        .eq('user_id', userId).eq("status", "complete").in("id", boxIds)
        .select();

    if (deletePaidBoxes.error) {
        console.log('Failed to clear cart after order completed:', deletePaidBoxes.error);
    }

    return { success: true, order: orders.data[0] };

}