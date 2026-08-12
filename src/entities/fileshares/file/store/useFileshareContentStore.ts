import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { updateFileshareContentApi } from "../api/update-fileshare-content-api";
import type { UpdateFileShareContentDTO } from "../model/file.type";
import { fileshareKeys } from "./useFilesStore";

/**
 * Сохранение содержимого файла.
 *
 * Отдельный хук по той же причине, что и useFileshareTextStore: правка живёт
 * в превью-модалке, а useFileshareStore ради своих запросов тянет список
 * `/files` — подключать его там значило бы делать лишний запрос на каждое
 * открытие файла.
 */
export const useFileshareContentStore = () => {
	const queryClient = useQueryClient();

	const saveContent = useMutation({
		mutationFn: async (dto: UpdateFileShareContentDTO) =>
			(await updateFileshareContentApi(dto.id, dto.fileName, dto.text)).data,
		onSuccess: (updated, vars) => {
			toast({
				title: "Сохранено",
				description: updated.fileName,
				variant: "success",
			});
			// Токен при правке сохраняется, поэтому сам по себе он больше не
			// говорит о свежести содержимого — прочитанный текст сбрасываем явно.
			queryClient.invalidateQueries({
				queryKey: fileshareKeys.text(vars.token),
			});
			queryClient.invalidateQueries({
				queryKey: fileshareKeys.detail(updated.id),
			});
			// в списке показан размер файла — он изменился
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
		},
		onError: (_error, vars) => {
			toast({
				title: `Не удалось сохранить «${vars.fileName}»`,
				variant: "error",
			});
		},
	});

	return {
		saveContent: saveContent.mutate,
		isSavingContent: saveContent.isPending,
		isSaveContentError: saveContent.isError,
	};
};
