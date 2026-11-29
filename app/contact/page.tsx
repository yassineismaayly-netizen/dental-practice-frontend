"use client";
import { contactListItems, formDromdownItems, faqItems } from "@/data/data";
import React, { useEffect, useState, useRef } from "react";
import { RiArrowDownSLine } from "@remixicon/react";
import { supabase } from "@/lib/supabase";
import { Turnstile } from "@marsidev/react-turnstile";
import type { TurnstileInstance } from "@marsidev/react-turnstile";

export default function Contact() {
	const [openFaq, setOpenFaq] = useState<number | null>(null);
	const [loading, setLoading] = useState(false);

	const [form, setForm] = useState({
		name: "",
		phone: "",
		service: "",
		preferred_date: "",
		message: "",
	});

	const handleChange = (
		e: React.ChangeEvent<
			HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
		>,
	) => {
		setForm({ ...form, [e.target.name]: e.target.value });
	};

	const [success, setSuccess] = useState("");
	const [slots, setSlots] = useState<string[]>([]);
	const [loadingSlots, setLoadingSlots] = useState(false);
	const [time, setTime] = useState("");
	const [error, setError] = useState("");
	const [captchaToken, setCaptchaToken] = useState("");
	const captchaRef = useRef<TurnstileInstance>(null);

	const handleSubmit = async () => {
		setError("");
		setSuccess("");
		if (!form.name || !form.phone || !form.preferred_date || !time) {
			setError("Please fill in your name, phone, date and choose a time.");
			return;
		}
		if (!captchaToken) {
			setError("Please complete the verification below.");
			return;
		}
		setLoading(true);
		let data: { ok: boolean; error?: string } | null = null;
		try {
			const res = await fetch("/api/book", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					token: captchaToken,
					name: form.name,
					phone: form.phone,
					service: form.service,
					date: form.preferred_date,
					time,
					message: form.message,
				}),
			});
			data = await res.json();
		} catch {
			data = null;
		}
		setLoading(false);
		captchaRef.current?.reset();
		setCaptchaToken("");

		if (!data) {
			setError("Something went wrong. Please try again or call us.");
			return;
		}
		if (data.ok) {
			setSuccess(
				`✅ Appointment confirmed for ${form.preferred_date} at ${time}.`,
			);
			setForm({
				name: "",
				phone: "",
				service: "",
				preferred_date: "",
				message: "",
			});
			setTime("");
			setSlots([]);
			return;
		}
		if (data.error === "taken") {
			setError("Sorry, this time was just taken. Please choose another one.");
			setTime("");
			const { data: fresh } = await supabase.rpc("get_free_slots", {
				p_date: form.preferred_date,
			});
			setSlots((fresh as string[]) || []);
		} else if (data.error === "limit") {
			setError(
				"You already have the maximum of upcoming appointments. Please call us to change them.",
			);
		} else if (data.error === "captcha") {
			setError("Verification failed. Please try again.");
		} else {
			setError("Please check your name and phone number.");
		}
	};

	useEffect(() => {
		if (!form.preferred_date) {
			setSlots([]);
			return;
		}
		setLoadingSlots(true);
		setTime("");
		supabase
			.rpc("get_free_slots", { p_date: form.preferred_date })
			.then(({ data }) => {
				setSlots((data as string[]) || []);
				setLoadingSlots(false);
			});
	}, [form.preferred_date]);

	return (
		<>
			{/* Header */}
			<section className="pt-40 pb-16">
				<div className="container text-center max-w-2xl mx-auto">
					<p className="subtitle">Contact Us</p>
					<h1 className="text-3xl md:text-5xl font-bold mt-2">
						Book an <span className="text-primary-600">Appointment</span>
					</h1>
					<p className="mt-4 text-gray-600">
						Lorem ipsum dolor sit amet consectetur. Eget ligula pharetra
						vulputate ac dictumst.
					</p>
				</div>
			</section>

			{/* Contact Info + Form */}
			<section className="pb-20">
				<div className="container grid lg:grid-cols-[1fr_1.5fr] gap-12 items-start">
					{/* Contact Info */}
					<div className="space-y-6">
						<h2 className="title">Get in Touch</h2>
						<p className="text-gray-600">
							Lorem ipsum dolor sit amet consectetur. Eget ligula pharetra
							vulputate ac dictumst.
						</p>
						<div className="space-y-4 mt-6">
							{contactListItems.map((item) => {
								const Icon = item.icon;
								return (
									<div key={item.id} className="flex items-start gap-4">
										<div className="size-11 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 shrink-0">
											<Icon size={20} />
										</div>
										<div>
											<p className="font-semibold">{item.title}</p>
											<p className="text-gray-600">{item.text}</p>
										</div>
									</div>
								);
							})}
						</div>
					</div>

					{/* Form */}
					<div className="bg-primary-100/30 border border-primary-200 rounded-2xl p-8 space-y-5">
						<h2 className="card-title">Book an Appointment</h2>

						{success && (
							<div className="bg-green-100 text-green-700 px-4 py-3 rounded-lg text-sm font-medium">
								{success}
							</div>
						)}
						{error && (
							<div className="bg-red-100 text-red-700 px-4 py-3 rounded-lg text-sm font-medium">
								{error}
							</div>
						)}

						<div className="grid sm:grid-cols-2 gap-4">
							<div className="space-y-1">
								<label className="text-sm font-medium">Full Name *</label>
								<input
									type="text"
									name="name"
									value={form.name}
									onChange={handleChange}
									placeholder="John Doe"
									className="w-full border border-primary-200 rounded-lg px-4 py-3 bg-white focus:ring-2 focus:ring-primary-400"
								/>
							</div>
							<div className="space-y-1">
								<label className="text-sm font-medium">Phone *</label>
								<input
									type="tel"
									name="phone"
									value={form.phone}
									onChange={handleChange}
									placeholder="+212 6XX XXX XXX"
									className="w-full border border-primary-200 rounded-lg px-4 py-3 bg-white focus:ring-2 focus:ring-primary-400"
								/>
							</div>
						</div>

						<div className="space-y-1">
							<label className="text-sm font-medium">Date *</label>
							<input
								type="date"
								name="preferred_date"
								value={form.preferred_date}
								onChange={handleChange}
								min={new Date().toLocaleDateString("en-CA")}
								max={new Date(
									Date.now() + 30 * 24 * 60 * 60 * 1000,
								).toLocaleDateString("en-CA")}
								suppressHydrationWarning
								className="w-full border border-primary-200 rounded-lg px-4 py-3 bg-white focus:ring-2 focus:ring-primary-400"
							/>
						</div>

						{form.preferred_date && (
							<div className="space-y-2">
								<label className="text-sm font-medium">Time *</label>
								{loadingSlots ? (
									<p className="text-sm text-gray-400">Loading...</p>
								) : slots.length === 0 ? (
									<p className="text-sm text-gray-500">
										No free slot on this day. Please choose another date.
									</p>
								) : (
									<div className="grid grid-cols-4 gap-2">
										{slots.map((s) => (
											<button
												key={s}
												type="button"
												onClick={() => setTime(s)}
												className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
													time === s
														? "bg-primary-500 text-white border-primary-500"
														: "bg-white border-primary-200 text-gray-700 hover:border-primary-400"
												}`}
											>
												{s}
											</button>
										))}
									</div>
								)}
							</div>
						)}

						<div className="space-y-1">
							<label className="text-sm font-medium">Service</label>
							<div className="relative">
								<select
									name="service"
									value={form.service}
									onChange={handleChange}
									className="w-full border border-primary-200 rounded-lg px-4 py-3 bg-white appearance-none focus:ring-2 focus:ring-primary-400"
								>
									<option value="">Select a service</option>
									{formDromdownItems.map((item, i) => (
										<option key={i} value={item}>
											{item}
										</option>
									))}
								</select>
								<RiArrowDownSLine className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
							</div>
						</div>

						<div className="space-y-1">
							<label className="text-sm font-medium">Message</label>
							<textarea
								name="message"
								value={form.message}
								onChange={handleChange}
								placeholder="Tell us more about your visit..."
								rows={4}
								className="w-full border border-primary-200 rounded-lg px-4 py-3 bg-white resize-none focus:ring-2 focus:ring-primary-400"
							/>
						</div>
						<Turnstile
							ref={captchaRef}
							siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
							onSuccess={setCaptchaToken}
							onExpire={() => setCaptchaToken("")}
						/>
						<button
							type="button"
							onClick={handleSubmit}
							disabled={loading}
							className="primary-btn w-full disabled:opacity-60"
						>
							{loading ? "Sending..." : "Book Appointment"}
						</button>
					</div>
				</div>
			</section>

			{/* FAQ */}
			<section className="pb-28 py-20 bg-primary-100/20">
				<div className="container max-w-3xl">
					<div className="text-center mb-12">
						<p className="subtitle">FAQS</p>
						<h2 className="title">Frequently Asked Questions</h2>
					</div>
					<div className="space-y-4">
						{faqItems.map((faq) => (
							<div
								key={faq.id}
								className="border border-primary-200 rounded-xl overflow-hidden bg-white"
							>
								<button
									type="button"
									className="w-full flex items-center justify-between px-6 py-4 text-left font-semibold hover:bg-primary-50 transition-colors"
									onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
								>
									<span>{faq.title}</span>
									<RiArrowDownSLine
										className={`shrink-0 text-primary-600 transition-transform ${openFaq === faq.id ? "rotate-180" : ""}`}
									/>
								</button>
								{openFaq === faq.id && (
									<div className="px-6 pb-5 text-gray-600">{faq.text}</div>
								)}
							</div>
						))}
					</div>
				</div>
			</section>
		</>
	);
}
