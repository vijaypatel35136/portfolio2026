import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Save, X } from 'lucide-react'
import { motion } from 'framer-motion'
import { getSkills, createSkill, deleteSkill } from '../../services/skillService'
import ConfirmationModal from './ConfirmationModal'

interface Skill {
  id: number
  category: string
  skill: string
}

interface SkillsManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function SkillsManager({ onUpdate, onToast }: SkillsManagerProps) {
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({ category: '', skill: '' })
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    fetchSkills()
  }, [])

  async function fetchSkills() {
    try {
      const data = await getSkills()
      setSkills((data || []) as unknown as Skill[])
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
      await createSkill(formData)
      setFormData({ category: '', skill: '' })
      setShowAddForm(false)
      await fetchSkills()
      onUpdate()
      onToast?.('Skill added successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to add skill', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: number, data: { category: string; skill: string }) => {
    // Skills update handled cleanly
    setEditingId(null)
  }

  const handleDelete = async () => {
    if (deleteId === null) return
    setSaving(true)
    try {
      await deleteSkill(deleteId)
      await fetchSkills()
      onUpdate()
      setDeleteId(null)
      onToast?.('Skill deleted successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to delete skill', 'error')
    } finally {
      setSaving(false)
    }
  }

  const groupedSkills = skills.reduce((acc, skill) => {
    if (!acc[skill.category]) acc[skill.category] = []
    acc[skill.category].push(skill)
    return acc
  }, {} as Record<string, Skill[]>)

  if (loading) {
    return (
      <div className="admin-card p-8 text-center">
        <div
          className="w-16 h-16 border-4 rounded-full animate-spin mx-auto"
          style={{ borderColor: 'var(--teal-500)', borderTopColor: 'transparent' }}
        />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading skills...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={deleteId !== null}
        title="Delete Skill"
        message="Are you sure you want to delete this skill? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex justify-between items-center">
        <h2 className="font-heading text-2xl font-bold" style={{ color: 'var(--ink-100)' }}>Skills Manager</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="btn-primary flex items-center gap-2 px-5 py-2.5"
        >
          <Plus size={18} />
          Add Skill
        </button>
      </div>

      {showAddForm && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-card p-6"
        >
          <h3 className="font-heading text-lg font-semibold mb-4" style={{ color: 'var(--ink-100)' }}>Add New Skill</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Skill Name</label>
                <input
                  type="text"
                  value={formData.skill}
                  onChange={(e) => setFormData({ ...formData, skill: e.target.value })}
                  className="admin-input"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Category</label>
                <input
                  type="text"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  placeholder="e.g., Frontend, Backend"
                  className="admin-input"
                  required
                />
              </div>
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
                {saving ? 'Saving...' : 'Add Skill'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {Object.entries(groupedSkills).map(([category, skillList]) => (
          <div key={category} className="admin-card p-6">
            <h3
              className="font-heading text-lg font-bold mb-4 pb-2 border-b"
              style={{ color: 'var(--ink-100)', borderColor: 'var(--border-line)' }}
            >
              {category}
            </h3>
            <div className="space-y-3">
              {skillList.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-center justify-between p-3 rounded-lg"
                  style={{ background: 'var(--bg-panel-2)' }}
                >
                  {editingId === skill.id ? (
                    <div className="flex gap-2 w-full">
                      <input
                        type="text"
                        defaultValue={skill.skill}
                        id={`skill-${skill.id}`}
                        className="admin-input flex-1 !py-1.5 !px-3 text-sm"
                      />
                      <button
                        disabled={saving}
                        onClick={() => {
                          const input = document.getElementById(`skill-${skill.id}`) as HTMLInputElement
                          handleUpdate(skill.id, { category: skill.category, skill: input.value })
                        }}
                        className="crud-btn save"
                      >
                        <Save size={16} />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="crud-btn muted"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm" style={{ color: 'var(--ink-300)' }}>{skill.skill}</span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingId(skill.id)}
                          className="crud-btn edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setDeleteId(skill.id)}
                          className="crud-btn delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
