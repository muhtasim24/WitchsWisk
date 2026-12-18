'use client';

import { useState } from "react";

export default function CustomForm() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [body, setBody] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<"idle" | "sent" | "failed">("idle");
    const [errors, setErrors] = useState({
        name: "",
        email: "",
        body: "",
    });

    function validate() {
        const newErrors = {
            name: "",
            email: "",
            body: "",
        };

        if (name.trim() === "") {
            newErrors.name = "Name is required";
        }

        const emailParts = email.split("@");
        if (!email.includes("@") || email.trim() === "" || emailParts.length !== 2 || emailParts[0] === "" || emailParts[1] === "") {
            newErrors.email = "Invalid email";
        }

        if (body.trim() === "") {
            newErrors.body = "Message is required";
        } else if (body.trim().length < 10) {
            newErrors.body = "Message must be at least 10 characters";
        }

        return {
            isValid: Object.values(newErrors).every(error => error === ""),
            errors: newErrors,
        };
    }

    const isFormFilled = name.trim() !== "" && email.trim() !== "" && body.trim() !== "";

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const valid = validate();
        setErrors(valid.errors);

        if (!valid.isValid) return;
        if (loading) return;

        setLoading(true);
        setStatus("idle");
        try {
            const res = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, body }),
            });
            if (!res.ok) {
                throw new Error("Failed to send message");
            }
            setName("");
            setEmail("");
            setBody("");
            setErrors({ name: "", email: "", body: "" });
            setStatus("sent");
        } catch (error) {
            console.log("Failed to send message", error);
            setStatus("failed");
        } finally {
            setLoading(false);
        }
    }

    const fieldClass = (hasError: boolean) =>
        `w-full rounded-lg bg-input text-white placeholder:text-white/40 border px-4 transition-colors
        focus:outline-none focus:ring-2 focus:ring-white/60
        ${hasError ? "border-red-400" : "border-white/20 hover:border-white/40"}`;

    return (
        <section className="w-full flex justify-center px-4 py-12 sm:py-16">
            <div className="w-full max-w-3xl bg-brand rounded-2xl shadow-xl p-6 sm:p-10">
                <div className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-bold font-dancing text-white">Contact Us</h1>
                    <p className="text-white/70 mt-2">Questions or custom orders? Send us a note.</p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* left: name + email */}
                    <div className="flex flex-col gap-5">
                        <div>
                            <label htmlFor="contact-name" className="block text-sm font-semibold text-white mb-1.5">Name</label>
                            <input
                                id="contact-name"
                                type="text"
                                placeholder="Your name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                aria-invalid={!!errors.name}
                                aria-describedby="contact-name-error"
                                className={`${fieldClass(!!errors.name)} h-11`}
                            />
                            <p id="contact-name-error" className="text-red-300 text-sm h-5 mt-1">{errors.name}</p>
                        </div>

                        <div>
                            <label htmlFor="contact-email" className="block text-sm font-semibold text-white mb-1.5">Email</label>
                            <input
                                id="contact-email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                aria-invalid={!!errors.email}
                                aria-describedby="contact-email-error"
                                className={`${fieldClass(!!errors.email)} h-11`}
                            />
                            <p id="contact-email-error" className="text-red-300 text-sm h-5 mt-1">{errors.email}</p>
                        </div>
                    </div>

                    {/* right: message */}
                    <div className="flex flex-col">
                        <label htmlFor="contact-body" className="block text-sm font-semibold text-white mb-1.5">Message</label>
                        <textarea
                            id="contact-body"
                            placeholder="What's on your mind?"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            aria-invalid={!!errors.body}
                            aria-describedby="contact-body-error"
                            className={`${fieldClass(!!errors.body)} py-3 min-h-40 flex-1 resize-none`}
                        />
                        <p id="contact-body-error" className="text-red-300 text-sm h-5 mt-1">{errors.body}</p>
                    </div>

                    {/* submit + status */}
                    <div className="sm:col-span-2 flex flex-col items-center gap-3">
                        <button
                            type="submit"
                            disabled={loading || !isFormFilled}
                            className="w-full sm:w-auto px-10 py-3 rounded-lg font-semibold bg-white text-brand transition-all
                                hover:scale-105 active:scale-95 cursor-pointer
                                disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:active:scale-100"
                        >
                            {loading ? "Sending..." : "Send Message"}
                        </button>

                        <p role="status" className="text-sm h-5">
                            {status === "sent" && <span className="text-green-300">Thanks! We'll get back to you soon.</span>}
                            {status === "failed" && <span className="text-red-300">Something went wrong. Please try again.</span>}
                        </p>
                    </div>
                </form>
            </div>
        </section>
    );
}