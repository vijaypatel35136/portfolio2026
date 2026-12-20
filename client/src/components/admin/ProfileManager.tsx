import { useState, useEffect } from 'react'
import { Save, Loader, Upload, Trash2, Check, FileText } from 'lucide-react'
import { motion } from 'framer-motion'
import { getProfile, updateProfile } from '../../services/profileService'
import { getResumes, uploadResumeFile, setActiveResume, deleteResumeFile, Resume } from '../../services/resumeService'

interface ProfileForm {
  name: string
  tagline_roles: string[]
  summary: string
  email: string
  phone: string
  linkedin: string
  github: string
  location: string
}


interface ProfileManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function ProfileManager({ onUpdate, onToast }: ProfileManagerProps) {
  const [profile, setProfile] = useState<ProfileForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [resumes, setResumes] = useState<Resume[]>([])
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    fetchProfile()
    fetchResumes()
  }, [])

  async function fetchProfile() {
    try {
      const data = await getProfile()
      if (data) {
        setProfile({
          name: data.name || '',
          tagline_roles: data.tagline_roles || [],
          summary: data.summary || '',
          email: data.email || '',
          phone: data.phone || '',
          linkedin: data.linkedin || '',
          github: data.github || '',
          location: data.location || '',
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function fetchResumes() {
    try {
      const data = await getResumes()
      setResumes(data)
    } catch (err) {
      console.error('Error fetching resumes:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return

    // Validate required fields
    if (!profile.name || profile.name.trim() === '') {
      onToast?.('Name is required', 'error')
      return
    }

    setSaving(true)
    try {
      await updateProfile({
        name: profile.name.trim(),
        tagline_roles: profile.tagline_roles,
        summary: profile.summary,
        email: profile.email,
        phone: profile.phone,
        linkedin: profile.linkedin,
        github: profile.github,
        location: profile.location,
      })
      await fetchProfile()
      onToast?.('Profile updated successfully!', 'success')
      onUpdate()
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Error updating profile', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      await fetchProfile()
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
      await fetchProfile()
      onUpdate()
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Error deleting resume', 'error')
    }
  }

  const handleRoleChange = (index: number, value: string) => {
    if (!profile) return
    const newRoles = [...profile.tagline_roles]
    newRoles[index] = value
    setProfile({ ...profile, tagline_roles: newRoles })
  }

  const addRole = () => {
    if (!profile) return
    setProfile({ ...profile, tagline_roles: [...profile.tagline_roles, ''] })
  }

  const removeRole = (index: number) => {
    if (!profile) return
    setProfile({ ...profile, tagline_roles: profile.tagline_roles.filter((_, i) => i !== index) })
  }

  if (loading) {
    return (
      <div className="admin-card p-8 text-center">
        <div
          className="w-16 h-16 border-4 rounded-full animate-spin mx-auto"
          style={{ borderColor: 'var(--teal-500)', borderTopColor: 'transparent' }}
        />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading profile...</p>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="admin-card p-8 text-center">
        <p style={{ color: 'var(--color-error)' }}>Failed to load profile</p>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="admin-card p-8"
    >
      <h2 className="font-heading text-2xl font-bold mb-6" style={{ color: 'var(--ink-100)' }}>Edit Profile</h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="admin-label">Full Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className="admin-input"
              required
            />
          </div>
          <div>
            <label className="admin-label">Location</label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              className="admin-input"
            />
          </div>
        </div>

        <div>
          <label className="admin-label">Tagline Roles</label>
          <div className="space-y-2">
            {profile.tagline_roles.map((role, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="text"
                  value={role}
                  onChange={(e) => handleRoleChange(index, e.target.value)}
                  className="admin-input flex-1"
                  placeholder="e.g., Shopify Developer"
                />
                <button
                  type="button"
                  onClick={() => removeRole(index)}
                  className="crud-btn delete"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addRole}
              className="crud-btn edit"
            >
              + Add Role
            </button>
          </div>
        </div>

        <div>
          <label className="admin-label">Summary / Bio</label>
          <textarea
            value={profile.summary}
            onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
            rows={4}
            className="admin-input"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="admin-label">Email</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="admin-input"
            />
          </div>
          <div>
            <label className="admin-label">Phone</label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="admin-input"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="admin-label">LinkedIn URL</label>
            <input
              type="url"
              value={profile.linkedin}
              onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })}
              className="admin-input"
            />
          </div>
          <div>
            <label className="admin-label">GitHub / Portfolio URL</label>
            <input
              type="url"
              value={profile.github}
              onChange={(e) => setProfile({ ...profile, github: e.target.value })}
              className="admin-input"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary flex items-center gap-2 px-6 py-3"
          >
            {saving ? (
              <>
                <Loader className="animate-spin" size={18} />
                Saving...
              </>
            ) : (
              <>
                <Save size={18} />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  )
}
