/** Нажатие в поле ввода — не горячая клавиша плеера. */
export function isTypingTarget(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false;
	if (target.isContentEditable) return true;
	const tag = target.tagName;
	if (tag === "TEXTAREA" || tag === "SELECT") return true;
	if (tag !== "INPUT") return false;
	// ползунки и флажки — не ввод текста: пробел на них можно перехватить
	const type = (target as HTMLInputElement).type;
	return !["range", "checkbox", "radio", "button"].includes(type);
}
