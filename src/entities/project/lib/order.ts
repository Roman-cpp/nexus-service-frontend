/**
 * Позиция элемента, вставленного после afterId (null — в начало), — для
 * оптимистичного порядка до ответа сервера. Дробная середина между соседями:
 * настоящую позицию (целую, с перенумерацией) пришлёт сервер.
 */
export function positionAfter<T extends { id: string; position: number }>(
	ordered: T[],
	movedId: string,
	afterId: string | null,
): number {
	const list = ordered.filter((item) => item.id !== movedId);
	const index =
		afterId === null ? 0 : list.findIndex((item) => item.id === afterId) + 1;
	const prev = index > 0 ? list[index - 1].position : 0;
	if (index >= list.length) return prev + 1024;
	return (prev + list[index].position) / 2;
}

export function byPosition<T extends { position: number; createdAt?: string }>(
	a: T,
	b: T,
): number {
	return a.position - b.position;
}
