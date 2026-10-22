import { MarkdownEditor } from "@roman-cpp/nexus-ui-kit/markdown";

interface Props {
	value: string;
	onChange: (next: string) => void;
	height?: number | "auto" | "fill";
	className?: string;
}

/**
 * Редактор страницы вики. Сейчас — MarkdownEditor из ui-kit как есть.
 * Остальная вики знает только этот компонент: когда в ui-kit появится
 * редактор под Obsidian (docs/tz-md-editor.md), поменяется он один, а
 * автодополнение [[ и вставка картинок придут сюда новыми пропами.
 *
 * Вкладка «Просмотр» внутри редактора рисует текст Markdown'ом из ui-kit,
 * а не статьёй вики: синтаксис Obsidian там пока виден как есть.
 */
export function WikiEditor({ value, onChange, height, className }: Props) {
	return (
		<MarkdownEditor
			value={value}
			onChange={onChange}
			height={height}
			className={className}
			placeholder="Текст страницы в Markdown"
		/>
	);
}
