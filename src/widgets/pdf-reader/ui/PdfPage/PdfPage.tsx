import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { memo, useEffect, useRef, useState } from "react";
import { loadPdfjs } from "@/shared/lib";
import type { PageSize } from "../../lib/layout";
import s from "./PdfPage.module.css";

/**
 * Предел пикселей одного холста. Страница по ширине 4K-экрана при
 * плотности 2 — это под 60 млн пикселей: Safari такой холст не создаст, а
 * память вкладки кончится через пару страниц.
 */
const MAX_CANVAS_PIXELS = 16_000_000;

interface Props {
	doc: PDFDocumentProxy;
	/** Номер страницы с единицы. */
	page: number;
	scale: number;
	/** Размер, под который зарезервировано место, — в единицах PDF. */
	size: PageSize;
	dark: boolean;
	/** Настоящий размер страницы, если он не совпал с зарезервированным. */
	onSize: (page: number, size: PageSize) => void;
}

/**
 * Страница ленты: холст и текстовый слой поверх него — текст можно
 * выделять и копировать. Читалка монтирует только страницы рядом с
 * экраном, а ушедшая страница при размонтировании отдаёт холст: иначе
 * книга на 500 страниц съела бы память вкладки.
 */
export const PdfPage = memo(function PdfPage({
	doc,
	page,
	scale,
	size,
	dark,
	onSize,
}: Props) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const textRef = useRef<HTMLDivElement>(null);
	const [ready, setReady] = useState(false);

	const width = Math.round(size.width * scale);
	const height = Math.round(size.height * scale);

	useEffect(() => {
		const canvas = canvasRef.current;
		const textLayerDiv = textRef.current;
		if (!canvas || !textLayerDiv) return;

		let cancelled = false;
		let renderTask: RenderTask | null = null;
		let textLayer: { cancel: () => void } | null = null;
		setReady(false);

		(async () => {
			const { pdfjs } = await loadPdfjs();
			const pdfPage = await doc.getPage(page);
			if (cancelled) return;

			const base = pdfPage.getViewport({ scale: 1 });
			if (
				Math.abs(base.width - size.width) > 0.5 ||
				Math.abs(base.height - size.height) > 0.5
			) {
				// место пересчитается, эффект запустится заново с новым размером
				onSize(page, { width: base.width, height: base.height });
				return;
			}

			const viewport = pdfPage.getViewport({ scale });
			const dpr = window.devicePixelRatio || 1;
			const fit = Math.sqrt(
				MAX_CANVAS_PIXELS / (viewport.width * viewport.height * dpr * dpr),
			);
			const outputScale = dpr * Math.min(1, fit);
			canvas.width = Math.floor(viewport.width * outputScale);
			canvas.height = Math.floor(viewport.height * outputScale);

			renderTask = pdfPage.render({
				canvas,
				viewport,
				transform:
					outputScale === 1
						? undefined
						: [outputScale, 0, 0, outputScale, 0, 0],
			});
			try {
				await renderTask.promise;
			} catch (err) {
				if (err instanceof pdfjs.RenderingCancelledException) return;
				throw err;
			}
			if (cancelled) return;
			setReady(true);

			textLayerDiv.replaceChildren();
			const layer = new pdfjs.TextLayer({
				textContentSource: pdfPage.streamTextContent(),
				container: textLayerDiv,
				viewport,
			});
			textLayer = layer;
			await layer.render().catch(() => {});
		})().catch(() => {
			// страница не нарисовалась (кусок файла не пришёл) — останется
			// пустое место; читалка сама покажет ошибку загрузки
		});

		return () => {
			cancelled = true;
			renderTask?.cancel();
			textLayer?.cancel();
			textLayerDiv.replaceChildren();
			// холст 0×0 отдаёт память сразу, не дожидаясь сборщика
			canvas.width = 0;
			canvas.height = 0;
		};
	}, [doc, page, scale, size, onSize]);

	return (
		<div
			className={`${s.page} ${dark ? s.dark : ""}`}
			style={{
				width,
				height,
				["--total-scale-factor" as string]: scale,
			}}
			data-page={page}
		>
			<canvas
				ref={canvasRef}
				className={`${s.canvas} ${ready ? s.canvasReady : ""}`}
			/>
			<div ref={textRef} className="textLayer" />
			{!ready && <span className={s.number}>{page}</span>}
		</div>
	);
});
