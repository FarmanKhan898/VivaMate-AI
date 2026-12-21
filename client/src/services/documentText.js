const MAX_EXTRACTED_CHARACTERS = 300_000;
const MAX_PDF_PAGES = 500;

export async function extractDocumentText(file) {
  if (!file) throw new Error("Choose a document to extract text from.");
  const extension = file.name.toLowerCase().split(".").pop();
  let text = "";

  if (extension === "txt") {
    text = await file.text();
  } else if (extension === "docx") {
    try {
      const { default: mammoth } = await import("mammoth");
      const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      text = result.value || "";
    } catch {
      throw new Error("This DOCX file could not be opened. Check that it is a valid Word document.");
    }
  } else if (extension === "pdf") {
    let loadingTask;
    let pdf;
    try {
      const [pdfjs, { default: pdfWorkerUrl }] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);
      pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
      pdf = await loadingTask.promise;
      if (pdf.numPages > MAX_PDF_PAGES) throw new Error(`This PDF has ${pdf.numPages} pages. The current limit is ${MAX_PDF_PAGES} pages.`);
      const pages = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
        if (pages.join("\n").length > MAX_EXTRACTED_CHARACTERS) break;
      }
      text = pages.join("\n\n");
    } catch (error) {
      if (error.message?.includes("current limit")) throw error;
      throw new Error("This PDF could not be read. It may be damaged, encrypted, or unsupported.");
    } finally {
      await loadingTask?.destroy();
    }
  } else {
    throw new Error("Text extraction supports PDF, DOCX, and TXT files only.");
  }

  const normalized = text.split("\0").join("").replace(/[\t ]+\n/g, "\n").trim();
  if (!normalized) throw new Error("No selectable text was found. This may be a scanned document; OCR is not available.");
  return {
    text: normalized.slice(0, MAX_EXTRACTED_CHARACTERS),
    truncated: normalized.length > MAX_EXTRACTED_CHARACTERS,
  };
}
