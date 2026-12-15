import { useState, type ReactNode } from 'react'
import { WorkbenchContext } from './WorkbenchContext'
import type { WorkbenchContextValue } from './WorkbenchContext'
import type { UploadedDocumentMetadata } from '../../types/document'

interface WorkbenchProviderProps {
  children: ReactNode
}

export function WorkbenchProvider({ children }: WorkbenchProviderProps) {
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocumentMetadata[]>([])

  function addUploadedDocuments(documents: UploadedDocumentMetadata[]) {
    setUploadedDocuments((currentDocuments) => {
      const currentIds = new Set(currentDocuments.map((document) => document.id))
      return [
        ...currentDocuments,
        ...documents.filter((document) => !currentIds.has(document.id)),
      ]
    })
  }

  const contextValue: WorkbenchContextValue = { uploadedDocuments, addUploadedDocuments }

  return (
    <WorkbenchContext.Provider value={contextValue}>
      {children}
    </WorkbenchContext.Provider>
  )
}
