import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Save, X, GraduationCap } from 'lucide-react'
import { motion } from 'framer-motion'
import { getEducation, createEducation, updateEducation, deleteEducation } from '../../services/educationService'
import ConfirmationModal from './ConfirmationModal'

interface Education {
  id: number
  degree: string
  institution: string
  location: string
  start_date: string
  end_date: string | null
  gpa: string | null
  description?: string
}

interface EducationManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function EducationManager({ onUpdate, onToast }: EducationManagerProps) {
  const [educations, setEducations] = useState<Education[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    degree: '',
    institution: '',
    location: '',
    start_date: '',
    end_date: '',
    gpa: '',
    description: '',
  })
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    fetchEducations()
  }, [])

  async function fetchEducations() {
    try {
      const data = await getEducation()
      setEducations(
        data.map((edu) => ({
          id: edu.id!,
          degree: edu.degree,
          institution: edu.institution,
          location: edu.location || '',
          start_date: edu.start_date,
          end_date: edu.end_date || null,
          gpa: edu.gpa || null,
          description: edu.description || undefined,
        })),
      )
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await createEducation({
        ...formData,
        end_date: formData.end_date || null,
        gpa: formData.gpa || null,
        description: formData.description || undefined,
      })
      setFormData({ degree: '', institution: '', location: '', start_date: '', end_date: '', gpa: '', description: '' })
      setShowAddForm(false)
      await fetchEducations()
      onUpdate()
      onToast?.('Education added successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to add education', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: number) => {
    setSaving(true)
    const edu = educations.find((e) => e.id === id)
    if (!edu) { setSaving(false); return }
    try {
      await updateEducation(id, { ...edu })
      await fetchEducations()
      onUpdate()
      setEditingId(null)
      onToast?.('Education updated successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to update education', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (deleteId === null) return
    setSaving(true)
    try {
      await deleteEducation(deleteId)
      await fetchEducations()
      onUpdate()
      setDeleteId(null)
      onToast?.('Education deleted successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to delete education', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="admin-card p-8 text-center">
        <div
          className="w-16 h-16 border-4 rounded-full animate-spin mx-auto"
          style={{ borderColor: 'var(--teal-500)', borderTopColor: 'transparent' }}
        />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading education...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={deleteId !== null}
        title="Delete Education"
        message="Are you sure you want to delete this education entry? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex justify-between items-center">
        <h2 className="font-heading text-2xl font-bold" style={{ color: 'var(--ink-100)' }}>Education Manager</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="btn-primary flex items-center gap-2 px-5 py-2.5"
        >
          <Plus size={18} />
          Add Education
        </button>
      </div>

      {showAddForm && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-card p-6"
        >
          <h3 className="font-heading text-lg font-semibold mb-4" style={{ color: 'var(--ink-100)' }}>Add New Education</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Degree</label>
                <input
                  type="text"
                  value={formData.degree}
                  onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
                  placeholder="e.g., Bachelor of Computer Science"
                  className="admin-input"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Institution</label>
                <input
                  type="text"
                  value={formData.institution}
                  onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                  placeholder="e.g., University of Technology"
                  className="admin-input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="admin-label">Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="e.g., Ahmedabad, Gujarat"
                className="admin-input"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Start Date</label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="admin-input"
                  required
                />
              </div>
              <div>
                <label className="admin-label">End Date</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="admin-input"
                  required
                />
              </div>
            </div>
            <div>
              <label className="admin-label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                placeholder="Describe your studies, achievements, etc."
                className="admin-input"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="btn-ghost px-5 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-5 py-2"
              >
                {saving ? 'Saving...' : 'Add Education'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div className="space-y-4">
        {educations.map((edu) => (
          <div key={edu.id} className="admin-card p-6">
            {editingId === edu.id ? (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, degree: e.target.value } : item))}
                    className="admin-input text-sm"
                    placeholder="Degree"
                  />
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, institution: e.target.value } : item))}
                    className="admin-input text-sm"
                    placeholder="Institution"
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    value={edu.location}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, location: e.target.value } : item))}
                    className="admin-input text-sm"
                    placeholder="Location"
                  />
                  <input
                    type="date"
                    value={edu.start_date}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, start_date: e.target.value } : item))}
                    className="admin-input text-sm"
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <input
                    type="date"
                    value={edu.end_date || ''}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, end_date: e.target.value || null } : item))}
                    className="admin-input text-sm"
                  />
                  <textarea
                    value={edu.description || ''}
                    onChange={(e) => setEducations(educations.map((item) => item.id === edu.id ? { ...item, description: e.target.value } : item))}
                    rows={2}
                    className="admin-input text-sm"
                    placeholder="Description"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => handleUpdate(edu.id)}
                    disabled={saving}
                    className="crud-btn save"
                  >
                    <Save size={18} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="crud-btn muted"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4">
                    <div
                      className="p-3 rounded-lg"
                      style={{ background: 'var(--teal-100)', color: 'var(--teal-500)' }}
                    >
                      <GraduationCap size={24} />
                    </div>
                    <div>
                      <h3 className="font-heading text-lg font-bold" style={{ color: 'var(--ink-100)' }}>{edu.degree}</h3>
                      <p className="font-semibold" style={{ color: 'var(--teal-500)' }}>{edu.institution}</p>
                      <p className="text-sm" style={{ color: 'var(--ink-500)' }}>{edu.location}</p>
                      <p className="text-sm mt-1" style={{ color: 'var(--ink-700)' }}>
                        {edu.start_date} – {edu.end_date || 'Present'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingId(edu.id)}
                      className="crud-btn edit"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => setDeleteId(edu.id)}
                      className="crud-btn delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
                {edu.description && (
                  <div className="pl-16">
                    <p className="text-sm" style={{ color: 'var(--ink-300)' }}>{edu.description}</p>
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
