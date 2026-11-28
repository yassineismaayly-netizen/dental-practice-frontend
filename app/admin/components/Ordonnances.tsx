"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
	RiAddLine,
	RiPrinterLine,
	RiDeleteBinLine,
	RiEditLine,
	RiMedicineBottleLine,
	RiCalendarCheckLine,
	RiUserLine,
} from "@remixicon/react";
import StatsCard from "./StatsCard";
import Pagination from "./Pagination";

type Medication = {
	name: string;
	dosage: string;
	frequency: string;
	duration: string;
};

const emptyMed: Medication = {
	name: "",
	dosage: "",
	frequency: "",
	duration: "",
};

const DOSAGES = [
	"1/2 comprimé",
	"1 comprimé",
	"2 comprimés",
	"1 gélule",
	"2 gélules",
	"1 sachet",
	"1 cuillère à café",
	"1 cuillère à soupe",
	"15 ml (bain de bouche)",
	"1 application",
];

const FREQUENCIES = [
	"1 fois par jour",
	"2 fois par jour (matin et soir)",
	"3 fois par jour",
	"Toutes les 6 heures",
	"Toutes les 8 heures",
	"Après chaque repas",
	"Avant le coucher",
	"En cas de douleur (max 3 par jour)",
];

const DURATIONS = [
	"1 jour",
	"3 jours",
	"5 jours",
	"7 jours",
	"10 jours",
	"14 jours",
	"1 mois",
	"Jusqu'à guérison",
];

// Common medicines: picking one auto-fills dosage, frequency and duration
const COMMON_MEDS: Record<string, Omit<Medication, "name">> = {
	"Amoxicilline 1 g": {
		dosage: "1 comprimé",
		frequency: "2 fois par jour (matin et soir)",
		duration: "7 jours",
	},
	"Amoxicilline + Acide clavulanique 1 g": {
		dosage: "1 comprimé",
		frequency: "2 fois par jour (matin et soir)",
		duration: "7 jours",
	},
	"Paracétamol 1 g": {
		dosage: "1 comprimé",
		frequency: "3 fois par jour",
		duration: "3 jours",
	},
	"Ibuprofène 400 mg": {
		dosage: "1 comprimé",
		frequency: "3 fois par jour",
		duration: "3 jours",
	},
	"Métronidazole 500 mg": {
		dosage: "1 comprimé",
		frequency: "3 fois par jour",
		duration: "7 jours",
	},
	"Spiramycine + Métronidazole (Rodogyl)": {
		dosage: "2 comprimés",
		frequency: "2 fois par jour (matin et soir)",
		duration: "7 jours",
	},
	"Chlorhexidine 0,12 % (bain de bouche)": {
		dosage: "15 ml (bain de bouche)",
		frequency: "2 fois par jour (matin et soir)",
		duration: "7 jours",
	},
};

type Ordonnance = {
	id: string;
	patient_name: string;
	phone: string;
	doctor: string;
	medications: Medication[];
	notes: string;
	created_at: string;
};

const esc = (s: string) =>
	(s || "").replace(
		/[&<>"']/g,
		(c) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
				c
			] as string,
	);

export default function Ordonnances() {
	const [list, setList] = useState<Ordonnance[]>([]);
	const [loading, setLoading] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [adding, setAdding] = useState(false);
	const [search, setSearch] = useState("");
	const [form, setForm] = useState({
		patient_name: "",
		phone: "",
		doctor: "",
		notes: "",
	});
	const [meds, setMeds] = useState<Medication[]>([{ ...emptyMed }]);
	const [editingId, setEditingId] = useState<string | null>(null);

	const [currentPage, setCurrentPage] = useState(1);

	useEffect(() => {
		setCurrentPage(1);
	}, [search]);

	const fetchList = async () => {
		setLoading(true);
		const { data } = await supabase
			.from("ordonnances")
			.select("*")
			.order("created_at", { ascending: false });
		setList(data || []);
		setLoading(false);
	};

	const updateMed = (i: number, field: keyof Medication, value: string) => {
		setMeds(
			meds.map((m, idx) => {
				if (idx !== i) return m;
				if (field === "name" && COMMON_MEDS[value])
					return { ...m, name: value, ...COMMON_MEDS[value] };
				return { ...m, [field]: value };
			}),
		);
	};

	const openNew = () => {
		setEditingId(null);
		setForm({ patient_name: "", phone: "", doctor: "", notes: "" });
		setMeds([{ ...emptyMed }]);
		setShowModal(true);
	};

	const openEdit = (o: Ordonnance) => {
		setEditingId(o.id);
		setForm({
			patient_name: o.patient_name,
			phone: o.phone || "",
			doctor: o.doctor || "",
			notes: o.notes || "",
		});
		setMeds((o.medications || []).map((m) => ({ ...emptyMed, ...m })));
		setShowModal(true);
	};

	const saveOrdonnance = async () => {
		const validMeds = meds.filter((m) => m.name.trim());
		if (!form.patient_name || validMeds.length === 0) return;
		setAdding(true);
		if (editingId) {
			await supabase
				.from("ordonnances")
				.update({ ...form, medications: validMeds })
				.eq("id", editingId);
		} else {
			await supabase
				.from("ordonnances")
				.insert([{ ...form, medications: validMeds }]);
		}
		setAdding(false);
		setShowModal(false);
		setEditingId(null);
		fetchList();
	};

	const deleteOrdonnance = async (id: string) => {
		await supabase.from("ordonnances").delete().eq("id", id);
		setList((prev) => prev.filter((o) => o.id !== id));
	};

	const printOrdonnance = (o: Ordonnance) => {
		const win = window.open("", "_blank");
		if (!win) return;
		win.document.write(`
      <html>
        <head>
          <title>Ordonnance - ${esc(o.patient_name)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #5d4fff; padding-bottom: 16px; margin-bottom: 30px; }
            .logo { font-size: 24px; font-weight: bold; color: #5d4fff; }
            .title { font-size: 26px; font-weight: bold; text-align: center; margin: 20px 0 30px; letter-spacing: 2px; }
            .label { color: #999; font-size: 12px; }
            .value { font-weight: 600; margin-bottom: 10px; }
            .med { padding: 12px 0; border-bottom: 1px dashed #ddd; }
            .med-name { font-weight: bold; font-size: 16px; }
            .med-detail { color: #555; font-size: 14px; margin-top: 4px; }
            .signature { margin-top: 80px; text-align: right; }
            .footer { margin-top: 40px; text-align: center; color: #999; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo">🦷 Dentora</div>
            <div style="text-align:right">
              <div class="label">Date</div>
              <div class="value">${new Date(o.created_at).toLocaleDateString("fr-MA")}</div>
            </div>
          </div>
          <div class="title">ORDONNANCE</div>
          <div class="label">Patient</div>
          <div class="value">${esc(o.patient_name)}</div>
          ${o.phone ? `<div class="label">Téléphone</div><div class="value">${esc(o.phone)}</div>` : ""}
          <div style="margin-top:24px">
            ${(o.medications || [])
							.map(
								(m, i) => `
              <div class="med">
                <div class="med-name">${i + 1}. ${esc(m.name)}</div>
                <div class="med-detail">${[m.dosage, m.frequency, m.duration && `Durée : ${m.duration}`].filter(Boolean).map(esc).join(" — ")}</div>
              </div>`,
							)
							.join("")}
          </div>
          ${o.notes ? `<p style="margin-top:24px"><strong>Recommandations :</strong> ${esc(o.notes)}</p>` : ""}
          <div class="signature">
            <div class="label">Signature & cachet</div>
            <div class="value">${esc(o.doctor)}</div>
          </div>
          <div class="footer">Dentora — Cabinet Dentaire</div>
          <script>window.print();</script>
        </body>
      </html>
    `);
		win.document.close();
	};

	const filtered = list.filter(
		(o) =>
			o.patient_name.toLowerCase().includes(search.toLowerCase()) ||
			(o.phone || "").includes(search),
	);
	const PAGE_SIZE = 8;
	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const safePage = Math.min(currentPage, totalPages);
	const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

	const monthStart = new Date();
	monthStart.setDate(1);
	monthStart.setHours(0, 0, 0, 0);
	const thisMonth = list.filter(
		(o) => new Date(o.created_at) >= monthStart,
	).length;
	const patients = new Set(list.map((o) => o.patient_name.trim().toLowerCase()))
		.size;

	return (
		<div>
			<div className="flex items-center justify-between mb-8">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">Ordonnances</h1>
					<p className="text-gray-500 text-sm mt-1">
						{list.length} ordonnances
					</p>
				</div>
				<button
					type="button"
					onClick={openNew}
					className="bg-primary-500 hover:bg-primary-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
				>
					<RiAddLine size={18} /> Nouvelle Ordonnance
				</button>
			</div>

			<StatsCard
				items={[
					{
						label: "Ordonnances",
						value: list.length,
						icon: RiMedicineBottleLine,
						color: "text-primary-600",
						bg: "bg-primary-100",
					},
					{
						label: "Ce mois-ci",
						value: thisMonth,
						icon: RiCalendarCheckLine,
						color: "text-emerald-600",
						bg: "bg-emerald-100",
					},
					{
						label: "Patients",
						value: patients,
						icon: RiUserLine,
						color: "text-amber-600",
						bg: "bg-amber-100",
					},
				]}
			/>

			<div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
				<div className="px-6 py-4 border-b border-gray-100">
					<input
						type="text"
						placeholder="Rechercher un patient..."
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						className="border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-primary-400 w-72"
					/>
				</div>

				{loading ? (
					<p className="text-center text-gray-400 py-20">Loading...</p>
				) : filtered.length === 0 ? (
					<p className="text-center text-gray-400 py-20">Aucune ordonnance.</p>
				) : (
					<>
						<div className="overflow-x-auto">
							<table className="w-full text-sm">
								<thead>
									<tr className="text-left text-xs text-gray-400 border-b border-gray-100">
										<th className="px-6 py-3 font-medium">Patient</th>
										<th className="px-3 py-3 font-medium">Médicaments</th>
										<th className="px-3 py-3 font-medium">Médecin</th>
										<th className="px-3 py-3 font-medium">Date</th>
										<th className="px-6 py-3 font-medium text-right">
											Actions
										</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-gray-50">
									{rows.map((o) => (
										<tr
											key={o.id}
											className="hover:bg-gray-50/60 transition-colors"
										>
											<td className="px-6 py-3">
												<p className="font-semibold text-gray-900">
													{o.patient_name}
												</p>
												<p className="text-xs text-gray-400">{o.phone}</p>
											</td>
											<td className="px-3 py-3 text-gray-600">
												<div className="max-w-[300px] truncate">
													{(o.medications || []).map((m) => m.name).join(", ")}
												</div>
											</td>
											<td className="px-3 py-3 text-gray-600">
												{o.doctor || "—"}
											</td>
											<td className="px-3 py-3 text-gray-600 whitespace-nowrap">
												{new Date(o.created_at).toLocaleDateString("fr-MA")}
											</td>
											<td className="px-6 py-3">
												<div className="flex items-center justify-end gap-1">
													<div className="flex items-center gap-1 shrink-0">
														<button
															type="button"
															onClick={() => openEdit(o)}
															title="Modifier"
															className="size-8 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 flex items-center justify-center transition-colors"
														>
															<RiEditLine size={15} />
														</button>
														<button
															type="button"
															onClick={() => printOrdonnance(o)}
															title="Imprimer"
															className="size-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition-colors"
														>
															<RiPrinterLine size={15} />
														</button>
														<button
															type="button"
															onClick={() => deleteOrdonnance(o.id)}
															title="Supprimer"
															className="size-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center transition-colors"
														>
															<RiDeleteBinLine size={15} />
														</button>
													</div>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<Pagination
							total={filtered.length}
							pageSize={PAGE_SIZE}
							current={safePage}
							onChange={setCurrentPage}
						/>
					</>
				)}
			</div>

			{showModal && (
				<div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center px-4">
					<div className="bg-white rounded-2xl p-8 w-full max-w-lg space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
						<div className="flex items-center justify-between">
							<h2 className="text-lg font-bold">Nouvelle Ordonnance</h2>
							<button
								type="button"
								onClick={() => setShowModal(false)}
								className="text-gray-400 hover:text-gray-600 text-xl"
							>
								✕
							</button>
						</div>

						<div className="grid grid-cols-2 gap-3">
							<div className="space-y-1">
								<label className="text-sm font-medium">Nom Patient *</label>
								<input
									type="text"
									value={form.patient_name}
									onChange={(e) =>
										setForm({ ...form, patient_name: e.target.value })
									}
									className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
								/>
							</div>
							<div className="space-y-1">
								<label className="text-sm font-medium">Téléphone</label>
								<input
									type="tel"
									value={form.phone}
									onChange={(e) => setForm({ ...form, phone: e.target.value })}
									className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
								/>
							</div>
						</div>

						<div className="space-y-1">
							<label className="text-sm font-medium">Médecin</label>
							<input
								type="text"
								placeholder="Dr. ..."
								value={form.doctor}
								onChange={(e) => setForm({ ...form, doctor: e.target.value })}
								className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400"
							/>
						</div>

						<div className="space-y-2">
							<label className="text-sm font-medium">Médicaments *</label>
							<datalist id="meds-list">
								{Object.keys(COMMON_MEDS).map((n) => (
									<option key={n} value={n} />
								))}
							</datalist>
							{meds.map((m, i) => (
								<div
									key={i}
									className="border border-gray-100 rounded-xl p-3 space-y-2"
								>
									<div className="flex gap-2 items-center">
										<input
											type="text"
											list="meds-list"
											placeholder="Médicament (choisir ou taper)"
											value={m.name}
											onChange={(e) => updateMed(i, "name", e.target.value)}
											className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary-400"
										/>
										{meds.length > 1 && (
											<button
												type="button"
												onClick={() =>
													setMeds(meds.filter((_, idx) => idx !== i))
												}
												className="text-red-400 hover:text-red-600"
											>
												✕
											</button>
										)}
									</div>
									<div className="grid grid-cols-3 gap-2">
										<select
											value={m.dosage}
											onChange={(e) => updateMed(i, "dosage", e.target.value)}
											className="border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:border-primary-400"
										>
											<option value="">Posologie</option>
											{DOSAGES.map((d) => (
												<option key={d} value={d}>
													{d}
												</option>
											))}
										</select>
										<select
											value={m.frequency}
											onChange={(e) =>
												updateMed(i, "frequency", e.target.value)
											}
											className="border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:border-primary-400"
										>
											<option value="">Fréquence</option>
											{FREQUENCIES.map((f) => (
												<option key={f} value={f}>
													{f}
												</option>
											))}
										</select>
										<select
											value={m.duration}
											onChange={(e) => updateMed(i, "duration", e.target.value)}
											className="border border-gray-200 rounded-xl px-2 py-2 text-sm focus:outline-none focus:border-primary-400"
										>
											<option value="">Durée</option>
											{DURATIONS.map((d) => (
												<option key={d} value={d}>
													{d}
												</option>
											))}
										</select>
									</div>
								</div>
							))}
							<button
								type="button"
								onClick={() => setMeds([...meds, { ...emptyMed }])}
								className="text-sm text-primary-500 hover:text-primary-700 font-medium"
							>
								+ Ajouter un médicament
							</button>
						</div>

						<div className="space-y-1">
							<label className="text-sm font-medium">Recommandations</label>
							<textarea
								rows={2}
								value={form.notes}
								onChange={(e) => setForm({ ...form, notes: e.target.value })}
								className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-400 resize-none"
							/>
						</div>

						<button
							type="button"
							onClick={saveOrdonnance}
							disabled={adding}
							className="w-full bg-primary-500 hover:bg-primary-600 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-60"
						>
							{adding ? "Création..." : "Créer l'Ordonnance"}
						</button>
					</div>
				</div>
			)}
		</div>
	);
}
