import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/core/toast";
import { catalogKeys, createCatalogApi } from "@/entities/fileshares/catalog";
import {
	describeUploadError,
	fileshareKeys,
	uploadFileshareApi,
	validateUploadFile,
} from "@/entities/fileshares/file";
import {
	buildFolderUploadPlan,
	type FolderUploadEntry,
} from "./buildFolderUploadPlan";

interface UploadFolderParams {
	entries: FolderUploadEntry[];
	/** Каталог, в который попадёт верхний уровень выбранной папки. */
	catalogId: string | null;
}

interface UploadFolderResult {
	uploadedFiles: number;
	failedFiles: number;
	createdCatalogs: number;
}

/** Сколько файлов грузим параллельно — компромисс между скоростью и тем,
 * чтобы не положить соединение десятками одновременных multipart-запросов. */
const CONCURRENT_UPLOADS = 4;

async function uploadFilesConcurrently(
	files: { file: File; catalogId: string | null }[],
): Promise<{ uploaded: number; failed: number }> {
	let uploaded = 0;
	let failed = 0;
	let index = 0;

	async function worker() {
		while (index < files.length) {
			const current = files[index++];
			if (validateUploadFile(current.file)) {
				failed++;
				continue;
			}
			try {
				await uploadFileshareApi(current);
				uploaded++;
			} catch {
				failed++;
			}
		}
	}

	await Promise.all(
		Array.from({ length: Math.min(CONCURRENT_UPLOADS, files.length) }, worker),
	);

	return { uploaded, failed };
}

/**
 * Загрузка папки целиком: сначала последовательно (родитель раньше ребёнка)
 * пересоздаётся дерево каталогов, потом файлы разъезжаются по нужным
 * каталогам параллельным пулом. Каталоги с уже существующим в целевом месте
 * именем не переиспользуются — создаются заново (см. describeUploadError
 * для причины отказа, если бэкенд не разрешит дубликат).
 */
export function useFolderUpload() {
	const queryClient = useQueryClient();

	const uploadFolder = useMutation({
		mutationFn: async ({
			entries,
			catalogId,
		}: UploadFolderParams): Promise<UploadFolderResult> => {
			const plan = buildFolderUploadPlan(entries);
			const catalogIdByPath = new Map<string, string | null>([["", catalogId]]);

			for (const path of plan.folderPaths) {
				const lastSlash = path.lastIndexOf("/");
				const parentPath = lastSlash === -1 ? "" : path.slice(0, lastSlash);
				const name = lastSlash === -1 ? path : path.slice(lastSlash + 1);
				const parentId = catalogIdByPath.get(parentPath) ?? null;

				const created = await createCatalogApi({ name, parentId });
				catalogIdByPath.set(path, created.data.id);
			}

			const filesToUpload = Array.from(plan.filesByFolder.entries()).flatMap(
				([folderPath, folderEntries]) => {
					const targetCatalogId = catalogIdByPath.get(folderPath) ?? catalogId;
					return folderEntries.map((entry) => ({
						file: entry.file,
						catalogId: targetCatalogId,
					}));
				},
			);

			const { uploaded, failed } = await uploadFilesConcurrently(filesToUpload);

			return {
				uploadedFiles: uploaded,
				failedFiles: failed,
				createdCatalogs: plan.folderPaths.length,
			};
		},
		onSuccess: (result) => {
			toast({
				title: "Папка загружена",
				description:
					`Файлов: ${result.uploadedFiles}, каталогов: ${result.createdCatalogs}` +
					(result.failedFiles ? `, не удалось: ${result.failedFiles}` : ""),
				variant: result.failedFiles ? "info" : "success",
			});
			queryClient.invalidateQueries({ queryKey: fileshareKeys.lists() });
			queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
		},
		onError: (error) => {
			toast({
				title: "Не удалось загрузить папку",
				description: describeUploadError(error),
				variant: "error",
			});
		},
	});

	return {
		uploadFolder: uploadFolder.mutate,
		isUploadingFolder: uploadFolder.isPending,
	};
}
