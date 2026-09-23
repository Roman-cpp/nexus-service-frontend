import { useSessionStore } from "@/core/auth";
import { queryClient } from "@/core/query";

/**
 * Кэш запросов принадлежит пользователю, а не вкладке. Без сброса после
 * выхода (или неудачного refresh) следующий вошедший на том же устройстве
 * видел бы закладки, заметки и файлы предыдущего, пока их не перезапросят.
 *
 * Подписка живёт в app: core/auth и core/query — соседние слайсы и друг
 * о друге знать не должны.
 */
export function resetCacheOnSessionChange(): () => void {
	return useSessionStore.subscribe((state, prev) => {
		if (prev.user && prev.user.id !== state.user?.id) {
			queryClient.clear();
		}
	});
}
