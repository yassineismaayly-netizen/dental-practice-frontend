"use client";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import {
	RiDashboardLine,
	RiCalendarCheckLine,
	RiLogoutBoxLine,
	RiSearchLine,
	RiCheckLine,
	RiCloseLine,
	RiDeleteBinLine,
	RiTimeLine,
	RiPhoneLine,
	RiStethoscopeLine,
	RiFileListLine,
	RiMedicineBottleLine,
} from "@remixicon/react";
import { formDromdownItems } from "@/data/data";
import Facturation from "./components/Facturation";
import { RiWhatsappLine } from "@remixicon/react";
import Ordonnances from "./components/Ordonnances";

type Booking = {
	id: string;
	name: string;
	phone: string;
	service: string;
	preferred_date: string;
	message: string;
	status: string;
	created_at: string;
	preferred_time: string | null;
};

const STATUS_STYLES: Record<string, string> = {
	pending: "bg-amber-100 text-amber-700",
	confirmed: "bg-emerald-100 text-emerald-700",
	cancelled: "bg-red-100 text-red-600",
};

function getInitials(name: string) {
	return name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

const AVATAR_COLORS = [
	"bg-violet-500",
	"bg-blue-500",
	"bg-emerald-500",
	"bg-rose-500",
	"bg-amber-500",
	"bg-cyan-500",
];
function avatarColor(name: string) {
	return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

export default function AdminPage() {
	const [bookings, setBookings] = useState<Booking[]>([]);
	const [loading, setLoading] = useState(true);
	const [filter, setFilter] = useState("all");
	const [search, setSearch] = useState("");
	const [serviceFilter, setServiceFilter] = useState("all");
	const [dateFilter, setDateFilter] = useState("");
	const [password, setPassword] = useState("");

	const [newCount, setNewCount] = useState(0);
	const [authed, setAuthed] = useState(false);
	const [checking, setChecking] = useState(true);
	const isFirstFetch = useRef(true);
	const [rescheduling, setRescheduling] = useState<Booking | null>(null);
	const [newDate, setNewDate] = useState("");

	const [showModal, setShowModal] = useState(false);
	const [newBooking, setNewBooking] = useState({
		name: "",
		phone: "",
		service: "",
		preferred_date: "",
		message: "",
	});
	const [adding, setAdding] = useState(false);

	const [currentPage, setCurrentPage] = useState(1);

	const [page, setPage] = useState<
		"dashboard" | "history" | "facturation" | "ordonnances"
	>("dashboard");

	const [newTime, setNewTime] = useState("");
	const [modalSlots, setModalSlots] = useState<string[]>([]);
	const [modalError, setModalError] = useState("");
	const [resTime, setResTime] = useState("");
	const [resSlots, setResSlots] = useState<string[]>([]);
	const [resError, setResError] = useState("");
	const [email, setEmail] = useState("");
	const [loginError, setLoginError] = useState("");
	const [loggingIn, setLoggingIn] = useState(false);

	useEffect(() => {
		setCurrentPage(1);
	}, [filter, search, serviceFilter, dateFilter, page]);

	const fetchBookings = async () => {
		setLoading(true);
		const { data } = await supabase
			.from("bookings")
			.select("*")
			.order("created_at", { ascending: false });
		setBookings(data || []);
		setLoading(false);
		isFirstFetch.current = false;
	};

	//booking
	const addBooking = async () => {
		setModalError("");
		if (
			!newBooking.name ||
			!newBooking.phone ||
			!newBooking.preferred_date ||
			!newTime
		) {
			setModalError("Name, phone, date and time are required.");
			return;
		}
		setAdding(true);
		const { data, error } = await supabase.rpc("admin_book_slot", {
			p_name: newBooking.name,
			p_phone: newBooking.phone,
			p_service: newBooking.service,
			p_date: newBooking.preferred_date,
			p_time: newTime,
			p_message: newBooking.message,
		});
		setAdding(false);
		if (error || !data) {
			setModalError("Something went wrong. Try again.");
			return;
		}
		if (!data.ok) {
			setModalError(
				data.error === "taken"
					? "This hour was just taken. Pick another."
					: "Check the name and phone number.",
			);
			return;
		}
		setNewBooking({
			name: "",
			phone: "",
			service: "",
			preferred_date: "",
			message: "",
		});
		setNewTime("");
		setShowModal(false);
	};

	// Realtime + initial fetch
	useEffect(() => {
		if (!authed) return;
		fetchBookings();

		const channel = supabase
			.channel("bookings-realtime")
			.on(
				"postgres_changes",
				{ event: "INSERT", schema: "public", table: "bookings" },
				(payload) => {
					if (!isFirstFetch.current) {
						setBookings((prev) => [payload.new as Booking, ...prev]);
						setNewCount((prev) => prev + 1);
					}
				},
			)
			.subscribe();

		return () => {
			supabase.removeChannel(channel);
		};
	}, [authed]);

	//timeslots booking
	useEffect(() => {
		if (!showModal || !newBooking.preferred_date) {
			setModalSlots([]);
			return;
		}
		setNewTime("");
		supabase
			.rpc("get_free_slots", { p_date: newBooking.preferred_date })
			.then(({ data }) => setModalSlots((data as string[]) || []));
	}, [showModal, newBooking.preferred_date]);

	useEffect(() => {
		if (!rescheduling || !newDate) {
			setResSlots([]);
			return;
		}
		setResTime("");
		supabase
			.rpc("get_free_slots", { p_date: newDate })
			.then(({ data }) => setResSlots((data as string[]) || []));
	}, [rescheduling, newDate]);

	const updateStatus = async (id: string, status: string) => {
		await supabase.from("bookings").update({ status }).eq("id", id);
		setBookings((prev) =>
			prev.map((b) => (b.id === id ? { ...b, status } : b)),
		);
	};

	const deleteBooking = async (id: string) => {
		await supabase.from("bookings").delete().eq("id", id);
		setBookings((prev) => prev.filter((b) => b.id !== id));
	};

	useEffect(() => {
		supabase.auth.getSession().then(({ data }) => {
			setAuthed(!!data.session);
			setChecking(false);
		});
		const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
			setAuthed(!!session);
		});
		return () => sub.subscription.unsubscribe();
	}, []);

	const reschedule = async () => {
		if (!rescheduling || !newDate || !resTime) return;
		setResError("");
		const { data, error } = await supabase.rpc("reschedule_booking", {
			p_id: String(rescheduling.id),
			p_date: newDate,
			p_time: resTime,
		});
		if (error || !data?.ok) {
			setResError(
				data?.error === "taken"
					? "This hour was just taken. Pick another."
					: "Something went wrong. Try again.",
			);
			return;
		}
		setBookings((prev) =>
			prev.map((b) =>
				b.id === rescheduling.id
					? {
							...b,
							preferred_date: newDate,
							preferred_time: resTime,
							status: "confirmed",
						}
					: b,
			),
		);
		setRescheduling(null);
		setNewDate("");
		setResTime("");
	};

	const csvCell = (v: unknown) => {
		let s = String(v ?? "").replace(/\r?\n/g, " ");
		if (/^[=+\-@\t\r]/.test(s) && !/^\+?[\d\s]+$/.test(s)) s = `'${s}`;
		return `"${s.replace(/"/g, '""')}"`;
	};

	const exportCSV = () => {
		const headers = [
			"Name",
			"Phone",
			"Service",
			"Preferred Date",
			"Message",
			"Status",
			"Created At",
		];
		const rows = filtered.map((b) => [
			b.name,
			b.phone,
			b.service,
			b.preferred_date,
			b.message,
			b.status,
			new Date(b.created_at).toLocaleDateString("fr-MA"),
		]);
		const csv = [headers, ...rows].map((r) => r.map(csvCell).join(","))
		const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	};

	const handleLogin = async () => {
		setLoginError("");
		setLoggingIn(true);
		const { error } = await supabase.auth.signInWithPassword({
			email,
			password,
		});
		setLoggingIn(false);
		if (error) setLoginError("Incorrect email or password");
	};

	const today = new Date().toISOString().slice(0, 10);

	const activeBookings = bookings.filter(
		(b) => !b.preferred_date || b.preferred_date >= today,
	);

	const historyBookings = bookings.filter(
		(b) => b.preferred_date && b.preferred_date < today,
	);

	const source = page === "history" ? historyBookings : activeBookings;

	const filtered = source
		.filter((b) => filter === "all" || b.status === filter)
		.filter((b) => serviceFilter === "all" || b.service === serviceFilter)
		.filter((b) => !dateFilter || b.preferred_date === dateFilter)
		.filter(
			(b) =>
				b.name.toLowerCase().includes(search.toLowerCase()) ||
				b.phone.includes(search),
		)
		.sort((a, b) => {
			const dir = page === "history" ? -1 : 1;
			return (
				dir *
				((a.preferred_date || "").localeCompare(b.preferred_date || "") ||
					(a.preferred_time || "").localeCompare(b.preferred_time || ""))
			);
		});

	const PAGE_SIZE = 8;
	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const safePage = Math.min(currentPage, totalPages);
	const pageRows = filtered.slice(
		(safePage - 1) * PAGE_SIZE,
		safePage * PAGE_SIZE,
	);

	const services = [...new Set(bookings.map((b) => b.service).filter(Boolean))];

	const counts =
		page === "history"
			? {
					total: historyBookings.length,
					pending: historyBookings.filter((b) => b.status === "pending").length,
					confirmed: historyBookings.filter((b) => b.status === "confirmed")
						.length,
					cancelled: historyBookings.filter((b) => b.status === "cancelled")
						.length,
				}
			: {
					total: activeBookings.length,
					pending: activeBookings.filter((b) => b.status === "pending").length,
					confirmed: activeBookings.filter((b) => b.status === "confirmed")
						.length,
					cancelled: activeBookings.filter((b) => b.status === "cancelled")
						.length,
				};

	if (checking) return null;

	if (!authed)
		return (
			<div className="min-h-screen bg-[#0f1117] flex items-center justify-center px-4">
				<div className="w-full max-w-sm">
					<div className="flex items-center gap-3 mb-8 justify-center">
						<div className="size-9 bg-primary-500 rounded-lg flex items-center justify-center">
							<RiStethoscopeLine size={20} className="text-white" />
						</div>
						<span className="text-white text-xl font-bold">Dentora Admin</span>
					</div>
					<div className="bg-[#1a1d27] border border-white/10 rounded-2xl p-8 space-y-4">
						<h1 className="text-white text-xl font-semibold">Sign in</h1>
						<p className="text-gray-400 text-sm">
							Enter your password to access the dashboard
						</p>
						<input
							type="email"
							placeholder="Email"
							value={email}
							onChange={(e) => {
								setEmail(e.target.value);
								setLoginError("");
							}}
							className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 transition-colors"
						/>
						<input
							type="password"
							placeholder="Password"
							value={password}
							onChange={(e) => {
								setPassword(e.target.value);
								setLoginError("");
							}}
							onKeyDown={(e) => e.key === "Enter" && handleLogin()}
							className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-primary-500 transition-colors"
						/>
						{loginError && <p className="text-red-400 text-sm">{loginError}</p>}
						<button
							type="button"
							onClick={handleLogin}
							disabled={loggingIn}
							className="w-full bg-primary-500 hover:bg-primary-600 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60"
						>
							{loggingIn ? "Signing in..." : "Sign in"}
						</button>
					</div>
				</div>
			</div>
		);

	return (
		<div className="min-h-screen bg-[#f5f6fa] flex">
			{/* Sidebar */}
			<aside className="w-60 shrink-0 bg-[#0f1117] min-h-screen flex flex-col fixed top-0 left-0 z-40">
				<div className="flex items-center gap-3 px-6 py-6 border-b border-white/10">
					<div className="size-8 bg-primary-500 rounded-lg flex items-center justify-center">
						<RiStethoscopeLine size={18} className="text-white" />
					</div>
					<span className="text-white font-bold text-lg">Dentora</span>
				</div>
				<nav className="flex-1 px-4 py-6 space-y-1">
					<p className="text-gray-500 text-xs uppercase tracking-widest px-2 mb-3">
						General
					</p>
					<button
						type="button"
						className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
							page === "dashboard"
								? "bg-primary-500/10 text-primary-400"
								: "text-gray-400 hover:text-white hover:bg-white/5"
						}`}
						onClick={() => setPage("dashboard")}
					>
						<RiDashboardLine size={18} /> Dashboard
					</button>
					<button
						type="button"
						onClick={() => setPage("facturation")}
						className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
							page === "facturation"
								? "bg-primary-500/10 text-primary-400"
								: "text-gray-400 hover:text-white hover:bg-white/5"
						}`}
					>
						<RiFileListLine size={18} /> Facturation
					</button>
					<button
						type="button"
						onClick={() => setPage("ordonnances")}
						className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
							page === "ordonnances"
								? "bg-primary-500/10 text-primary-400"
								: "text-gray-400 hover:text-white hover:bg-white/5"
						}`}
					>
						<RiMedicineBottleLine size={18} /> Ordonnances
					</button>
				</nav>
				<button
					type="button"
					onClick={() => setPage("history")}
					className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors ${
						page === "history"
							? "bg-primary-500/10 text-primary-400"
							: "text-gray-400 hover:text-white hover:bg-white/5"
					}`}
				>
					<RiTimeLine size={18} /> History
				</button>
				<div className="px-4 py-6 border-t border-white/10">
					<div className="flex items-center gap-3 px-3 pb-4">
						<div className="size-9 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
							A
						</div>
						<div>
							<p className="text-white text-sm font-medium leading-tight">
								Admin
							</p>
							<p className="text-gray-500 text-xs">Dentora</p>
						</div>
					</div>
					<button
						type="button"
						onClick={() => supabase.auth.signOut()}
						className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-400/5 text-sm transition-colors"
					>
						<RiLogoutBoxLine size={18} /> Logout
					</button>
				</div>
			</aside>

			{/* Main */}
			<main className="ml-60 flex-1 p-8">
				<div className="mb-8">
					{page !== "facturation" && page !== "ordonnances" && (
						<div className="flex items-center justify-between mb-8">
							<div>
								<div className="flex items-center gap-3">
									{page === "history" && (
										<button
											type="button"
											onClick={() => setPage("dashboard")}
											className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
										>
											← Back
										</button>
									)}
									<h1 className="text-2xl font-bold text-gray-900">
										{page === "history" ? "History" : "Dashboard"}
									</h1>
									{newCount > 0 && (
										<button
											type="button"
											onClick={() => setNewCount(0)}
											className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full animate-pulse"
										>
											+{newCount} new
										</button>
									)}
								</div>
							</div>
							{page === "dashboard" && (
								<button
									type="button"
									onClick={() => setShowModal(true)}
									className="bg-primary-500 hover:bg-primary-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
								>
									+ New Booking
								</button>
							)}
							{rescheduling && (
								<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
									<div className="bg-white rounded-2xl p-8 w-full max-w-sm space-y-4 shadow-xl">
										<div className="flex items-center justify-between">
											<h2 className="text-lg font-bold">Change date</h2>
											<button
												type="button"
												onClick={() => setRescheduling(null)}
												className="text-gray-400 hover:text-gray-600"
											>
												<RiCloseLine size={22} />
											</button>
										</div>
										<p className="text-sm text-gray-500">
											{rescheduling.name} · currently{" "}
											{rescheduling.preferred_date || "no date"}
										</p>
										<input
											type="date"
											value={newDate}
											min={new Date().toLocaleDateString("en-CA")}
											onChange={(e) => setNewDate(e.target.value)}
											className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
										/>
										{newDate &&
											(resSlots.length === 0 ? (
												<p className="text-sm text-gray-500">
													No free slot on this day.
												</p>
											) : (
												<div className="grid grid-cols-4 gap-2">
													{resSlots.map((s) => (
														<button
															key={s}
															type="button"
															onClick={() => setResTime(s)}
															className={`py-1.5 rounded-lg text-sm font-medium border transition-colors ${
																resTime === s
																	? "bg-primary-500 text-white border-primary-500"
																	: "border-gray-200 text-gray-700 hover:border-primary-400"
															}`}
														>
															{s}
														</button>
													))}
												</div>
											))}
										{resError && (
											<p className="text-red-500 text-sm">{resError}</p>
										)}
										<button
											type="button"
											onClick={reschedule}
											disabled={!resTime}
											className="w-full bg-primary-500 hover:bg-primary-600 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60"
										>
											Save new date and time
										</button>
									</div>
								</div>
							)}
						</div>
					)}
					<p className="text-gray-500 text-sm mt-1">
						{new Date().toLocaleDateString("en-US", {
							weekday: "long",
							day: "numeric",
							month: "long",
							year: "numeric",
						})}
					</p>
				</div>

				{page === "facturation" ? (
					<Facturation />
				) : page === "ordonnances" ? (
					<Ordonnances />
				) : (
					<>
						{/* Stats */}
						<div className="bg-white rounded-2xl border border-gray-100 p-6 mb-8 grid grid-cols-4 divide-x divide-gray-100">
							{[
								{
									label: "Total Bookings",
									value: counts.total,
									icon: RiCalendarCheckLine,
									color: "text-primary-600",
									bg: "bg-primary-100",
								},
								{
									label: "Pending",
									value: counts.pending,
									icon: RiTimeLine,
									color: "text-amber-600",
									bg: "bg-amber-100",
								},
								{
									label: "Confirmed",
									value: counts.confirmed,
									icon: RiCheckLine,
									color: "text-emerald-600",
									bg: "bg-emerald-100",
								},
								{
									label: "Cancelled",
									value: counts.cancelled,
									icon: RiCloseLine,
									color: "text-red-500",
									bg: "bg-red-100",
								},
							].map((s) => {
								const Icon = s.icon;
								return (
									<div
										key={s.label}
										className="flex items-center gap-4 px-6 first:pl-0 last:pr-0"
									>
										<div
											className={`size-12 rounded-full ${s.bg} ${s.color} flex items-center justify-center`}
										>
											<Icon size={22} />
										</div>
										<div>
											<p className="text-xs text-gray-400">{s.label}</p>
											<p className="text-2xl font-bold text-gray-900">
												{s.value}
											</p>
										</div>
									</div>
								);
							})}
						</div>

						{/* Bookings */}
						<div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
							<div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 gap-4 flex-wrap">
								<div className="flex gap-2">
									{["all", "pending", "confirmed", "cancelled"].map((f) => (
										<button
											key={f}
											type="button"
											onClick={() => setFilter(f)}
											className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors ${filter === f ? "bg-primary-500 text-white" : "text-gray-500 hover:bg-gray-100"}`}
										>
											{f}
										</button>
									))}
								</div>
								<div className="flex items-center gap-3 flex-wrap">
									<div className="relative">
										<RiSearchLine
											size={16}
											className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
										/>
										<input
											type="text"
											placeholder="Search name or phone..."
											value={search}
											onChange={(e) => setSearch(e.target.value)}
											className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-primary-400 w-56"
										/>
									</div>
									<select
										value={serviceFilter}
										onChange={(e) => setServiceFilter(e.target.value)}
										className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
									>
										<option value="all">All services</option>
										{formDromdownItems.map((s) => (
											<option key={s} value={s}>
												{s}
											</option>
										))}
									</select>
									<input
										type="date"
										value={dateFilter}
										onChange={(e) => setDateFilter(e.target.value)}
										className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary-400 text-gray-500"
									/>
									{dateFilter && (
										<button
											type="button"
											onClick={() => setDateFilter("")}
											className="text-xs text-red-400 hover:text-red-600"
										>
											Clear
										</button>
									)}
									<button
										type="button"
										onClick={exportCSV}
										className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-500 hover:bg-gray-100 transition-colors"
									>
										⬇ Export CSV
									</button>
								</div>
							</div>

							{loading ? (
								<p className="text-center text-gray-400 py-20">Loading...</p>
							) : filtered.length === 0 ? (
								<p className="text-center text-gray-400 py-20">
									No bookings found.
								</p>
							) : (
								<>
									<div className="overflow-x-auto">
										<table className="w-full text-sm">
											<thead>
												<tr className="text-left text-xs text-gray-400 border-b border-gray-100">
													<th className="px-6 py-3 font-medium">Patient</th>
													<th className="px-3 py-3 font-medium">Phone</th>
													<th className="px-3 py-3 font-medium">Service</th>
													<th className="px-3 py-3 font-medium">Date</th>
													<th className="px-3 py-3 font-medium">Time</th>
													<th className="px-3 py-3 font-medium">Status</th>
													<th className="px-6 py-3 font-medium text-right">
														Actions
													</th>
												</tr>
											</thead>
											<tbody className="divide-y divide-gray-50">
												{pageRows.map((b) => (
													<tr
														key={b.id}
														className="hover:bg-gray-50/60 transition-colors"
													>
														<td className="px-6 py-3">
															<div className="flex items-center gap-3">
																<div
																	className={`size-9 rounded-full ${avatarColor(b.name)} flex items-center justify-center text-white text-xs font-bold shrink-0`}
																>
																	{getInitials(b.name)}
																</div>
																<div className="min-w-0">
																	<p className="font-semibold text-gray-900 truncate">
																		{b.name}
																	</p>
																	{b.message && (
																		<p className="text-xs text-gray-400 truncate max-w-[200px] italic">
																			"{b.message}"
																		</p>
																	)}
																</div>
															</div>
														</td>
														<td className="px-3 py-3 text-gray-600 whitespace-nowrap">
															{b.phone}
														</td>
														<td className="px-3 py-3 text-gray-600">
															{b.service || "—"}
														</td>
														<td className="px-3 py-3 text-gray-600 whitespace-nowrap">
															{b.preferred_date || "—"}
														</td>
														<td className="px-3 py-3 text-gray-600 whitespace-nowrap">
															{b.preferred_time || "—"}
														</td>
														<td className="px-3 py-3">
															<span
																className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${STATUS_STYLES[b.status]}`}
															>
																{b.status}
															</span>
														</td>
														<td className="px-6 py-3">
															<div className="flex items-center justify-end gap-1">
																<a
																	href={`tel:${b.phone}`}
																	title="Call"
																	className="size-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors"
																>
																	<RiPhoneLine size={15} />
																</a>
																<a
																	href={`https://wa.me/${b.phone.replace(/\s+/g, "").replace("+", "")}?text=${encodeURIComponent(
																		`Bonjour *${b.name}*, nous vous rappelons votre rendez-vous chez Dentora le *${b.preferred_date}*${b.preferred_time ? ` à *${b.preferred_time}*` : ""}. Pour toute question, appelez-nous. Merci 🦷`,
																	)}`}
																	target="_blank"
																	rel="noopener noreferrer"
																	title="Rappel WhatsApp"
																	className="size-8 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 flex items-center justify-center transition-colors"
																>
																	<RiWhatsappLine size={15} />
																</a>
																{b.status === "pending" && (
																	<button
																		type="button"
																		onClick={() =>
																			updateStatus(b.id, "confirmed")
																		}
																		title="Confirm"
																		className="size-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors"
																	>
																		<RiCheckLine size={15} />
																	</button>
																)}

																{b.status !== "cancelled" && (
																	<button
																		type="button"
																		onClick={() =>
																			updateStatus(b.id, "cancelled")
																		}
																		title="Cancel"
																		className="size-8 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 flex items-center justify-center transition-colors"
																	>
																		<RiCloseLine size={15} />
																	</button>
																)}

																{b.status === "cancelled" && (
																	<>
																		<button
																			type="button"
																			onClick={() =>
																				updateStatus(b.id, "confirmed")
																			}
																			className="px-3 h-8 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 text-xs font-medium transition-colors"
																		>
																			Reconfirm
																		</button>
																		<button
																			type="button"
																			onClick={() => {
																				setRescheduling(b);
																				setNewDate(b.preferred_date || "");
																			}}
																			className="px-3 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-medium transition-colors"
																		>
																			Reschedule
																		</button>
																	</>
																)}
																<button
																	type="button"
																	onClick={() => deleteBooking(b.id)}
																	title="Delete"
																	className="size-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors"
																>
																	<RiDeleteBinLine size={15} />
																</button>
															</div>
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>

									<div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 text-xs text-gray-400">
										<span>
											Showing {(safePage - 1) * PAGE_SIZE + 1} to{" "}
											{Math.min(safePage * PAGE_SIZE, filtered.length)} of{" "}
											{filtered.length} bookings
										</span>
										<div className="flex items-center gap-1">
											<button
												type="button"
												disabled={safePage === 1}
												onClick={() => setCurrentPage(safePage - 1)}
												className="size-8 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
											>
												‹
											</button>
											{Array.from({ length: totalPages }, (_, i) => i + 1).map(
												(n) => (
													<button
														key={n}
														type="button"
														onClick={() => setCurrentPage(n)}
														className={`size-8 rounded-lg font-medium ${n === safePage ? "bg-primary-500 text-white" : "border border-gray-200 text-gray-500 hover:bg-gray-50"}`}
													>
														{n}
													</button>
												),
											)}
											<button
												type="button"
												disabled={safePage === totalPages}
												onClick={() => setCurrentPage(safePage + 1)}
												className="size-8 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
											>
												›
											</button>
										</div>
									</div>
								</>
							)}
						</div>
					</>
				)}
			</main>
			{showModal && (
				<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
					<div className="bg-white rounded-2xl p-8 w-full max-w-md space-y-4 shadow-xl">
						<div className="flex items-center justify-between">
							<h2 className="text-lg font-bold">New Booking</h2>
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="text-gray-400 hover:text-gray-600"
							>
								<RiCloseLine size={22} />
							</button>
						</div>
						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<label className="text-sm font-medium">Full Name *</label>
								<input
									type="text"
									placeholder="John Doe"
									value={newBooking.name}
									onChange={(e) =>
										setNewBooking({ ...newBooking, name: e.target.value })
									}
									className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
								/>
							</div>
							<div className="space-y-1">
								<label className="text-sm font-medium">Phone *</label>
								<input
									type="tel"
									placeholder="+212 6XX XXX XXX"
									value={newBooking.phone}
									onChange={(e) =>
										setNewBooking({ ...newBooking, phone: e.target.value })
									}
									className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
								/>
							</div>
						</div>
						<div className="space-y-1">
							<label className="text-sm font-medium">Service</label>
							<select
								value={newBooking.service}
								onChange={(e) =>
									setNewBooking({ ...newBooking, service: e.target.value })
								}
								className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
							>
								<option value="">Select a service</option>
								{formDromdownItems.map((s) => (
									<option key={s} value={s}>
										{s}
									</option>
								))}
							</select>
						</div>
						<div className="space-y-1">
							<label className="text-sm font-medium">Date *</label>
							<input
								type="date"
								value={newBooking.preferred_date}
								min={new Date().toLocaleDateString("en-CA")}
								onChange={(e) =>
									setNewBooking({
										...newBooking,
										preferred_date: e.target.value,
									})
								}
								className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
							/>
						</div>
						{newBooking.preferred_date && (
							<div className="space-y-1">
								<label className="text-sm font-medium">Time *</label>
								{modalSlots.length === 0 ? (
									<p className="text-sm text-gray-500">
										No free slot on this day.
									</p>
								) : (
									<div className="grid grid-cols-5 gap-2">
										{modalSlots.map((s) => (
											<button
												key={s}
												type="button"
												onClick={() => setNewTime(s)}
												className={`py-1.5 rounded-lg text-sm font-medium border transition-colors ${
													newTime === s
														? "bg-primary-500 text-white border-primary-500"
														: "border-gray-200 text-gray-700 hover:border-primary-400"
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
							<label className="text-sm font-medium">Notes</label>
							<textarea
								placeholder="Additional notes..."
								value={newBooking.message}
								onChange={(e) =>
									setNewBooking({ ...newBooking, message: e.target.value })
								}
								rows={3}
								className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400 resize-none"
							/>
						</div>
						{modalError && <p className="text-red-500 text-sm">{modalError}</p>}
						<button
							type="button"
							onClick={addBooking}
							disabled={adding}
							className="w-full bg-primary-500 hover:bg-primary-600 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60"
						>
							{adding ? "Adding..." : "Add Booking"}
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
