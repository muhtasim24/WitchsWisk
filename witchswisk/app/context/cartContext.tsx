'use client';

import { createContext, ReactNode, useContext, useEffect, useState, useRef } from "react";
import type { BoxItem, Box } from "@/lib/types";
import { BOX_SIZE } from "@/lib/types";

type CartProviderProps = {
    children: ReactNode
}

// information our cart item holds
export type CartItem = {
    //id: number // if we use id, we can associate id with name, and if the name changes in our data, this will update as well
    product_id: number
    //user_id: number
    quantity: number // can get price from price X quantity
}


// what do we need to be able to do with our cart
// add, increment, decrement, remove, how many items in our cart
type CartContextType = {
    // getItemQuantity: (id: string) => number
    increaseCartQuantity: (id: number) => void // adding to the cart also
    decreaseCartQuantity: (id: number) => void
    removeFromCart: (id: number) => void
    cartItems: CartItem[]
    addToCart: (id: number) => void
    loadCart: () => Promise<void>
    isLoading: boolean;
    boxItems: BoxItem[]
    slotsLeft: number
    loadBoxes: () => Promise<void>
    addToBox: (productId: number) => Promise<void>
    removeFromBox: (boxItemId: string) => Promise<void>
    clearBox: () => Promise<void>;
    cartBoxes: Box[];
    addBoxToCart: () => Promise<void>;
    removeBoxFromCart: (boxId: string) => Promise<void>;
}


const CartContext = createContext({} as CartContextType);

// custom hook instead of calling useContext everywhere
export function useCart() {
    return useContext(CartContext);
}


export function CartProvider( { children } : CartProviderProps) {
    // need a place to store our cart information, for now using useState to store that
    const[cartItems, setCartItems] = useState<CartItem[]>([]);
    const[boxItems, setBoxItems] = useState<BoxItem[]>([]);
    const[cartBoxes, setCartBoxes] = useState<Box[]>([]);
    const[isLoading, setIsLoading] = useState(false);
    const lockButton = useRef(false);
    const boxLock = useRef(false);
    const [currentBoxId, setCurrentBoxId] = useState("");

    const initialLoad = useRef<Promise<void> | null>(null); // used to prevent race conditions, and let cart finish loading before making any changes.

    useEffect(() => {
        initialLoad.current = loadBoxes();
    }, []);

    const slotsLeft = BOX_SIZE - boxItems.length;

    
    async function loadBoxes() {
        try {
            const res = await fetch("/api/boxes", { cache: "no-store" });
            
            if (!res.ok) {
                throw new Error("Failed to fetch box");
            };

            const data: Box[] = await res.json();
            console.log("DATA FROM LOAD BOX", data);
            const completeBoxes = data.filter(box => box.status === "complete");
            const inProgressBox = data.find(box => box.status === "in-progress");

            setCartBoxes(completeBoxes);
            setBoxItems(inProgressBox?.items || []);
            setCurrentBoxId(inProgressBox?.id || "");
        } catch(error) {
            console.log("LOAD BOX FAILED", error);
        }
    }

    // add the box 
    async function addToBox(productId: number) {
        await initialLoad.current;

        if (boxItems.length >= BOX_SIZE) return;

            // first add creates the box on the server, so only let one through
        const isFirstAdd = !currentBoxId;
        if (isFirstAdd) {
            if (boxLock.current) return;
            boxLock.current = true;
        }

        const newBoxItem: BoxItem = {
            id: crypto.randomUUID(),
            product_id: productId,
        };

        setBoxItems(currItems => {
            //const findItem = currItems.find(item => item.product_id === id);
            if (currItems.length >= BOX_SIZE) return currItems;

            return [...currItems, newBoxItem]
        });

        try {
            const res = await fetch("/api/boxes", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {newBoxItem})
            });
            if (!res.ok) {
                throw new Error("Failed to add to box");
            }
            const data: { boxId: string }= await res.json();
            setCurrentBoxId(data.boxId);


        } catch (error) {
            console.log("FAILED TO ADD TO BOX");
            loadBoxes();
        } finally {
            if (isFirstAdd) boxLock.current = false;
        }
    };

    async function removeFromBox(boxItemId: string) {
        console.log("removing from box", boxItemId);
        setBoxItems(currItems => {
            return currItems.filter(item => item.id !== boxItemId);
        });
        try {
            const res = await fetch("/api/boxes", {
                method: "DELETE",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id: boxItemId, action: "removeItem"} )
            })
            if (!res.ok) {
                throw new Error("Failed to delete from box");
            }
        } catch (error) {
            console.log(error);
            loadBoxes();
        }
    };

    async function clearBox() {
        await initialLoad.current;
        if (boxLock.current) return;
        boxLock.current = true;
        const boxId = currentBoxId;
        
        setBoxItems([]);
        setCurrentBoxId("");

        if (!boxId) return;
        try {
            const res = await fetch("/api/boxes", {
                method: "DELETE",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id: boxId, action: "removeBox"} )
            })
            if (!res.ok) {
                throw new Error("Failed to clear box");
            }
        } catch (error) {
            console.log(error);
            loadBoxes();
        } finally {
            boxLock.current = false;
        }
    }
    
    async function addBoxToCart() {
        await initialLoad.current;

        // only full boxes can go in the cart
        if (slotsLeft > 0 || !currentBoxId) return;

        if (boxLock.current) return;
        boxLock.current = true;

        // take the currentBoxId, use it to turn into Box type
        const updateBox: Box = {
            id: currentBoxId,
            status: "complete",
            items: boxItems,
        };
        // change status to complete, then add it to cartBoxes
        setCartBoxes(currBoxes => [...currBoxes, updateBox]);
        setBoxItems([]);
        setCurrentBoxId("");

        try {
            const res = await fetch("/api/boxes", {
                method: "PATCH",
                headers: {"Content-Type": "application/json"}
            });
            if (!res.ok) {
                throw new Error("Failed to complete box");
            }
        } catch (error) {
            console.log(error);
            loadBoxes();
        } finally {
            boxLock.current = false;
        }
    }

    async function removeBoxFromCart(boxId: string) {
        console.log("remove box from cart");
        setCartBoxes(boxes => {
            return boxes.filter(box => box.id !== boxId);
        });
        try {
            const res = await fetch("/api/boxes", {
                method: "DELETE",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id: boxId, action: "removeBox"} )
            })
            if (!res.ok) {
                throw new Error("Failed to delete box");
            }
        } catch (error) {
            console.log(error);
            loadBoxes();
        };
    }

    async function loadCart() {
        try {
            const res = await fetch("/api/cart", { cache: "no-store" });
            
            if (!res.ok) {
                throw new Error("Failed to fetch cart");
            };

            const data = await res.json();
            setCartItems(data);
        } catch(error) {
            console.log("LOAD CART FAILED", error);
        }
    }

    // we get the product.id
    async function addToCart(id: number) {
        // wait for intial cart landing first
        await initialLoad.current;

        setCartItems(currItems => {
            // if we dont find the item, in the arrayList add it
            const findItem = currItems.find(item => item.product_id === id);

            if (!findItem) {
                return [...currItems, {product_id: id, quantity: 1}]
            } else {
                return currItems;
            }
        });
        try {
            const res = await fetch("/api/cart", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id})
            });
            // check the HTTP error, if its anything but 200s status
            if (!res.ok) {
                throw new Error("Failed to add to cart"); // manually throw an error
            }
        }
        catch(error) {
            console.log("ADD TO CART FAILED", error);
            // reload the cart before error
            loadCart();
        }
    }

    async function increaseCartQuantity(id: number) {
        if (lockButton.current) return;

        lockButton.current = true;
        setIsLoading(true);
        await initialLoad.current;

        setCartItems(currItems => {
            return currItems.map(item => {
                if (item.product_id === id) {
                    return {...item, quantity: item.quantity + 1}
                } else {
                    return item
                }
            })
        })
        
        try {
            const res = await fetch("/api/cart", {
                method: "PATCH",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id: id, action: "increasing"} )
            });
            if (!res.ok) {
                throw new Error("Failed to increase quantity");
            }
        }
        catch(error) {
            console.log("Failed to increase item", error);
            loadCart();
        } finally {
            setTimeout( () => {
                lockButton.current = false;
                setIsLoading(false);
            }, 300);
        }
    }

    async function decreaseCartQuantity(id: number) {
        const item = cartItems.find(i => i.product_id === id);
        if (!item || item.quantity <= 1) return;
        
        if (lockButton.current) return;

        lockButton.current = true;
        setIsLoading(true);

        await initialLoad.current;

        setCartItems(currItems => {
            return currItems.map(item => {
                if (item.product_id === id && item.quantity !== 1) {
                    return {...item, quantity: item.quantity - 1}
                } else {
                    return item;
                }
            })
        })

        try {
            const res = await fetch("/api/cart", {
                method: "PATCH",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id: id, action: "decreasing"} )
            });
            if (!res.ok) {
                throw new Error("Failed to decrease quantity");
            };
        }
        catch(error) {
            console.log("FAILED TO DECREASE", error);
            loadCart();
        }
        finally {
            setTimeout( () => {
                lockButton.current = false;
                setIsLoading(false);
            }, 300);
        }
    }

    async function removeFromCart(id: number) {
        if (lockButton.current) return;

        lockButton.current = true;
        setIsLoading(true);

        await initialLoad.current;

        setCartItems(currItems => {
            return currItems.filter(item => item.product_id !== id)
        })
        
        // make backend request to delete
        try {
            const res = await fetch("/api/cart", {
                method: "DELETE",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify( {id} ),
            });
            if (!res.ok) {
                throw new Error("Failed to remove from cart");
            }
        }
        catch(error) {
            console.log("Failed to remove", error);
            loadCart();
        }
        finally {
            setTimeout( () => {
                lockButton.current = false;
                setIsLoading(false);
            }, 300);
        }
    }

    return (
        <CartContext.Provider value = { { cartItems, addToCart, increaseCartQuantity, decreaseCartQuantity, removeFromCart, loadCart, isLoading, boxItems, addToBox, removeFromBox, clearBox, removeBoxFromCart, slotsLeft, cartBoxes, addBoxToCart, loadBoxes } }>
            {children}
        </CartContext.Provider>
    )

}
