import { createServerSupabase } from "@/lib/supabase/server";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import StatusBar from "@/components/statusBar";
import UpdateOrderBtn from "@/components/admin/updateOrderBtn";
import { COOKIES_PER_SLOT } from "@/lib/types";

export default async function OrderDetails({
    params,
}: {
    params: Promise<{ order_id: string }>;
}) {
    const { order_id } = await params;
    const supabase = await createServerSupabase();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return redirect("/");

    const { data, error } = await supabase.from('users').select('*').eq('id', user.id).maybeSingle();

    if (error || !data) {
        console.error(error);
        redirect("/");
    }

    if (!data.is_admin) {
        redirect("/");
    }

    const order = await supabase.from('orders').select('*').eq('id', order_id).single();
    if (order.error || !order.data) return notFound();
    const orderDetails = order.data;

    // this order's boxes, each with its slots and the product's current image
    const { data: orderBoxes, error: boxError } = await supabase
        .from('order_boxes')
        .select('id, box_number, box_price, items:order_box_items(id, product_name, products(image))')
        .eq('order_id', order_id)
        .order('box_number', { ascending: true })
        .order('id', { referencedTable: 'items', ascending: true });

    if (boxError || !orderBoxes) return notFound();

    const formattedDate = new Date(orderDetails.created_at).toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "America/New_York",
    });

    let statusBtn = null;
    if (orderDetails.status === "Paid") {
        statusBtn = "Mark as Shipped";
    } else if (orderDetails.status === "Shipped") {
        statusBtn = "Mark as Delivered";
    }

    return (
        <div className="max-w-3xl mx-auto p-4 md:p-8">

            <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-4 hover:underline"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to All Orders
            </Link>

            {/* order info */}
            <div className="bg-brand rounded-xl p-4 md:p-6 mb-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                    <h1 className="text-2xl font-bold">Order #{order_id.slice(0,8)}</h1>
                    <span className="text-sm text-muted-foreground">{formattedDate}</span>
                </div>

                <StatusBar status={orderDetails.status} />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm mt-2">
                    <div>
                        <span className="text-muted-foreground">Name:</span>{" "}
                        <span className="font-medium">{orderDetails.name}</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground">Shipping Address:</span>{" "}
                        <span className="font-medium">{orderDetails.address}</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground">Total:</span>{" "}
                        <span className="font-medium">${Number(orderDetails.total_price).toFixed(2)}</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground">Boxes:</span>{" "}
                        <span className="font-medium">{orderBoxes.length}</span>
                    </div>
                </div>

                {statusBtn && (
                    <div className="mt-5 pt-4 border-t border-white/10">
                        <UpdateOrderBtn orderId={orderDetails.id} status={statusBtn} />
                    </div>
                )}
            </div>

            {/* boxes */}
            <div className="flex flex-col gap-4">
                {orderBoxes.map(box => (
                    <div key={box.id} className="bg-brand rounded-xl p-4 md:p-6">
                        {/* box header */}
                        <div className="flex justify-between items-center mb-3">
                            <h2 className="text-2xl font-bold font-dancing">Box {box.box_number}</h2>
                            <span className="font-semibold">${Number(box.box_price).toFixed(2)}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">12 cookies</p>

                        {/* this box's slots */}
                        <div className="flex flex-col divide-y divide-muted">
                            {box.items.map(item => (
                                <div key={item.id} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
                                    <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-input">
                                        {item.products?.image && (
                                            <Image
                                                src={item.products.image}
                                                alt={item.product_name}
                                                fill
                                                sizes="56px"
                                                className="object-cover"
                                            />
                                        )}
                                    </div>

                                    <h3 className="flex-1 min-w-0 font-medium truncate">{item.product_name}</h3>
                                    <span className="text-sm text-muted-foreground shrink-0">×{COOKIES_PER_SLOT}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

        </div>
    );
}