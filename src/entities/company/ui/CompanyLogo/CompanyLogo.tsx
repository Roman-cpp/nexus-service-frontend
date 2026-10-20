import { useState } from "react";
import { companyLogoUrl } from "../../lib/display";
import s from "./CompanyLogo.module.css";

interface Props {
	company: { id: string; name: string; logoVersion: number };
	size?: number;
	className?: string;
}

function initials(name: string): string {
	// «ООО Ромашка» → «Р»: форма собственности — не имя компании
	const words = name
		.replace(/^(ООО|ОАО|ЗАО|ПАО|АО|ИП|НКО)\s+/i, "")
		.replace(/[«»"']/g, "")
		.split(/\s+/);
	return words
		.slice(0, 2)
		.map((w) => w[0] ?? "")
		.join("")
		.toUpperCase();
}

function color(seed: string): string {
	let hash = 0;
	for (let i = 0; i < seed.length; i++)
		hash = seed.charCodeAt(i) + ((hash << 5) - hash);
	return `hsl(${Math.abs(hash) % 360} 35% 42%)`;
}

/**
 * Логотип компании, без него — буквы названия. Квадрат со скруглением, а не
 * круг: так компанию в списках не спутать с человеком.
 */
export function CompanyLogo({ company, size = 36, className }: Props) {
	const url = companyLogoUrl(company.id, company.logoVersion);
	const [failedUrl, setFailedUrl] = useState<string | null>(null);

	return (
		<span
			className={`${s.logo} ${className ?? ""}`}
			style={{
				width: size,
				height: size,
				fontSize: Math.round(size * 0.36),
				borderRadius: Math.round(size * 0.24),
				background: url && failedUrl !== url ? "#fff" : color(company.name),
			}}
			aria-hidden="true"
		>
			{url && failedUrl !== url ? (
				<img
					src={url}
					alt=""
					className={s.img}
					loading="lazy"
					onError={() => setFailedUrl(url)}
				/>
			) : (
				initials(company.name)
			)}
		</span>
	);
}
