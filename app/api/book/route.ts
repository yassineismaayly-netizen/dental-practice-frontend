import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const str = (v: unknown, max: number) =>
	String(v ?? "")
		.trim()
		.slice(0, max);

export async function POST(req: Request) {
	let body: Record<string, unknown>;
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
	}

	const token = str(body.token, 4096);
	if (!token)
		return NextResponse.json({ ok: false, error: "captcha" }, { status: 400 });

	const form = new URLSearchParams();
	form.append("secret", process.env.TURNSTILE_SECRET_KEY!);
	form.append("response", token);
	const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
	if (ip) form.append("remoteip", ip);

	const verify = await fetch(
		"https://challenges.cloudflare.com/turnstile/v0/siteverify",
		{
			method: "POST",
			body: form,
		},
	);
	const result = await verify.json();
	if (!result.success) {
		return NextResponse.json({ ok: false, error: "captcha" }, { status: 400 });
	}

	const supabase = createClient(
		process.env.NEXT_PUBLIC_SUPABASE_URL!,
		process.env.SUPABASE_SECRET_KEY!,
	);
	const { data, error } = await supabase.rpc("book_slot", {
		p_name: str(body.name, 100),
		p_phone: str(body.phone, 30),
		p_service: str(body.service, 100),
		p_date: str(body.date, 10),
		p_time: str(body.time, 5),
		p_message: str(body.message, 1000),
	});

	if (error || !data)
		return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
	return NextResponse.json(data);
}
