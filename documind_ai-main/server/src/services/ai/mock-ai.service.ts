import type { AIService } from "./ai-service.js";
import type { PerDocumentAnalysis } from "./analysis.schemas.js";

const getFacts = (text: string): PerDocumentAnalysis["facts"] => {
  const facts: PerDocumentAnalysis["facts"] = [];
  const seen = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (line.length === 0) {
      continue;
    }

    const quotedPairPattern = /"([^"\r\n]{1,100})"\s*:\s*"([^"\r\n]{1,500})"/g;
    let match: RegExpExecArray | null;
    let foundQuotedPair = false;

    while ((match = quotedPairPattern.exec(line)) !== null) {
      const label = match[1]?.trim();
      const extractedValue = match[2]?.trim();

      if (label && extractedValue) {
        const key = `${label.toLowerCase()}\u0000${extractedValue.toLowerCase()}`;

        if (!seen.has(key)) {
          facts.push({ label, extractedValue, sourceExcerpt: line.slice(0, 1000) });
          seen.add(key);
        }
      }

      foundQuotedPair = true;
    }

    if (foundQuotedPair || /^(headers?|row\s+\d+)\s*:/i.test(line)) {
      continue;
    }

    const keyValueMatch = /^\s*([^:=\t]{1,80})\s*[:=]\s*(.{1,500})\s*$/.exec(line);
    const label = keyValueMatch?.[1]?.trim();
    const extractedValue = keyValueMatch?.[2]?.trim();

    if (label && extractedValue) {
      const key = `${label.toLowerCase()}\u0000${extractedValue.toLowerCase()}`;

      if (!seen.has(key)) {
        facts.push({ label, extractedValue, sourceExcerpt: line.slice(0, 1000) });
        seen.add(key);
      }
    }
  }

  return facts;
};

const getKeyInformation = (text: string): PerDocumentAnalysis["keyInformation"] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 3)
    .map((line) => {
      const excerpt = line.slice(0, 500);
      return { text: excerpt, sourceExcerpt: excerpt };
    });

export class MockAIService implements AIService {
  async analyzeDocument({
    document,
  }: Parameters<AIService["analyzeDocument"]>[0]): Promise<unknown> {
    return {
      documentId: document.id,
      documentName: document.originalName,
      facts: getFacts(document.extractedText),
      keyInformation: getKeyInformation(document.extractedText),
    };
  }

  async compareDocuments({
    documents,
  }: Parameters<AIService["compareDocuments"]>[0]): Promise<unknown> {
    const factGroups = new Map<
      string,
      {
        label: string;
        sources: Array<{
          documentId: string;
          documentName: string;
          extractedValue: string;
          sourceExcerpt: string;
        }>;
      }
    >();

    for (const document of documents) {
      for (const fact of document.facts) {
        const key = fact.label.trim().toLowerCase();
        const group = factGroups.get(key) ?? { label: fact.label, sources: [] };
        group.sources.push({
          documentId: document.documentId,
          documentName: document.documentName,
          extractedValue: fact.extractedValue,
          sourceExcerpt: fact.sourceExcerpt,
        });
        factGroups.set(key, group);
      }
    }

    const findings = [...factGroups.values()]
      .filter((group) => {
        const documentIds = new Set(group.sources.map((source) => source.documentId));
        const values = new Set(
          group.sources.map((source) => source.extractedValue.trim().toLowerCase()),
        );

        return documentIds.size > 1 && values.size > 1;
      })
      .map((group) => ({
        title: `${group.label} mismatch`,
        description: `The documents report different extracted values for ${group.label}.`,
        category: "discrepancy" as const,
        severity: /revenue|amount|total|balance|cost|price/i.test(group.label)
          ? ("high" as const)
          : ("medium" as const),
        sources: group.sources,
      }));

    const summary =
      findings.length === 0
        ? `Analyzed ${documents.length} documents independently; no explicit cross-document value discrepancies were found.`
        : `Analyzed ${documents.length} documents independently and found ${findings.length} potential ${findings.length === 1 ? "discrepancy" : "discrepancies"}.`;

    return {
      summary,
      findings,
      missingInformation: [],
    };
  }
}
