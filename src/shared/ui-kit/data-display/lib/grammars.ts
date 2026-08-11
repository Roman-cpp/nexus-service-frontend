import type { LanguageInput } from "shiki/core";

export interface Grammar {
	/** Идентификатор грамматики внутри Shiki. */
	id: string;
	/** Грузится по требованию: каждая грамматика — отдельный чанк. */
	load: () => LanguageInput;
}

/*
 * Импорты статичны намеренно: собери путь шаблонной строкой — и сборщик
 * втянет в бандл все грамматики разом, а их несколько сотен.
 */
const JSON_LANG: Grammar = {
	id: "json",
	load: () => import("@shikijs/langs/json"),
};
const YAML: Grammar = { id: "yaml", load: () => import("@shikijs/langs/yaml") };
const TOML: Grammar = { id: "toml", load: () => import("@shikijs/langs/toml") };
const INI: Grammar = { id: "ini", load: () => import("@shikijs/langs/ini") };
const XML: Grammar = { id: "xml", load: () => import("@shikijs/langs/xml") };
const HTML: Grammar = { id: "html", load: () => import("@shikijs/langs/html") };
const CSS: Grammar = { id: "css", load: () => import("@shikijs/langs/css") };
const SCSS: Grammar = { id: "scss", load: () => import("@shikijs/langs/scss") };
const JS: Grammar = {
	id: "javascript",
	load: () => import("@shikijs/langs/javascript"),
};
const TS: Grammar = {
	id: "typescript",
	load: () => import("@shikijs/langs/typescript"),
};
const TSX: Grammar = { id: "tsx", load: () => import("@shikijs/langs/tsx") };
const GO: Grammar = { id: "go", load: () => import("@shikijs/langs/go") };
const RUST: Grammar = { id: "rust", load: () => import("@shikijs/langs/rust") };
const PYTHON: Grammar = {
	id: "python",
	load: () => import("@shikijs/langs/python"),
};
const RUBY: Grammar = { id: "ruby", load: () => import("@shikijs/langs/ruby") };
const PHP: Grammar = { id: "php", load: () => import("@shikijs/langs/php") };
const JAVA: Grammar = { id: "java", load: () => import("@shikijs/langs/java") };
const KOTLIN: Grammar = {
	id: "kotlin",
	load: () => import("@shikijs/langs/kotlin"),
};
const C: Grammar = { id: "c", load: () => import("@shikijs/langs/c") };
const CPP: Grammar = { id: "cpp", load: () => import("@shikijs/langs/cpp") };
const CSHARP: Grammar = {
	id: "csharp",
	load: () => import("@shikijs/langs/csharp"),
};
const SQL: Grammar = { id: "sql", load: () => import("@shikijs/langs/sql") };
const SHELL: Grammar = {
	id: "shellscript",
	load: () => import("@shikijs/langs/shellscript"),
};
const POWERSHELL: Grammar = {
	id: "powershell",
	load: () => import("@shikijs/langs/powershell"),
};
const DOCKER: Grammar = {
	id: "docker",
	load: () => import("@shikijs/langs/docker"),
};
const MAKEFILE: Grammar = {
	id: "makefile",
	load: () => import("@shikijs/langs/makefile"),
};
const HCL: Grammar = { id: "hcl", load: () => import("@shikijs/langs/hcl") };
const GRAPHQL: Grammar = {
	id: "graphql",
	load: () => import("@shikijs/langs/graphql"),
};
const DIFF: Grammar = { id: "diff", load: () => import("@shikijs/langs/diff") };
const LUA: Grammar = { id: "lua", load: () => import("@shikijs/langs/lua") };
const CSV: Grammar = { id: "csv", load: () => import("@shikijs/langs/csv") };
const DOTENV: Grammar = {
	id: "dotenv",
	load: () => import("@shikijs/langs/dotenv"),
};
const MARKDOWN: Grammar = {
	id: "markdown",
	load: () => import("@shikijs/langs/markdown"),
};

const BY_EXTENSION: Record<string, Grammar> = {
	json: JSON_LANG,
	jsonc: JSON_LANG,
	json5: JSON_LANG,
	yaml: YAML,
	yml: YAML,
	toml: TOML,
	ini: INI,
	cfg: INI,
	conf: INI,
	properties: INI,
	env: DOTENV,
	xml: XML,
	xsl: XML,
	svg: XML,
	html: HTML,
	htm: HTML,
	vue: HTML,
	svelte: HTML,
	css: CSS,
	less: CSS,
	scss: SCSS,
	sass: SCSS,
	js: JS,
	mjs: JS,
	cjs: JS,
	jsx: JS,
	ts: TS,
	mts: TS,
	cts: TS,
	tsx: TSX,
	go: GO,
	rs: RUST,
	py: PYTHON,
	rb: RUBY,
	php: PHP,
	java: JAVA,
	kt: KOTLIN,
	kts: KOTLIN,
	c: C,
	h: C,
	cpp: CPP,
	cc: CPP,
	cxx: CPP,
	hpp: CPP,
	cs: CSHARP,
	sql: SQL,
	sh: SHELL,
	bash: SHELL,
	zsh: SHELL,
	fish: SHELL,
	ps1: POWERSHELL,
	make: MAKEFILE,
	mk: MAKEFILE,
	tf: HCL,
	tfvars: HCL,
	hcl: HCL,
	graphql: GRAPHQL,
	gql: GRAPHQL,
	diff: DIFF,
	patch: DIFF,
	lua: LUA,
	csv: CSV,
	tsv: CSV,
	md: MARKDOWN,
	markdown: MARKDOWN,
};

/* Файлы, у которых имя целиком и есть тип — расширения у них нет. */
const BY_FILENAME: Record<string, Grammar> = {
	dockerfile: DOCKER,
	makefile: MAKEFILE,
	gemfile: RUBY,
	rakefile: RUBY,
	vagrantfile: RUBY,
	jenkinsfile: GO,
	".env": DOTENV,
	".gitignore": SHELL,
	".dockerignore": SHELL,
	".npmrc": INI,
	".editorconfig": INI,
	".bashrc": SHELL,
	".zshrc": SHELL,
};

/**
 * Грамматика для подсветки или `null`, если для файла её нет — тогда
 * содержимое показывается как есть. Обычный текст и логи в подсветке не
 * нуждаются, а неизвестное расширение подсвечивать наугад хуже, чем никак.
 */
export function resolveGrammar(fileName: string): Grammar | null {
	const base = (fileName.split(/[\\/]/).pop() ?? fileName).toLowerCase();

	const byName = BY_FILENAME[base];
	if (byName) return byName;

	// `.env.local`, `docker-compose.prod.yaml` — значим последний сегмент,
	// а для точечных файлов первый: у `.env.local` расширение — `local`.
	const extension = base.includes(".")
		? base.slice(base.lastIndexOf(".") + 1)
		: "";
	const byExtension = BY_EXTENSION[extension];
	if (byExtension) return byExtension;

	if (base.startsWith(".")) {
		const dotted = BY_FILENAME[`.${base.split(".")[1] ?? ""}`];
		if (dotted) return dotted;
	}

	return null;
}
