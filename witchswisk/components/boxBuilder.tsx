'use client';

import { useState } from "react";
import Image from "next/image";
import { X, ChevronUp } from "lucide-react";
import { useCart } from "@/app/context/cartContext";
import { Product, BOX_SIZE, BOX_PRICE, COOKIES_PER_SLOT } from "@/lib/types";

type Props = {
    products: Product[];
};

export default function BoxBuilder({ products }: Props) {
    const { boxItems, removeFromBox, clearBox, slotsLeft, addBoxToCart } = useCart();
    const [isOpen, setIsOpen] = useState(false);

    const isFull = slotsLeft === 0;
    const isEmpty = boxItems.length === 0;

    const findProduct = (productId: number) => products.find(p => p.id === productId);

    function handleAddToCart() {
        addBoxToCart();
        setIsOpen(false);
    }

    return (
        <>
            {/* dim the page while expanded; click to close */}
            {isOpen && (
                <div
                    onClick={() => setIsOpen(false)}
                    className="fixed inset-0 z-40 bg-black/40"
                    aria-hidden="true"
                />
            )}

            <section className="fixed bottom-0 inset-x-0 z-50 flex justify-center pointer-events-none">
                <div className="pointer-events-auto w-full sm:w-4/5 bg-brand rounded-t-2xl shadow-2xl border-t-2 border-white/20">

                    {/* expanded panel — animates open/closed */}
                    <div className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                        <div className="overflow-hidden">
                            <div className="p-5 sm:p-8 pb-2 sm:pb-2">
                                <div className="flex items-end justify-between mb-5">
                                    <div>
                                        <h2 className="text-3xl sm:text-4xl font-bold text-white font-dancing">Build Your Box</h2>
                                        <p className="text-white/70 text-sm">
                                            Pick {BOX_SIZE} flavors · {COOKIES_PER_SLOT} of each · 12 cookies · ${BOX_PRICE.toFixed(2)}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => clearBox()}
                                        disabled={isEmpty}
                                        className="px-4 py-1.5 rounded-lg text-sm font-semibold border-2 border-white text-white transition-all
                                            hover:bg-white/10 cursor-pointer active:scale-95
                                            disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:active:scale-100"
                                    >
                                        Clear Box
                                    </button>
                                </div>

                                {/* big slots */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                                    {Array.from({ length: BOX_SIZE }, (_, index) => {
                                        const item = boxItems[index];

                                        if (!item) {
                                            return (
                                                <div
                                                    key={`empty-${index}`}
                                                    className="aspect-square rounded-xl border-2 border-dashed border-white/40 flex flex-col items-center justify-center text-white/50"
                                                >
                                                    <span className="text-4xl leading-none">+</span>
                                                    <span className="text-xs mt-1">Pick a flavor</span>
                                                    <span className="text-[10px] text-white/40">{COOKIES_PER_SLOT} cookies</span>
                                                </div>
                                            );
                                        }

                                        const product = findProduct(item.product_id);

                                        return (
                                            <div key={item.id} className="relative aspect-square rounded-xl overflow-hidden shadow-md bg-black/20">
                                                {product && (
                                                    <Image src={product.image} alt={product.name} fill sizes="(min-width: 640px) 20vw, 40vw" className="object-cover" />
                                                )}
                                                <span className="absolute top-2 left-2 bg-white text-brand text-xs font-bold rounded-full px-2 py-0.5">
                                                    ×{COOKIES_PER_SLOT}
                                                </span>
                                                <span className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-xs sm:text-sm text-center truncate px-2 py-1">
                                                    {product?.name ?? "Unavailable"}
                                                </span>
                                                <button
                                                    onClick={() => removeFromBox(item.id)}
                                                    aria-label={product ? `Remove ${product.name}` : "Remove"}
                                                    className="absolute top-2 right-2 bg-black/50 rounded-full p-1 text-white/80 hover:text-white hover:scale-110 transition-all cursor-pointer"
                                                >
                                                    <X size={18} />
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* mini bar — always visible */}
                    <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
                        <button
                            onClick={() => setIsOpen(open => !open)}
                            aria-expanded={isOpen}
                            aria-label={isOpen ? "Collapse box" : "Expand box"}
                            className="flex items-center gap-3 min-w-0 cursor-pointer group"
                        >
                            {/* mini slots */}
                            <div className="flex gap-1.5">
                                {Array.from({ length: BOX_SIZE }, (_, index) => {
                                    const item = boxItems[index];
                                    const product = item ? findProduct(item.product_id) : undefined;

                                    return (
                                        <div
                                            key={item?.id ?? `mini-empty-${index}`}
                                            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-md overflow-hidden ${
                                                item ? "bg-black/20" : "border-2 border-dashed border-white/40"
                                            }`}
                                        >
                                            {product && (
                                                <Image src={product.image} alt="" fill sizes="40px" className="object-cover" />
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            <span className="text-white font-semibold text-sm sm:text-base whitespace-nowrap">
                                {isFull ? "Box ready!" : `${boxItems.length} / ${BOX_SIZE}`}
                            </span>

                            <ChevronUp
                                size={22}
                                className={`text-white/70 group-hover:text-white transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                            />
                        </button>

                        <button
                            onClick={handleAddToCart}
                            disabled={!isFull}
                            className="shrink-0 px-5 sm:px-8 py-2 rounded-lg font-semibold bg-white text-brand transition-all
                                hover:scale-105 cursor-pointer active:scale-95
                                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:active:scale-100"
                        >
                            Add to Cart
                        </button>
                    </div>
                </div>
            </section>
        </>
    );
}