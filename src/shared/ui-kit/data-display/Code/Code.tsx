import { use, useMemo } from "react";
import type { Grammar } from "../lib/grammars";
import { resolveGrammar } from "../lib/grammars";
import { getHighlighterFor } from "../lib/highlighter";
import s from "./Code.module.css";

/**
 * Выше этого объёма подсветка не окупается: Shiki разбирает текст синхронно,
 * и на сотнях килобайт логов интерфейс встаёт колом на секунды. Такой файл
 * показывается как есть — читать его это не мешает.
 */
const HIGHLIGHT_LIMIT = 100 * 1024;

/**
 * `defaultColor: false` заставляет Shiki писать `--shiki-light` / `--shiki-dark`
 * в inline-стили, а выбор темы остаётся за CSS — так подсветка следует за
 * `prefers-color-scheme`, как и остальной интерфейс.
 */
const THEMES = {
	themes: { light: "github-light", dark: "github-dark" },
	defaultColor: false,
} as const;

interface Props {
	content: string;
	/** Язык выбирается по имени файла: расширение — единственная подсказка. */
	fileName: string;
}

export function Code({ content, fileName }: Props) {
	const grammar = resolveGrammar(fileName);

	if (!grammar || content.length > HIGHLIGHT_LIMIT) {
		return <pre className={s.plain}>{content}</pre>;
	}

	return <Highlighted content={content} grammar={grammar} />;
}

function Highlighted({
	content,
	grammar,
}: {
	content: string;
	grammar: Grammar;
}) {
	const highlighter = use(getHighlighterFor(grammar));

	const html = useMemo(
		() => highlighter.codeToHtml(content, { lang: grammar.id, ...THEMES }),
		[highlighter, content, grammar.id],
	);

	// Разметку целиком собирает Shiki, а он экранирует исходный текст —
	// содержимое файла попадает в вывод как текст, а не как теги. Тем же
	// путём уже идут блоки кода в markdown-предпросмотре.
	return (
		// biome-ignore lint/security/noDangerouslySetInnerHtml: вывод Shiki, текст экранирован
		<div className={s.code} dangerouslySetInnerHTML={{ __html: html }} />
	);
}
