import { type CSSProperties, lazy, Suspense, useRef, useState } from "react";
import s from "./MarkdownEditor.module.css";

/**
 * Просмотр тянет за собой react-markdown и Shiki, поэтому грузится отдельным
 * чанком — только когда пользователь переключился на вкладку «Просмотр».
 */
const Markdown = lazy(() =>
	import("../../data-display/Markdown").then((module) => ({
		default: module.Markdown,
	})),
);

type Mode = "edit" | "preview";

interface Props {
	value: string;
	onChange: (next: string) => void;
	placeholder?: string;
	/** Высота области ввода в px, по умолчанию 300 */
	height?: number;
	className?: string;
}

function countWords(text: string): number {
	const trimmed = text.trim();
	return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Редактор Markdown: панель форматирования, поле ввода и вкладка просмотра.
 * Про источник строки ничего не знает — только `value`/`onChange`.
 */
export function MarkdownEditor({
	value,
	onChange,
	placeholder,
	height,
	className,
}: Props) {
	const [mode, setMode] = useState<Mode>("edit");
	const inputRef = useRef<HTMLTextAreaElement>(null);

	const style = height
		? ({ "--md-editor-height": `${height}px` } as CSSProperties)
		: undefined;

	/** Оборачивает выделение парными маркерами (`**`, `*`, `` ` ``). */
	const wrapSelection = (marker: string, fallback: string) => {
		const el = inputRef.current;
		if (!el) return;

		const { selectionStart, selectionEnd, value: text } = el;
		const selected = text.slice(selectionStart, selectionEnd) || fallback;

		onChange(
			text.slice(0, selectionStart) +
				marker +
				selected +
				marker +
				text.slice(selectionEnd),
		);

		// каретка ставится после перерисовки: до неё в поле ещё старый текст
		requestAnimationFrame(() => {
			el.focus();
			el.setSelectionRange(
				selectionStart + marker.length,
				selectionStart + marker.length + selected.length,
			);
		});
	};

	/** Дописывает маркер в начало строки — для заголовков, списков и цитат. */
	const prefixLine = (prefix: string) => {
		const el = inputRef.current;
		if (!el) return;

		const { selectionStart, value: text } = el;
		const lineStart = text.lastIndexOf("\n", selectionStart - 1) + 1;

		onChange(text.slice(0, lineStart) + prefix + text.slice(lineStart));

		requestAnimationFrame(() => {
			el.focus();
			const caret = selectionStart + prefix.length;
			el.setSelectionRange(caret, caret);
		});
	};

	const insertLink = () => {
		const el = inputRef.current;
		if (!el) return;

		const { selectionStart, selectionEnd, value: text } = el;
		const selected = text.slice(selectionStart, selectionEnd) || "ссылка";

		onChange(
			text.slice(0, selectionStart) +
				`[${selected}](https://)` +
				text.slice(selectionEnd),
		);

		// выделяем сам адрес: заголовок ссылки пользователь уже написал
		requestAnimationFrame(() => {
			el.focus();
			const urlStart = selectionStart + selected.length + 3;
			el.setSelectionRange(urlStart, urlStart + 8);
		});
	};

	return (
		<div className={[s.editor, className].filter(Boolean).join(" ")}>
			<div className={s.toolbar}>
				{mode === "edit" && (
					<>
						<button
							type="button"
							className={s.toolBtn}
							onClick={() => prefixLine("## ")}
							title="Заголовок"
						>
							H2
						</button>
						<button
							type="button"
							className={`${s.toolBtn} ${s.toolBtnBold}`}
							onClick={() => wrapSelection("**", "жирный")}
							title="Жирный"
						>
							B
						</button>
						<button
							type="button"
							className={`${s.toolBtn} ${s.toolBtnItalic}`}
							onClick={() => wrapSelection("*", "курсив")}
							title="Курсив"
						>
							I
						</button>
						<button
							type="button"
							className={`${s.toolBtn} ${s.toolBtnMono}`}
							onClick={() => wrapSelection("`", "код")}
							title="Код"
						>
							{"</>"}
						</button>
						<button
							type="button"
							className={s.toolBtn}
							onClick={() => prefixLine("- ")}
							title="Список"
						>
							• Список
						</button>
						<button
							type="button"
							className={s.toolBtn}
							onClick={() => prefixLine("> ")}
							title="Цитата"
						>
							&gt; Цитата
						</button>
						<button
							type="button"
							className={s.toolBtn}
							onClick={insertLink}
							title="Ссылка"
						>
							Ссылка
						</button>
					</>
				)}

				<div className={s.modeSwitch}>
					<button
						type="button"
						className={`${s.modeBtn} ${mode === "edit" ? s.modeBtnActive : ""}`}
						onClick={() => setMode("edit")}
					>
						Редактор
					</button>
					<button
						type="button"
						className={`${s.modeBtn} ${mode === "preview" ? s.modeBtnActive : ""}`}
						onClick={() => setMode("preview")}
					>
						Просмотр
					</button>
				</div>
			</div>

			<div className={s.body} style={style}>
				{mode === "edit" ? (
					<textarea
						ref={inputRef}
						className={s.input}
						value={value}
						placeholder={placeholder}
						onChange={(e) => onChange(e.target.value)}
						spellCheck={false}
					/>
				) : value.trim() ? (
					<Suspense fallback={<div className={s.fallback}>Загрузка…</div>}>
						<div className={s.preview}>
							<Markdown content={value} />
						</div>
					</Suspense>
				) : (
					<div className={s.fallback}>Пока пусто</div>
				)}
			</div>

			<div className={s.footer}>
				<span>Markdown</span>
				<span className={s.dot}>·</span>
				<span>{countWords(value)} сл.</span>
				<span className={s.dot}>·</span>
				<span>{value.length} симв.</span>
			</div>
		</div>
	);
}
