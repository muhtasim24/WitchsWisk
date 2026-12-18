import { Resend } from "resend";
import { supabaseAdmin } from "./supabase/admin";
import { Order, COOKIES_PER_SLOT } from "./types";

const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(str: string) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

type EmailBox = {
    box_number: number;
    box_price: number;
    items: { product_name: string }[];
};

// an order's boxes with their slots, Box 1 first
async function getOrderBoxes(orderId: string): Promise<EmailBox[]> {
    const { data, error } = await supabaseAdmin
        .from('order_boxes')
        .select('box_number, box_price, items:order_box_items(product_name)')
        .eq('order_id', orderId)
        .order('box_number', { ascending: true })
        .order('id', { referencedTable: 'items', ascending: true });

    if (error || !data) {
        throw new Error('Failed to load order boxes for email');
    }
    return data as EmailBox[];
}

// table rows: a header row per box, then one row per slot
function buildBoxesHtml(boxes: EmailBox[]) {
    return boxes.map(box => `
        <tr>
            <td style="padding: 14px 0 8px 20px; color: #4a2c66; font-weight: 700; font-size: 16px; border-top: 1px solid #ddd;">
                Box ${box.box_number}
            </td>
            <td style="padding: 14px 20px 8px 0; color: #4a2c66; font-weight: 700; text-align: right; border-top: 1px solid #ddd;">
                $${Number(box.box_price).toFixed(2)}
            </td>
        </tr>
        ${box.items.map(item => `
            <tr>
                <td style="padding: 4px 0 4px 32px; color: #333;">${escapeHtml(item.product_name)}</td>
                <td style="padding: 4px 20px 4px 0; color: #666; text-align: right;">×${COOKIES_PER_SLOT}</td>
            </tr>
        `).join('')}
        <tr><td colspan="2" style="padding: 0 0 8px 0;"></td></tr>
    `).join('');
}

// subtotal / shipping / total rows
function buildTotalsHtml(boxes: EmailBox[], totalPrice: number) {
    const boxesSubtotal = boxes.reduce((sum, box) => sum + Number(box.box_price), 0);
    const shipping = Number(totalPrice) - boxesSubtotal;

    return `
        <tr>
            <td style="padding: 14px 0 4px 20px; border-top: 1px solid #ddd; color: #666;">
                ${boxes.length} ${boxes.length === 1 ? "box" : "boxes"}
            </td>
            <td style="padding: 14px 20px 4px 0; border-top: 1px solid #ddd; color: #666; text-align: right;">
                $${boxesSubtotal.toFixed(2)}
            </td>
        </tr>
        <tr>
            <td style="padding: 4px 0 10px 20px; color: #666;">Shipping</td>
            <td style="padding: 4px 20px 10px 0; color: #666; text-align: right;">$${shipping.toFixed(2)}</td>
        </tr>
        <tr>
            <td style="padding: 10px 0 16px 20px; border-top: 1px solid #ddd; font-weight: 600; color: #333;">Total</td>
            <td style="padding: 10px 20px 16px 0; border-top: 1px solid #ddd; font-weight: 600; color: #333; text-align: right;">
                $${Number(totalPrice).toFixed(2)}
            </td>
        </tr>
    `;
}

export async function sendOrderConfirmation(order: Order) {
    const boxes = await getOrderBoxes(order.id);

    const safeName = escapeHtml(order.name);
    const safeAddress = escapeHtml(order.address);
    const shortId = order.id.slice(0, 8);

    const { data, error: sendError } = await resend.emails.send({
        from: "A Witch's Whisk <orders@awitchswhisk.com>",
        to: [order.email, 'awitchswhisk@gmail.com'],
        subject: `Order Confirmed — A Witch's Whisk`,
        html: `
            <div style="background-color: #BC86CE; padding: 30px;">

            <div style="font-family: sans-serif; text-align: center; max-width: 500px; margin: 0 auto; background: white; padding: 25px; border-radius: 10px;">

                <img
                src="https://awitchswhisk.com/logo.png"
                alt="A Witch's Whisk"
                style="width: 120px; margin-bottom: 16px;"
                />

                <h2 style="margin-bottom: 10px;">
                Thanks for your order, ${safeName}!
                </h2>

                <p style="margin-bottom: 20px; color: #444;">
                Order #${shortId} is confirmed. Here's what's in your boxes:
                </p>

                <table style="width: 100%; text-align: left; background: #f7f5f2; border-radius: 6px; margin-bottom: 20px; border-collapse: collapse;">
                    <tbody>
                        ${buildBoxesHtml(boxes)}
                    </tbody>
                    <tfoot>
                        ${buildTotalsHtml(boxes, order.total_price)}
                    </tfoot>
                </table>

                <div style="text-align: left; background: #f7f5f2; border-radius: 6px; padding: 18px 20px; margin-bottom: 20px;">
                    <p style="margin: 0; color: #333;"><strong>Shipping to:</strong></p>
                    <p style="margin: 6px 0 0 0; color: #333;">${safeAddress}</p>
                </div>

            </div>

            </div>
        `,
    });

    if (sendError) {
        throw new Error(`Failed to send confirmation email: ${sendError.message}`);
    }

    return data;
}

export async function sendOrderStatusUpdate(id: string, newStatus: string) {
    const { data: order, error } = await supabaseAdmin
        .from('orders')
        .select('*')
        .eq('id', id)
        .maybeSingle();

    if (error || !order) {
        console.log("ORDER LOAD ERROR:", error);
        throw new Error('Failed to load order for status email');
    }

    const boxes = await getOrderBoxes(order.id);

    const safeName = escapeHtml(order.name);
    const safeAddress = escapeHtml(order.address);
    const shortId = order.id.slice(0, 8);

    const { data, error: sendError } = await resend.emails.send({
        from: "A Witch's Whisk <orders@awitchswhisk.com>",
        to: [order.email, 'awitchswhisk@gmail.com'],
        subject: `Order ${newStatus} — A Witch's Whisk`,
        html: `
            <div style="background-color: #BC86CE; padding: 30px;">

            <div style="font-family: sans-serif; text-align: center; max-width: 500px; margin: 0 auto; background: white; padding: 25px; border-radius: 10px;">

                <img
                src="https://awitchswhisk.com/logo.png"
                alt="A Witch's Whisk"
                style="width: 120px; margin-bottom: 16px;"
                />

                <h2 style="margin-bottom: 10px;">
                Thanks for your order, ${safeName}!
                </h2>

                <p style="margin-bottom: 20px; color: #444;">
                Order #${shortId} has ${newStatus}. Here's what's in your boxes:
                </p>

                <table style="width: 100%; text-align: left; background: #f7f5f2; border-radius: 6px; margin-bottom: 20px; border-collapse: collapse;">
                    <tbody>
                        ${buildBoxesHtml(boxes)}
                    </tbody>
                    <tfoot>
                        ${buildTotalsHtml(boxes, order.total_price)}
                    </tfoot>
                </table>

                <div style="text-align: left; background: #f7f5f2; border-radius: 6px; padding: 18px 20px; margin-bottom: 20px;">
                    <p style="margin: 0; color: #333;"><strong>Shipping to:</strong></p>
                    <p style="margin: 6px 0 0 0; color: #333;">${safeAddress}</p>
                </div>

            </div>

            </div>
        `,
    });

    if (sendError) {
        throw new Error(`Failed to send status email: ${sendError.message}`);
    }

    return data;
}