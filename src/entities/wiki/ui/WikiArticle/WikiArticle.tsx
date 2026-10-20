import { Code } from "@roman-cpp/nexus-ui-kit/markdown";
import { Suspense, useEffect, useRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Link } from "react-router";
import remarkGfm from "remark-gfm";
import { createSlugger, type WikiHeading } from "../../lib/headings";
import s from "./WikiArticle.module.css";

interface Props {
	content: string;
	/** Заголовки статьи после отрисовки — для оглавления. */
	onHeadings?: (headings: WikiHeading[]) => void;
}

/**
 * Статья вики. Свой рендер, а не Markdown из ui-kit: тот глушит внутренние
 * ссылки и не ставит заголовкам id, а оглавлению нужно, куда прокручивать.
 * Снаружи статью знают только по этому компоненту — когда Markdown в ui-kit
 * научится нужному, поменяется он один (docs/tz-wiki.md, §5.4).
 */
export function WikiArticle({ content, onHeadings }: Props) {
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

	return (
		<div ref={ref} className={s.prose}>
			<ReactMarkdown
				remarkPlugins={REMARK_PLUGINS}
				rehypePlugins={REHYPE_PLUGINS}
				components={COMPONENTS}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}

const REMARK_PLUGINS = [remarkGfm];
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

const COMPONENTS: Components = {
	a({ node, href, children, ...rest }) {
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
	},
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
	img({ node, alt, ...rest }) {
		return <img {...rest} alt={alt ?? ""} loading="lazy" />;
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
