// Drive hands the page a PDF's text already extracted, so the PDF library stays out of the bundle.
export const extractText = () => Promise.reject(new Error('not available'));
export const getDocumentProxy = extractText;
