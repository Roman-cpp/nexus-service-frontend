import { Markdown } from "@roman-cpp/nexus-ui-kit/markdown";

/**
 * Описание компании в Markdown. Отдельный модуль — страница грузит его
 * ленивым чанком: react-markdown и подсветка нужны не каждой карточке.
 */
export function CompanyDescription({ content }: { content: string }) {
	return <Markdown content={content} />;
}
