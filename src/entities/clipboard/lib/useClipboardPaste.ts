import { useEffect } from "react";
import { createClipboardApi } from "../api/create-clipboard-api";
import { toast } from "@/core/toast";

export function useClipboardPaste() {
	useEffect(() => {
		const handlePaste = async (e: KeyboardEvent) => {
			if (!(e.ctrlKey && e.code === "KeyV")) return;

			const text = await navigator.clipboard.readText();
			console.log("[clipboard paste]", text);

			try {
				await createClipboardApi({ text });
				toast({ title: "Сохранено", variant: "success" });
			} catch {
				toast({ title: "Ошибка сохранения", variant: "error" });
			}
		};

		window.addEventListener("keydown", handlePaste);
		return () => window.removeEventListener("keydown", handlePaste);
	}, []);
}
