import { type ClipboardEvent, type KeyboardEvent, useId, useRef } from "react";
import s from "./CodeField.module.css";

interface Props {
	/** Введённые цифры. Короче length — значит, поле заполнено не до конца. */
	value: string;
	onChange: (value: string) => void;
	/** Вызывается один раз в момент, когда введена последняя цифра. */
	onComplete?: (value: string) => void;
	length?: number;
	label?: string;
	hint?: string;
	error?: string | null;
	disabled?: boolean;
	autoFocus?: boolean;
}

/**
 * Поле ввода одноразового кода: `length` отдельных ячеек, но одно значение
 * в состоянии. Держать по строке на ячейку не нужно — цифры всегда идут
 * подряд слева направо, и склейка/разрезание строки описывает это точнее,
 * чем массив независимых полей.
 */
export function CodeField({
	value,
	onChange,
	onComplete,
	length = 6,
	label,
	hint,
	error,
	disabled,
	autoFocus,
}: Props) {
	const inputs = useRef<(HTMLInputElement | null)[]>([]);
	const hintId = useId();

	const focusCell = (index: number) => {
		inputs.current[Math.min(Math.max(index, 0), length - 1)]?.focus();
	};

	const commit = (next: string) => {
		const trimmed = next.slice(0, length);
		onChange(trimmed);
		if (trimmed.length === length) {
			onComplete?.(trimmed);
		}
	};

	// Ввод в ячейку заменяет её цифру и всё, что правее: так вставка
	// нескольких цифр подряд (в том числе автозаполнением из СМС/письма)
	// раскладывается по ячейкам сама собой.
	const handleInput = (index: number, raw: string) => {
		const digits = raw.replace(/\D/g, "");

		if (!digits) {
			commit(value.slice(0, index));
			focusCell(index);
			return;
		}

		const next = value.slice(0, index) + digits;
		commit(next);
		focusCell(index + digits.length);
	};

	const handleKeyDown = (
		index: number,
		event: KeyboardEvent<HTMLInputElement>,
	) => {
		if (event.key === "Backspace") {
			event.preventDefault();
			// Пустая ячейка — стираем предыдущую: иначе Backspace в пустом
			// поле визуально ничего не делает.
			const target = value[index] ? index : index - 1;
			if (target < 0) return;
			commit(value.slice(0, target));
			focusCell(target);
			return;
		}

		if (event.key === "ArrowLeft") {
			event.preventDefault();
			focusCell(index - 1);
			return;
		}

		if (event.key === "ArrowRight") {
			event.preventDefault();
			focusCell(index + 1);
		}
	};

	const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
		event.preventDefault();
		const digits = event.clipboardData.getData("text").replace(/\D/g, "");
		if (!digits) return;

		commit(digits);
		focusCell(digits.length);
	};

	return (
		<div className={s.field}>
			{label && <span className={s.label}>{label}</span>}

			<div className={s.cells}>
				{Array.from({ length }, (_, index) => (
					<input
						// biome-ignore lint/suspicious/noArrayIndexKey: ячейки не переупорядочиваются и не удаляются — индекс стабилен
						key={index}
						ref={(el) => {
							inputs.current[index] = el;
						}}
						className={`${s.cell} ${error ? s.cellError : ""}`}
						// text, а не number: type=number показывает стрелки,
						// принимает "e"/"-" и ломает посимвольную замену.
						type="text"
						inputMode="numeric"
						// Подсказка браузеру подставить код из письма/СМС —
						// работает только на первой ячейке.
						autoComplete={index === 0 ? "one-time-code" : "off"}
						// maxLength=1 не мешает вставке: paste обрабатывается отдельно.
						maxLength={1}
						value={value[index] ?? ""}
						disabled={disabled}
						// biome-ignore lint/a11y/noAutofocus: ввод кода — единственное осмысленное действие на экране подтверждения
						autoFocus={autoFocus && index === 0}
						aria-label={`Цифра ${index + 1} из ${length}`}
						aria-invalid={Boolean(error)}
						aria-describedby={error || hint ? hintId : undefined}
						onChange={(event) => handleInput(index, event.target.value)}
						onKeyDown={(event) => handleKeyDown(index, event)}
						onPaste={handlePaste}
						onFocus={(event) => event.target.select()}
					/>
				))}
			</div>

			{(error || hint) && (
				<span id={hintId} className={error ? s.error : s.hint}>
					{error || hint}
				</span>
			)}
		</div>
	);
}
