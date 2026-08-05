import { useCallback, useEffect, useRef } from "react";

export interface DebouncedCallback<A extends unknown[]> {
	/** Откладывает вызов: каждый новый сбрасывает предыдущий отсчёт. */
	call: (...args: A) => void;
	/** Немедленно выполняет отложенный вызов, если он есть. */
	flush: () => void;
	/** Отменяет отложенный вызов, не выполняя его. */
	cancel: () => void;
}

/**
 * Откладывает вызов на `delay` мс. Нужен автосейву: без него каждое нажатие
 * клавиши уходило бы отдельным запросом.
 *
 * Колбэк держится в ref, поэтому замыкание всегда свежее и не нужно
 * пересоздавать дебаунс при каждом ререндере. При размонтировании отложенный
 * вызов отменяется — но не выполняется: если он нужен (уход с заметки,
 * удаление), вызывайте `flush` явно.
 */
export function useDebouncedCallback<A extends unknown[]>(
	callback: (...args: A) => void,
	delay: number,
): DebouncedCallback<A> {
	const callbackRef = useRef(callback);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const argsRef = useRef<A | null>(null);

	useEffect(() => {
		callbackRef.current = callback;
	});

	const cancel = useCallback(() => {
		if (timerRef.current !== null) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
		argsRef.current = null;
	}, []);

	const flush = useCallback(() => {
		if (timerRef.current === null) return;

		const args = argsRef.current;
		cancel();
		if (args) callbackRef.current(...args);
	}, [cancel]);

	const call = useCallback(
		(...args: A) => {
			if (timerRef.current !== null) clearTimeout(timerRef.current);

			argsRef.current = args;
			timerRef.current = setTimeout(() => {
				timerRef.current = null;
				argsRef.current = null;
				callbackRef.current(...args);
			}, delay);
		},
		[delay],
	);

	useEffect(() => cancel, [cancel]);

	return { call, flush, cancel };
}
