import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "@/core/toast";
import {
	type CreateBookmarkDTO,
	createBookmarkApi,
} from "@/entities/bookmark/bookmark";
import { listGroupsApi } from "@/entities/bookmark/group";
import { CreateBookmarkModal } from "@/features/bookmark/create-bookmark";
import {
	classifyScan,
	QrScanDialog,
	type ScanResult,
	ScanResultDialog,
} from "@/features/qr-scan";

type ShownResult = Exclude<ScanResult, { kind: "internal" }>;

interface Props {
	className?: string;
}

/**
 * Кнопка «Сканировать» и весь сканер за ней: камера → что нашлось → действие.
 * Ссылки на сам Nexus открываются сразу, внутри этой же сессии, — ради этого
 * сканер и встроен: системная камера на iPhone открыла бы QR входа в Safari,
 * где сессии установленного PWA нет. Подтверждение входа при этом всё равно
 * спрашивает страница /qr/:id.
 *
 * Здесь же стыкуются две фичи — сканер и форма закладки: друг друга они
 * импортировать не могут.
 */
export function QrScanButton({ className }: Props) {
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [result, setResult] = useState<ShownResult | null>(null);
	const [bookmarkUrl, setBookmarkUrl] = useState<string | null>(null);

	const groups = useQuery({
		queryKey: ["bookmark-groups"],
		queryFn: async () => (await listGroupsApi()).data,
		enabled: bookmarkUrl !== null,
		// Каталоги правятся на странице закладок мимо кеша запросов — берём
		// свежий список при каждом открытии формы.
		staleTime: 0,
	});

	const createBookmark = useMutation({
		mutationFn: (dto: CreateBookmarkDTO) => createBookmarkApi(dto),
		onSuccess: () => {
			toast({ title: "Закладка добавлена", variant: "success" });
			setBookmarkUrl(null);
		},
		onError: () =>
			toast({ title: "Не удалось создать закладку", variant: "error" }),
	});

	function handleScanned(text: string) {
		setOpen(false);
		const scanned = classifyScan(text);
		if (scanned.kind === "internal") {
			navigate(scanned.path);
			return;
		}
		setResult(scanned);
	}

	return (
		<>
			<button type="button" className={className} onClick={() => setOpen(true)}>
				Сканировать
			</button>

			<QrScanDialog
				open={open}
				onResult={handleScanned}
				onClose={() => setOpen(false)}
			/>

			<ScanResultDialog
				result={result}
				onSaveBookmark={(url) => {
					setResult(null);
					setBookmarkUrl(url);
				}}
				onScanAgain={() => {
					setResult(null);
					setOpen(true);
				}}
				onClose={() => setResult(null)}
			/>

			<CreateBookmarkModal
				open={bookmarkUrl !== null}
				groups={groups.data ?? []}
				defaultUrl={bookmarkUrl ?? ""}
				defaultTitle={bookmarkUrl ? hostnameOf(bookmarkUrl) : ""}
				isPending={createBookmark.isPending}
				onSubmit={(dto) => createBookmark.mutate(dto)}
				onClose={() => setBookmarkUrl(null)}
			/>
		</>
	);
}

function hostnameOf(url: string): string {
	try {
		return new URL(url).hostname.replace(/^www\./, "");
	} catch {
		return "";
	}
}
