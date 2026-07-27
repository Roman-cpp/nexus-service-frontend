import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

type Highlighter = Awaited<ReturnType<typeof createHighlighterCore>>;

/**
 * Fine-grained сборка Shiki: только несколько грамматик и две темы
 * вместо полного бандла. JS-движок вместо Oniguruma избавляет от WASM-блоба,
 * `forgiving` гасит неподдерживаемые в нём паттерны вместо исключения.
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
