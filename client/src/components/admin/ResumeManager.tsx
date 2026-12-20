import { useState, useEffect } from 'react'
import { FileText, Upload, Trash2, Check, Loader, Download } from 'lucide-react'
import { motion } from 'framer-motion'
import { getResumes, uploadResumeFile, setActiveResume, deleteResumeFile, Resume } from '../../services/resumeService'

interface ResumeManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function ResumeManager({ onUpdate, onToast }: ResumeManagerProps) {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchResumes()
  }, [])

  async function fetchResumes() {
    try {
      const data = await getResumes()
      setResumes(data)
    } catch (err) {
      console.error('Error fetching resumes:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      onToast?.('Only PDF files are allowed', 'error')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      onToast?.('File size must be less than 10MB', 'error')
      return
    }

    setUploading(true)
    try {
      await uploadResumeFile(file)
      onToast?.('Resume uploaded successfully!', 'success')
      await fetchResumes()
      onUpdate()
      e.target.value = '' // Reset file input
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Error uploading resume', 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleSetActive = async (resumeId: number) => {
    try {
      await setActiveResume(resumeId)
      onToast?.('Active resume updated!', 'success')
      await fetchResumes()
      onUpdate()
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Error setting active resume', 'error')
    }
  }

  const handleDeleteResume = async (resumeId: number) => {
    if (!confirm('Are you sure you want to delete this resume?')) return

    try {
      await deleteResumeFile(resumeId)
      onToast?.('Resume deleted successfully!', 'success')
      await fetchResumes()
      onUpdate()
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Error deleting resume', 'error')
    }
  }

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="admin-card p-8 text-center"
      >
        <Loader className="animate-spin mx-auto" size={32} style={{ color: 'var(--teal-500)' }} />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading resumes...</p>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="admin-card p-8"
    >
      <h2 className="font-heading text-2xl font-bold mb-6" style={{ color: 'var(--ink-100)' }}>Resume Management</h2>

      <div className="mb-6">
        <label className="flex items-center gap-2 px-6 py-3 rounded-full transition-colors cursor-pointer w-fit hover:bg-[var(--teal-100)]"
          style={{ background: 'var(--teal-100)', color: 'var(--teal-500)' }}
        >
          {uploading ? (
            <>
              <Loader className="animate-spin" size={18} />
              Uploading...
            </>
          ) : (
            <>
              <Upload size={18} />
              Upload New Resume (PDF, max 10MB)
            </>
          )}
          <input
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
        <p className="text-sm mt-2" style={{ color: 'var(--ink-500)' }}>
          Upload your resume PDF. Files are stored securely in Supabase Storage.
        </p>
      </div>

      {resumes.length === 0 ? (
        <div
          className="border-2 border-dashed rounded-lg p-8 text-center"
          style={{ background: 'var(--bg-panel-2)', borderColor: 'var(--border-strong)' }}
        >
          <FileText className="mx-auto mb-3" size={48} style={{ color: 'var(--ink-700)' }} />
          <p className="font-medium" style={{ color: 'var(--ink-300)' }}>No resumes uploaded yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--ink-500)' }}>Upload your first resume to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--ink-100)' }}>
            Uploaded Resumes ({resumes.length})
          </h3>
          {resumes.map((resume) => (
            <div
              key={resume.id}
              className="flex items-center justify-between p-4 rounded-lg border-2 transition-all"
              style={
                resume.is_active
                  ? { borderColor: 'var(--teal-500)', background: 'var(--teal-100)' }
                  : { borderColor: 'var(--border-line)', background: 'var(--bg-panel-2)' }
              }
            >
              <div className="flex items-center gap-3 flex-1">
                <FileText className="flex-shrink-0" size={24} style={{ color: 'var(--teal-500)' }} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold flex items-center gap-2 truncate" style={{ color: 'var(--ink-100)' }}>
                    {resume.original_name}
                    {resume.is_active && (
                      <span
                        className="text-xs px-2 py-0.5 rounded flex-shrink-0"
                        style={{ background: 'var(--teal-500)', color: 'var(--ink-on-primary)' }}
                      >
                        Active
                      </span>
                    )}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--ink-500)' }}>
                    {(resume.file_size / 1024).toFixed(0)} KB • Uploaded{' '}
                    {new Date(resume.uploaded_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <a
                  href={resume.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="crud-btn muted"
                >
                  View
                </a>
                <a
                  href={resume.public_url}
                  download={resume.original_name}
                  className="crud-btn muted"
                  title="Download resume"
                >
                  <Download size={14} />
                  Download
                </a>
                {!resume.is_active && (
                  <button
                    onClick={() => handleSetActive(resume.id)}
                    className="crud-btn edit"
                  >
                    <Check size={14} />
                    Set Active
                  </button>
                )}
                <button
                  onClick={() => handleDeleteResume(resume.id)}
                  className="crud-btn delete"
                  title="Delete resume"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 pt-6 border-t" style={{ borderColor: 'var(--border-line)' }}>
        <div
          className="border rounded-lg p-4"
          style={{ background: 'var(--color-info-bg)', borderColor: 'var(--color-info-bg)' }}
        >
          <h4 className="font-semibold mb-2 flex items-center gap-2" style={{ color: 'var(--color-info)' }}>
            <FileText size={16} />
            How Resume Management Works
          </h4>
          <ul className="text-sm space-y-1" style={{ color: 'var(--ink-300)' }}>
            <li>• Upload multiple resume versions (max 10MB each)</li>
            <li>• Set one resume as "Active" - this will appear on your portfolio</li>
            <li>• Delete old resumes - removes from database and storage</li>
            <li>• All files are stored securely in Supabase Storage</li>
          </ul>
        </div>
      </div>
    </motion.div>
  )
}
