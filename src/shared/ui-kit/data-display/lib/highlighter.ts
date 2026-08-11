import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import type { Grammar } from "./grammars";

type Highlighter = Awaited<ReturnType<typeof createHighlighterCore>>;

/**
 * Fine-grained сборка Shiki: только несколько грамматик и две темы
 * вместо полного бандла. JS-движок вместо Oniguruma избавляет от WASM-блоба,
 * `forgiving` гасит неподдерживаемые в нём паттерны вместо исключения.
 *
 * В базовой сборке — грамматики для markdown-блоков кода. Всё остальное
 * догружается по требованию: см. getHighlighterFor.
 */
let highlighterPromise: Promise<Highlighter> | null = null;

export function getHighlighter(): Promise<Highlighter> {
	highlighterPromise ??= createHighlighterCore({
		themes: [
			import("@shikijs/themes/github-light"),
			import("@shikijs/themes/github-dark"),
		],
		langs: [
			import("@shikijs/langs/typescript"),
			import("@shikijs/langs/tsx"),
			import("@shikijs/langs/css"),
		],
		engine: createJavaScriptRegexEngine({ forgiving: true }),
	});

	return highlighterPromise;
}

/**
 * Промисы кешируются по грамматике, и это не оптимизация, а условие работы:
 * их читает `use()`, которому нужен один и тот же объект между рендерами —
 * иначе компонент подвисал бы в Suspense вечно, каждый раз начиная заново.
 */
const languagePromises = new Map<string, Promise<Highlighter>>();

/** Highlighter с догруженной грамматикой — по одной на язык, по требованию. */
export function getHighlighterFor(grammar: Grammar): Promise<Highlighter> {
	const cached = languagePromises.get(grammar.id);
	if (cached) return cached;

	const promise = getHighlighter().then(async (highlighter) => {
		if (!highlighter.getLoadedLanguages().includes(grammar.id)) {
			await highlighter.loadLanguage(grammar.load());
		}
		return highlighter;
	});

	languagePromises.set(grammar.id, promise);
	return promise;
}
