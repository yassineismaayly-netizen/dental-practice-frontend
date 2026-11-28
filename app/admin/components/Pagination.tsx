"use client";

export default function Pagination({
	total,
	pageSize,
	current,
	onChange,
}: {
	total: number;
	pageSize: number;
	current: number;
	onChange: (p: number) => void;
}) {
	if (total === 0) return null;
	const totalPages = Math.max(1, Math.ceil(total / pageSize));
	const safe = Math.min(current, totalPages);
	return (
		<div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 text-xs text-gray-400">
			<span>
				Showing {(safe - 1) * pageSize + 1} to{" "}
				{Math.min(safe * pageSize, total)} of {total}
			</span>
			<div className="flex items-center gap-1">
				<button
					type="button"
					disabled={safe === 1}
					onClick={() => onChange(safe - 1)}
					className="size-8 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
				>
					‹
				</button>
				{Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
					<button
						key={n}
						type="button"
						onClick={() => onChange(n)}
						className={`size-8 rounded-lg font-medium ${n === safe ? "bg-primary-500 text-white" : "border border-gray-200 text-gray-500 hover:bg-gray-50"}`}
					>
						{n}
					</button>
				))}
				<button
					type="button"
					disabled={safe === totalPages}
					onClick={() => onChange(safe + 1)}
					className="size-8 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
				>
					›
				</button>
			</div>
		</div>
	);
}
