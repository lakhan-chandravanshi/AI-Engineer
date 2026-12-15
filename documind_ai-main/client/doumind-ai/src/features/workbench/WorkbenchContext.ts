import { createContext, useContext } from 'react'
import type { UploadedDocumentMetadata } from '../../types/document'

export interface WorkbenchContextValue {
  uploadedDocuments: UploadedDocumentMetadata[]
  addUploadedDocuments: (documents: UploadedDocumentMetadata[]) => void
}

export const WorkbenchContext = createContext<WorkbenchContextValue | null>(null)

export function useWorkbench(): WorkbenchContextValue {
  const context = useContext(WorkbenchContext)
  if (!context) {
    throw new Error('useWorkbench must be used within a WorkbenchProvider')
  }
  return context
}
