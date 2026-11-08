import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
	BOOK_PDF_MAX_BYTES,
	type Book,
	uploadBookPdfApi,
	useBookMutations,
	useStoreBook,
} from "@/entities/library";
import { readPdfFile, renderPdfCover } from "@/shared/lib";

export interface UploadPdfVars {
	bookId: string;
	file: File;
	/** Сделать обложку из первой страницы — если своей у книги нет. */
	makeCover: boolean;
}

/** Ошибка до отправки — с текстом для пользователя. */
export class PdfFileError extends Error {}

/**
 * Загрузка PDF книги: число страниц считает pdf.js на месте, файл уходит
 * с прогрессом, а книге без обложки она рисуется из первой страницы.
 * Обложка — не повод провалить загрузку: не вышло — останется заглушка.
 */
export function useUploadBookPdf() {
	const storeBook = useStoreBook();
	const { uploadCover } = useBookMutations();
	const [progress, setProgress] = useState<number | null>(null);

	const mutation = useMutation({
		mutationFn: async ({ bookId, file, makeCover }: UploadPdfVars) => {
			checkPdfFile(file);
			setProgress(0);
			const info = await readPdfFile(file);
			let book: Book = await uploadBookPdfApi(
				bookId,
				file,
				info?.pageCount ?? null,
				setProgress,
			);
			if (makeCover && !book.cover) {
				const cover = await renderPdfCover(file);
				if (cover) {
					book = await uploadCover
						.mutateAsync({ id: bookId, cover })
						.catch(() => book);
				}
			}
			return book;
		},
		onSuccess: (book) => storeBook(book, { files: true }),
		onSettled: () => setProgress(null),
	});

	return { ...mutation, progress };
}

/** Проверки, которые не стоит гонять до сервера. */
export function checkPdfFile(file: File): void {
	const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
	if (!isPdf) throw new PdfFileError("Нужен файл PDF");
	if (file.size > BOOK_PDF_MAX_BYTES) {
		throw new PdfFileError(
			`Файл больше ${BOOK_PDF_MAX_BYTES / 1024 / 1024} МБ`,
		);
	}
}
