import {
	MarkdownEditor,
	type MarkdownEditorHandle,
	type MarkdownOptions,
	type SuggestionResult,
} from "@roman-cpp/nexus-ui-kit/markdown";
import { type Ref, useMemo } from "react";

interface Props {
	value: string;
	onChange: (next: string) => void;
	height?: number | "auto" | "fill";
	className?: string;
	/**
	 * Загрузить картинку и вернуть текст, который встанет на её место, —
	 * `![[имя]]`. Без него вставка из буфера и перетаскивание отданы браузеру,
	 * а кнопки «Вложение» нет.
	 */
	onUploadFile?: (file: File) => Promise<string>;
	onUploadError?: (file: File, error: unknown) => void;
	/** Что принимать при вставке и перетаскивании. */
	acceptFiles?: string;
	maxFileSize?: number;
	/** Подсказки после `![[` — картинки вики. */
	embedSuggestions?: (query: string) => SuggestionResult;
	/** Адрес картинки для вкладки «Просмотр»; null — такой нет. */
	resolveImage?: (target: string) => string | null;
	ref?: Ref<MarkdownEditorHandle>;
}

/**
 * Редактор страницы вики — MarkdownEditor из ui-kit. Остальная вики знает
 * только этот компонент: что редактору нужно от вики (картинки, подсказки),
 * приходит пропами, а сам он про API вики не знает.
 */
export function WikiEditor({
	value,
	onChange,
	height,
	className,
	resolveImage,
	ref,
	...callbacks
}: Props) {
	// Вкладка «Просмотр» показывает синтаксис Obsidian и картинки вики так
	// же, как статья. Объект стабилен: новый на каждую отрисовку заново
	// собирал бы просмотр.
	const markdownOptions = useMemo<MarkdownOptions>(
		() => ({
			obsidian: true,
			headingIds: true,
			resolveEmbed: (target) => {
				const src = resolveImage?.(target);
				return src ? { kind: "image", src, alt: target } : null;
			},
		}),
		[resolveImage],
	);

	return (
		<MarkdownEditor
			ref={ref}
			value={value}
			onChange={onChange}
			height={height}
			className={className}
			placeholder="Текст страницы в Markdown"
			markdownOptions={markdownOptions}
			{...callbacks}
		/>
	);
}
