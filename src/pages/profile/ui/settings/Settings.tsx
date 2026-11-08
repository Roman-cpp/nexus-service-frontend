import type { ReactNode } from "react";
import s from "./Settings.module.css";

export { s as settingsStyles };

/** Группа настроек: подпись над карточкой и строки внутри. */
export function SettingsCard({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<>
			<div className={s.sectionLabel}>{label}</div>
			<div className={s.card}>{children}</div>
		</>
	);
}

/** Строка настройки: название и пояснение слева, действие справа. */
export function SettingRow({
	title,
	sub,
	extra,
	children,
}: {
	title: string;
	sub?: ReactNode;
	/** Под пояснением — например, подсказка о выключенных уведомлениях. */
	extra?: ReactNode;
	/** Кнопка или переключатель. */
	children?: ReactNode;
}) {
	return (
		<div className={s.row}>
			<div className={s.rowText}>
				<div className={s.rowTitle}>{title}</div>
				{sub && <div className={s.rowSub}>{sub}</div>}
				{extra && <div className={s.rowExtra}>{extra}</div>}
			</div>
			{children}
		</div>
	);
}

/** «12 МБ из 1 ГБ» с полоской; красная, когда место кончилось. */
export function UsageMeter({
	used,
	limit,
	format,
}: {
	used: number;
	limit: number;
	format: (bytes: number) => string;
}) {
	const share = limit > 0 ? Math.min(1, used / limit) : 0;
	return (
		<span className={s.usage}>
			<span className={s.bar} aria-hidden="true">
				<span
					className={`${s.barFill} ${share >= 1 ? s.barFull : ""}`}
					style={{ width: `${share * 100}%` }}
				/>
			</span>
			{format(used)} из {format(limit)}
		</span>
	);
}
