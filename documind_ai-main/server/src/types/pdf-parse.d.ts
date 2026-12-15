declare module "pdf-parse/lib/pdf-parse.js" {
  interface PDFParseResult {
    numpages: number;
    text: string;
  }

  function pdfParse(dataBuffer: Buffer): Promise<PDFParseResult>;

  export = pdfParse;
}
