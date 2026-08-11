/** Точка вызова меню — координаты курсора или касания. */
export interface ContextMenuAnchor {
	x: number;
	y: number;
}

/** Меню по правому клику или касанию — от точки указателя. */
export function anchorFromPointer(e: {
	clientX: number;
	clientY: number;
}): ContextMenuAnchor {
	return { x: e.clientX, y: e.clientY };
}

/** Меню по кнопке — выпадает под ней. */
export function anchorFromElement(element: HTMLElement): ContextMenuAnchor {
	const rect = element.getBoundingClientRect();
	return { x: rect.left, y: rect.bottom + 4 };
}
