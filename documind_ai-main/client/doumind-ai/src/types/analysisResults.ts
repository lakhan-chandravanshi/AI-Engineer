export type AnalysisFindingCategory = 'discrepancy' | 'agreement' | 'trend' | 'other'
export type AnalysisFindingSeverity = 'low' | 'medium' | 'high'

export interface AnalysisSource {
  documentId: string
  documentName: string
  extractedValue: string
  sourceExcerpt: string
  provenance: 'extracted_fact'
}

export interface AnalysisFinding {
  title: string
  description: string
  category: AnalysisFindingCategory
  severity: AnalysisFindingSeverity
  provenance: 'ai_generated_interpretation'
  sources: AnalysisSource[]
  confidence?: string | number
  status?: string
}

export interface MissingInformationItem {
  item: string
  provenance: 'ai_generated_interpretation'
}

export interface KeyInformationItem {
  documentId: string
  documentName: string
  text: string
  sourceExcerpt: string
  provenance: 'extracted_fact'
}

export interface AnalysisResultsData {
  summary: string
  summaryProvenance: 'ai_generated_interpretation'
  findings: AnalysisFinding[]
  missingInformation: MissingInformationItem[]
  keyInformation: KeyInformationItem[]
}
