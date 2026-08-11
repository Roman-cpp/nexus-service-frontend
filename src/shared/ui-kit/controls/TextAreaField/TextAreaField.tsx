import type { TextareaHTMLAttributes } from "react";
import s from "./TextAreaField.module.css";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
	/** Подпись над полем */
	label: string;
	/** Пояснение под полем */
	hint?: string;
}

/**
 * Многострочное поле с подписью. Тянется только по вертикали: горизонтальный
 * ресайз растащил бы раскладку модального окна.
 */
export function TextAreaField({ label, hint, className, ...rest }: Props) {
	return (
		<label className={s.field}>
			<span className={s.label}>{label}</span>
			<textarea
				className={[s.control, className].filter(Boolean).join(" ")}
				{...rest}
			/>
			{hint && <span className={s.hint}>{hint}</span>}
		</label>
	);
}
