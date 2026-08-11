import type { SelectHTMLAttributes } from "react";
import s from "./SelectField.module.css";

export interface SelectOption<V extends string> {
	value: V;
	label: string;
}

interface Props<V extends string>
	extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
	/** Подпись над полем */
	label: string;
	options: SelectOption<V>[];
}

/**
 * Выпадающий список с подписью. Варианты приходят массивом, а не детьми:
 * `option` — единственное, что сюда можно положить, и разметка ничего не даёт.
 */
export function SelectField<V extends string>({
	label,
	options,
	className,
	...rest
}: Props<V>) {
	return (
		<label className={s.field}>
			<span className={s.label}>{label}</span>
			<select
				className={[s.control, className].filter(Boolean).join(" ")}
				{...rest}
			>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</label>
	);
}
