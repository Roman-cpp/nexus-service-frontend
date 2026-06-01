import { useEffect } from "react";
import { useClipboardStore } from "../store/useClipboardStore";

export function useClipboardPaste() {
	const { createClipboard } = useClipboardStore();

	useEffect(() => {
		const handlePaste = async (e: KeyboardEvent) => {
			if (!(e.ctrlKey && e.code === "KeyV")) return;

			const text = await navigator.clipboard.readText();
			createClipboard({ text });
		};

		window.addEventListener("keydown", handlePaste);
		return () => window.removeEventListener("keydown", handlePaste);
	}, [createClipboard]);
}
