import { useCallback, useEffect, useRef, useState } from "react";

/** Тащат именно файлы, а не текст или элемент страницы. */
function hasFiles(dataTransfer: DataTransfer | null): boolean {
	return Array.from(dataTransfer?.types ?? []).includes("Files");
}

interface UseFileDropParams {
	onDrop: (dataTransfer: DataTransfer) => void;
}

interface UseFileDropResult {
	isDragging: boolean;
	dropHandlers: {
		onDragEnter: (e: React.DragEvent<HTMLElement>) => void;
		onDragOver: (e: React.DragEvent<HTMLElement>) => void;
		onDragLeave: (e: React.DragEvent<HTMLElement>) => void;
		onDrop: (e: React.DragEvent<HTMLElement>) => void;
	};
}

/**
 * Отслеживает перетаскивание файлов над областью.
 * `dragenter`/`dragleave` всплывают от вложенных элементов, поэтому считаем
 * глубину входов, а не просто ставим флаг.
 */
export function useFileDrop({ onDrop }: UseFileDropParams): UseFileDropResult {
	const [isDragging, setIsDragging] = useState(false);
	const depth = useRef(0);

	const reset = useCallback(() => {
		depth.current = 0;
		setIsDragging(false);
	}, []);

	useEffect(() => {
		// Без этого браузер открывает файл, брошенный мимо зоны, вместо загрузки.
		const preventDefault = (e: DragEvent) => {
			if (hasFiles(e.dataTransfer)) e.preventDefault();
		};

		// Страховка: если перетаскивание завершилось мимо зоны, подсветку надо снять.
		window.addEventListener("dragover", preventDefault);
		window.addEventListener("drop", preventDefault);
		window.addEventListener("drop", reset);
		window.addEventListener("dragend", reset);

		return () => {
			window.removeEventListener("dragover", preventDefault);
			window.removeEventListener("drop", preventDefault);
			window.removeEventListener("drop", reset);
			window.removeEventListener("dragend", reset);
		};
	}, [reset]);

	const handleDragEnter = useCallback((e: React.DragEvent<HTMLElement>) => {
		if (!hasFiles(e.dataTransfer)) return;
		e.preventDefault();
		depth.current++;
		setIsDragging(true);
	}, []);

	const handleDragOver = useCallback((e: React.DragEvent<HTMLElement>) => {
		if (!hasFiles(e.dataTransfer)) return;
		e.preventDefault();
		e.dataTransfer.dropEffect = "copy";
	}, []);

	const handleDragLeave = useCallback((e: React.DragEvent<HTMLElement>) => {
		if (!hasFiles(e.dataTransfer)) return;
		e.preventDefault();
		depth.current = Math.max(0, depth.current - 1);
		if (depth.current === 0) setIsDragging(false);
	}, []);

	const handleDrop = useCallback(
		(e: React.DragEvent<HTMLElement>) => {
			if (!hasFiles(e.dataTransfer)) return;
			e.preventDefault();
			reset();
			onDrop(e.dataTransfer);
		},
		[onDrop, reset],
	);

	return {
		isDragging,
		dropHandlers: {
			onDragEnter: handleDragEnter,
			onDragOver: handleDragOver,
			onDragLeave: handleDragLeave,
			onDrop: handleDrop,
		},
	};
}
