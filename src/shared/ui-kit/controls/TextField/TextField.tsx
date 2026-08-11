import type { InputHTMLAttributes } from "react";
import s from "./TextField.module.css";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
	/** Подпись над полем */
	label: string;
	/** Пояснение под полем */
	hint?: string;
}

/**
 * Однострочное поле с подписью. Обёртка — `label`, поэтому клик по подписи
 * ставит фокус в поле без связывающего `id`.
 */
export function TextField({ label, hint, className, ...rest }: Props) {
	return (
		<label className={s.field}>
			<span className={s.label}>{label}</span>
			<input
				type="text"
				className={[s.control, className].filter(Boolean).join(" ")}
				{...rest}
			/>
			{hint && <span className={s.hint}>{hint}</span>}
		</label>
	);
}
