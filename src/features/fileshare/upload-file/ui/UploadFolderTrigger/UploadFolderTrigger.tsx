import { forwardRef } from "react";
import { useSearchParams } from "react-router";
import { useFolderUpload } from "../../lib/useFolderUpload";

interface FileWithRelativePath extends File {
	webkitRelativePath: string;
}

export const UploadFolderTrigger = forwardRef<HTMLInputElement>((_, ref) => {
	const { uploadFolder, isUploadingFolder } = useFolderUpload();
	const [searchParams] = useSearchParams();
	const catalogId = searchParams.get("catalogId");

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files ?? []) as FileWithRelativePath[];
		e.target.value = "";
		if (files.length === 0) return;

		uploadFolder({
			entries: files.map((file) => ({
				file,
				relativePath: file.webkitRelativePath || file.name,
			})),
			catalogId,
		});
	};

	// webkitdirectory/directory не описаны в типах React для <input> — их
	// поддерживают все актуальные браузеры (включая Firefox), но выставлять
	// приходится напрямую через DOM, а не как JSX-пропы.
	const setRefs = (node: HTMLInputElement | null) => {
		if (node) {
			node.setAttribute("webkitdirectory", "");
			node.setAttribute("directory", "");
		}
		if (typeof ref === "function") ref(node);
		else if (ref) ref.current = node;
	};

	return (
		<input
			ref={setRefs}
			type="file"
			multiple
			hidden
			disabled={isUploadingFolder}
			onChange={handleChange}
		/>
	);
});

UploadFolderTrigger.displayName = "UploadFolderTrigger";
