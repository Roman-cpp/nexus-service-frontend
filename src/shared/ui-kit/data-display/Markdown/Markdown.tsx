import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import { use, useMemo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { getHighlighter } from "../lib/highlighter";
import s from "./Markdown.module.css";

type RehypePlugins = React.ComponentProps<
	typeof ReactMarkdown
>["rehypePlugins"];

const REMARK_PLUGINS = [remarkGfm];

/**
 * `defaultColor: false` заставляет Shiki писать `--shiki-light` / `--shiki-dark`
 * в inline-стили, а выбор темы остаётся за CSS — так подсветка следует за
 * `prefers-color-scheme`, как и остальной интерфейс.
 */
const SHIKI_OPTIONS = {
	themes: { light: "github-light", dark: "github-dark" },
	defaultColor: false,
	defaultLanguage: "text",
	fallbackLanguage: "text",
} as const;

const EXTERNAL_HREF = /^(https?:|mailto:)/i;

const COMPONENTS: Components = {
	a({ node, href, children, ...rest }) {
		if (href && EXTERNAL_HREF.test(href)) {
			return (
				<a {...rest} href={href} target="_blank" rel="noopener noreferrer">
					{children}
				</a>
			);
		}

		return <span className={s.deadLink}>{children}</span>;
	},
	table({ node, children, ...rest }) {
		return (
			<div className={s.tableWrap}>
				<table {...rest}>{children}</table>
			</div>
		);
	},
};

interface Props {
	content: string;
}

export function Markdown({ content }: Props) {
	const highlighter = use(getHighlighter());

	const rehypePlugins = useMemo<RehypePlugins>(
		() => [[rehypeShikiFromHighlighter, highlighter, SHIKI_OPTIONS]],
		[highlighter],
	);

	return (
		<div className={s.prose}>
			<ReactMarkdown
				remarkPlugins={REMARK_PLUGINS}
				rehypePlugins={rehypePlugins}
				components={COMPONENTS}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}
