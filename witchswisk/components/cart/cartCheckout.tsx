'use client';
import { useState } from "react";
import { useCart } from "@/app/context/cartContext";
import { Box, BOX_PRICE, SHIPPING_PRICE, type Product } from "@/lib/types";

type Props = {
    products: Product[];
};

function getFlavorNames(box: Box, products: Product[]) {
    return Array.from(new Set(box.items.map(item => item.product_id)))
        .map(productId => products.find(p => p.id === productId)?.name ?? "Unavailable")
        .join(" · ");
}

export default function CartCheckout({ products }: Props) {
    const { cartBoxes, loadBoxes } = useCart();
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const isEmpty = cartBoxes.length === 0;
    const subTotal = cartBoxes.length * BOX_PRICE;
    const shippingPrice = isEmpty ? 0 : SHIPPING_PRICE;
    const totalPrice = subTotal + shippingPrice;

    async function handleCheckout() {
        if (isLoading || isEmpty) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const res = await fetch("/api/checkout_session", { method: "POST" });
            const data = await res.json();

            if (!res.ok) {
                setErrorMessage(data.error ?? "Something went wrong. Please try again.");
                // a box may have been removed (e.g. sold out) — refresh the cart
                if (res.status === 409) loadBoxes();
                return;
            }

            // send the browser to Stripe
            window.location.href = data.url;
        } catch (error) {
            console.log("CHECKOUT FAILED", error);
            setErrorMessage("Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col">
            <h2 className="text-xl font-bold text-white mb-4 font-dancing uppercase">Order Summary</h2>

            <div className="flex flex-col gap-3 max-h-64 overflow-y-auto pr-2">
                {cartBoxes.map((box, index) => (
                    <div key={box.id} className="text-sm text-white border-b border-white/20 pb-2">
                        <div className="flex justify-between items-center gap-2">
                            <span className="font-semibold">Box {index + 1}</span>
                            <span className="font-semibold shrink-0">${BOX_PRICE.toFixed(2)}</span>
                        </div>
                        <p className="text-white/60 text-xs truncate">{getFlavorNames(box, products)}</p>
                    </div>
                ))}
            </div>

            <div className="mt-4 pt-4 border-t border-white/30 flex flex-col gap-1 text-sm text-white/90">
                <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>${subTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>${shippingPrice.toFixed(2)}</span>
                </div>
            </div>

            <div className="mt-3 pt-3 border-t border-white">
                <h1 className="text-xl font-semibold text-white mb-3">Total Price: ${totalPrice.toFixed(2)}</h1>

                <button
                    onClick={handleCheckout}
                    disabled={isEmpty || isLoading}
                    className="w-full px-6 py-2 rounded-lg font-semibold transition-all active:scale-95 bg-white text-brand hover:bg-gray-100 cursor-pointer
                        disabled:bg-gray-400 disabled:text-white disabled:cursor-not-allowed disabled:active:scale-100"
                >
                    {isLoading ? "Redirecting to checkout..." : "GO TO CHECKOUT"}
                </button>

                {errorMessage && (
                    <p className="text-red-300 text-sm text-center mt-2">{errorMessage}</p>
                )}
            </div>
        </div>
    );
}