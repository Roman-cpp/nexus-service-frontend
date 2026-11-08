import { Code, remarkObsidian } from "@roman-cpp/nexus-ui-kit/markdown";
import { type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Link } from "react-router";
import remarkGfm from "remark-gfm";
import { createSlugger, slugify, type WikiHeading } from "../../lib/headings";
import s from "./WikiArticle.module.css";

interface Props {
	content: string;
	/** Заголовки статьи после отрисовки — для оглавления. */
	onHeadings?: (headings: WikiHeading[]) => void;
	/**
	 * Адрес картинки по цели `![[схема.png]]` или относительному адресу
	 * `![](_attachments/схема.png)`; null — такой картинки в вики нет.
	 */
	resolveImage?: (target: string) => string | null;
	/** Куда ведёт `[[Страница]]` — путь в приложении; null — страницы нет. */
	resolvePage?: (target: string) => string | null;
}

/**
 * Статья вики. Свой рендер, а не Markdown из ui-kit: там свои код и ссылки,
 * а статье нужны переходы роутером и блоки кода с именем файла. Синтаксис
 * Obsidian разбирает тот же remarkObsidian, что и у ui-kit, — `[[ссылки]]`,
 * `![[картинки]]`, выноски, `==выделение==`.
 * Снаружи статью знают только по этому компоненту — когда Markdown в ui-kit
 * научится нужному, поменяется он один (docs/tz-wiki.md, §5.4).
 */
export function WikiArticle({
	content,
	onHeadings,
	resolveImage,
	resolvePage,
}: Props) {
	const ref = useRef<HTMLDivElement>(null);

	// Оглавление снимается с готовой разметки: якоря ставит тот же проход,
	// что рисует статью, и разъехаться им не с чем. content — в зависимостях
	// намеренно: заголовки меняются вместе с текстом, хотя в теле его нет.
	// biome-ignore lint/correctness/useExhaustiveDependencies: разметка зависит от текста
	useEffect(() => {
		if (!onHeadings || !ref.current) return;
		const found = ref.current.querySelectorAll<HTMLElement>(
			"h1[id], h2[id], h3[id], h4[id]",
		);
		onHeadings(
			[...found].map((el) => ({
				id: el.id,
				text: el.textContent ?? "",
				level: Number(el.tagName.slice(1)),
			})),
		);
	}, [content, onHeadings]);

	const components = useMemo<Components>(
		() => ({
			...COMPONENTS,
			a({ node, href, children, ...rest }) {
				const target = dataAttr(rest, "data-wiki-target");
				if (target !== undefined) {
					return (
						<WikiLink
							target={target}
							heading={dataAttr(rest, "data-wiki-heading")}
							resolvePage={resolvePage}
						>
							{children}
						</WikiLink>
					);
				}
				return (
					<MarkdownLink href={href} rest={rest}>
						{children}
					</MarkdownLink>
				);
			},
			div({ node, children, ...rest }) {
				const target = dataAttr(rest, "data-embed-target");
				if (target === undefined) return <div {...rest}>{children}</div>;
				return (
					<Embed
						target={target}
						alias={dataAttr(rest, "data-embed-alias")}
						block
						resolveImage={resolveImage}
						resolvePage={resolvePage}
					>
						{children}
					</Embed>
				);
			},
			span({ node, children, ...rest }) {
				const target = dataAttr(rest, "data-embed-target");
				if (target === undefined) return <span {...rest}>{children}</span>;
				return (
					<Embed
						target={target}
						alias={dataAttr(rest, "data-embed-alias")}
						block={false}
						resolveImage={resolveImage}
						resolvePage={resolvePage}
					>
						{children}
					</Embed>
				);
			},
			img({ node, src, alt, ...rest }) {
				// относительный адрес — файл рядом в хранилище Obsidian, то есть
				// картинка вики; внешний и data: показываются как есть
				const local =
					typeof src === "string" &&
					src !== "" &&
					!/^([a-z][a-z0-9+.-]*:|\/)/i.test(src);
				if (!local)
					return <img {...rest} src={src} alt={alt ?? ""} loading="lazy" />;
				const resolved = resolveImage?.(src);
				if (!resolved) {
					return (
						<span className={s.deadLink} title="Такой картинки в вики нет">
							{alt || src}
						</span>
					);
				}
				return <img {...rest} src={resolved} alt={alt ?? ""} loading="lazy" />;
			},
		}),
		[resolveImage, resolvePage],
	);

	return (
		<div ref={ref} className={s.prose}>
			<ReactMarkdown
				remarkPlugins={REMARK_PLUGINS}
				rehypePlugins={REHYPE_PLUGINS}
				components={components}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}

const REMARK_PLUGINS = [remarkGfm, remarkObsidian];
const REHYPE_PLUGINS = [rehypeHeadingIds];

const EXTERNAL_HREF = /^(https?:|mailto:)/i;

/** Языки блоков кода, у которых имя не совпадает с расширением файла. */
const LANG_EXTENSIONS: Record<string, string> = {
	typescript: "ts",
	javascript: "js",
	python: "py",
	golang: "go",
	bash: "sh",
	shell: "sh",
	zsh: "sh",
	yml: "yaml",
	markdown: "md",
	text: "txt",
	plaintext: "txt",
};

/** Обычная ссылка Markdown `[текст](адрес)`. */
function MarkdownLink({
	href,
	rest,
	children,
}: {
	href: string | undefined;
	rest: object;
	children: ReactNode;
}) {
	if (href && EXTERNAL_HREF.test(href)) {
		return (
			<a {...rest} href={href} target="_blank" rel="noopener noreferrer">
				{children}
			</a>
		);
	}
	if (href?.startsWith("#")) {
		return (
			<a {...rest} href={href}>
				{children}
			</a>
		);
	}
	if (href?.startsWith("/")) {
		return <Link to={href}>{children}</Link>;
	}
	// относительная ссылка вести некуда: у страницы вики нет файла рядом
	return <span className={s.deadLink}>{children}</span>;
}

/*
 * Разметку Obsidian remarkObsidian передаёт data-атрибутами стандартных
 * тегов. В типах JSX таких ключей нет — они читаются отсюда.
 */
function dataAttr(props: object, name: string): string | undefined {
	const value = (props as Record<string, unknown>)[name];
	return value === undefined || value === null ? undefined : String(value);
}

/** `[[Страница#Заголовок|подпись]]`; `[[#Заголовок]]` — своя страница. */
function WikiLink({
	target,
	heading,
	resolvePage,
	children,
}: {
	target: string;
	heading?: string;
	resolvePage?: (target: string) => string | null;
	children: ReactNode;
}) {
	const anchor = heading ? `#${slugify(heading)}` : "";
	if (target === "") return <a href={anchor || undefined}>{children}</a>;

	const to = resolvePage?.(target);
	if (!to) {
		return (
			<span className={s.deadLink} title="Такой страницы нет">
				{children}
			</span>
		);
	}
	return <Link to={to + anchor}>{children}</Link>;
}

// у картинки подпись после `|` — размер: «300» или «300x200»
const IMAGE_SIZE = /^(\d+)(?:x(\d+))?$/;

/**
 * `![[цель|подпись]]`: картинка вики — картинкой; страница — ссылкой на неё
 * (встраивать текст страницы целиком статья пока не умеет); ничего —
 * исходный текст бледным.
 */
function Embed({
	target,
	alias,
	block,
	resolveImage,
	resolvePage,
	children,
}: {
	target: string;
	alias?: string;
	block: boolean;
	resolveImage?: (target: string) => string | null;
	resolvePage?: (target: string) => string | null;
	children: ReactNode;
}) {
	const Tag = block ? "div" : "span";
	const src = resolveImage?.(target);
	if (src) {
		const size = alias ? IMAGE_SIZE.exec(alias) : null;
		const img = (
			<img
				src={src}
				alt={size ? target : (alias ?? target)}
				width={size ? Number(size[1]) : undefined}
				height={size?.[2] ? Number(size[2]) : undefined}
				loading="lazy"
			/>
		);
		return block ? <div className={s.embedImage}>{img}</div> : img;
	}

	const to = resolvePage?.(target);
	if (to) {
		return (
			<Tag className={s.embedPage}>
				<Link to={to}>{alias ?? target}</Link>
			</Tag>
		);
	}
	return (
		<Tag className={s.deadEmbed} title="Такой картинки или страницы в вики нет">
			{children}
		</Tag>
	);
}

const COMPONENTS: Components = {
	// Блок кода целиком рисует `code` ниже — обёртка pre из react-markdown
	// дала бы второй pre вокруг готового.
	pre({ children }) {
		return <>{children}</>;
	},
	code({ node, className, children, ...rest }) {
		const text = String(children ?? "");
		const lang = /language-([\w+#-]+)/.exec(className ?? "")?.[1];
		// инлайновый код — без языка и в одну строку
		if (!lang && !text.includes("\n")) {
			return (
				<code {...rest} className={className}>
					{children}
				</code>
			);
		}
		const code = text.replace(/\n$/, "");
		const key = lang?.toLowerCase() ?? "txt";
		const fileName = `snippet.${LANG_EXTENSIONS[key] ?? key}`;
		return (
			<div className={s.codeBlock}>
				<Suspense fallback={<pre className={s.codeFallback}>{code}</pre>}>
					<Code content={code} fileName={fileName} />
				</Suspense>
			</div>
		);
	},
	table({ node, children, ...rest }) {
		return (
			<div className={s.tableWrap}>
				<table {...rest}>{children}</table>
			</div>
		);
	},
};

// Минимальная форма узлов hast: тянуть ради двух полей пакет типов незачем.
interface HastNode {
	type: string;
	tagName?: string;
	value?: string;
	properties?: Record<string, unknown>;
	children?: HastNode[];
}

const HEADING = /^h[1-6]$/;

/**
 * Ставит заголовкам id по их тексту — в порядке документа. Счётчик повторов
 * «-1», «-2» заводится на каждый проход: иначе якоря уезжали бы при каждой
 * перерисовке.
 */
function rehypeHeadingIds() {
	return (tree: HastNode) => {
		const slug = createSlugger();
		const walk = (node: HastNode) => {
			if (
				node.type === "element" &&
				node.tagName &&
				HEADING.test(node.tagName)
			) {
				node.properties = { ...node.properties, id: slug(textOf(node)) };
				return;
			}
			node.children?.forEach(walk);
		};
		walk(tree);
	};
}

function textOf(node: HastNode): string {
	if (node.type === "text") return node.value ?? "";
	return (node.children ?? []).map(textOf).join("");
}
