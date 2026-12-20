import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, Save, X, ExternalLink, Star, Upload, Image as ImageIcon, ChevronDown, ChevronUp } from 'lucide-react'
import { motion } from 'framer-motion'
import { getProjects, createProject, updateProject, deleteProject } from '../../services/projectService'
import { uploadImages } from '../../services/storageService'
import { getCategories, createCategory, updateCategory, deleteCategory, ProjectCategory } from '../../services/categoryService'
import ConfirmationModal from './ConfirmationModal'

interface Project {
  id: number
  name: string
  url: string
  description: string
  tech_stack: string   // comma-separated string for the form input
  category: string
  is_featured: boolean
  images: string      // comma-separated image URLs
  imageFiles?: File[] // uploaded image files
}

interface ProjectsManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function ProjectsManager({ onUpdate, onToast }: ProjectsManagerProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<ProjectCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [showCategoryManager, setShowCategoryManager] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    description: '',
    tech_stack: '',
    category: 'Shopify',
    is_featured: false,
    images: '',
    imageFiles: [] as File[],
  })
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [editImagePreviews, setEditImagePreviews] = useState<Record<number, string[]>>({})
  const [newCategoryName, setNewCategoryName] = useState('')
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [editingCategoryName, setEditingCategoryName] = useState('')
  const [deleteCategoryId, setDeleteCategoryId] = useState<number | null>(null)

  // Update default category when categories load
  useEffect(() => {
    if (categories.length > 0) {
      setFormData(prev => ({ ...prev, category: categories[0].name }))
    }
  }, [categories])

  useEffect(() => {
    fetchProjects()
    fetchCategories()
  }, [])

  async function fetchProjects() {
    try {
      const data = await getProjects()
      setProjects(
        data.map((p) => ({
          id: p.id!,
          name: p.name,
          url: p.url || '',
          description: p.description || '',
          tech_stack: Array.isArray(p.tech_stack)
            ? p.tech_stack.join(', ')
            : String(p.tech_stack || ''),
          category: p.category || 'Shopify',
          is_featured: p.is_featured || false,
          images: Array.isArray((p as any).images)
            ? (p as any).images.join(', ')
            : String((p as any).images || ''),
          imageFiles: [],
        })),
      )
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function fetchCategories() {
    try {
      const data = await getCategories()
      setCategories(data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      // Upload files to Supabase Storage
      let uploadedImages: string[] = []
      if (formData.imageFiles.length > 0) {
        onToast?.('Uploading images...', 'success')
        uploadedImages = await uploadImages(formData.imageFiles)
      }

      // Combine uploaded images and URL inputs
      const urlImages = formData.images.split(',').map((s) => s.trim()).filter(Boolean)
      const allImages = [...uploadedImages, ...urlImages]

      await createProject({
        name: formData.name,
        url: formData.url,
        description: formData.description,
        tech_stack: formData.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
        category: formData.category,
        is_featured: formData.is_featured,
        image_url: allImages.length > 0 ? allImages[0] : '',
        images: allImages,
        github_url: '',
      })
      const defaultCategory = categories.length > 0 ? categories[0].name : 'Shopify'
      setFormData({ name: '', url: '', description: '', tech_stack: '', category: defaultCategory, is_featured: false, images: '', imageFiles: [] })
      setImagePreviews([])
      setShowAddForm(false)
      await fetchProjects()
      onUpdate()
      onToast?.('Project added successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to add project', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (id: number) => {
    setSaving(true)
    const project = projects.find((p) => p.id === id)
    if (!project) { setSaving(false); return }
    try {
      // Upload files to Supabase Storage
      let uploadedImages: string[] = []
      if (project.imageFiles && project.imageFiles.length > 0) {
        onToast?.('Uploading images to Supabase Storage...', 'success')
        uploadedImages = await uploadImages(project.imageFiles, id)
      }

      // Combine uploaded images and URL inputs
      const urlImages = project.images.split(',').map((s) => s.trim()).filter(Boolean)
      const allImages = [...uploadedImages, ...urlImages]

      await updateProject(id, {
        name: project.name,
        url: project.url,
        description: project.description,
        tech_stack: project.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
        category: project.category,
        is_featured: project.is_featured,
        image_url: allImages.length > 0 ? allImages[0] : '',
        images: allImages,
      })
      await fetchProjects()
      onUpdate()
      setEditingId(null)
      // Clear imageFiles and previews after successful update
      setProjects(projects.map((p) => p.id === id ? { ...p, imageFiles: [] } : p))
      setEditImagePreviews(prev => ({ ...prev, [id]: [] }))
      onToast?.('Project updated successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to update project', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (deleteId === null) return
    setSaving(true)
    try {
      await deleteProject(deleteId)
      await fetchProjects()
      onUpdate()
      setDeleteId(null)
      onToast?.('Project deleted successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to delete project', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleFeatured = async (id: number, currentStatus: boolean) => {
    const project = projects.find((p) => p.id === id)
    if (!project) return
    try {
      await updateProject(id, {
        name: project.name,
        url: project.url,
        description: project.description,
        tech_stack: project.tech_stack.split(',').map((s) => s.trim()).filter(Boolean),
        category: project.category,
        is_featured: !currentStatus,
      })
      await fetchProjects()
      onUpdate()
    } catch (err) {
      onToast?.('Failed to toggle featured status', 'error')
    }
  }

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      onToast?.('Please enter a category name', 'error')
      return
    }
    try {
      const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.display_order)) : -1
      await createCategory(newCategoryName.trim(), maxOrder + 1)
      setNewCategoryName('')
      await fetchCategories()
      onToast?.('Category added successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to add category', 'error')
    }
  }

  const handleUpdateCategory = async (id: number) => {
    if (!editingCategoryName.trim()) {
      onToast?.('Please enter a category name', 'error')
      return
    }
    const category = categories.find(c => c.id === id)
    if (!category) return
    try {
      await updateCategory(id, editingCategoryName.trim(), category.display_order)
      setEditingCategoryId(null)
      setEditingCategoryName('')
      await fetchCategories()
      onToast?.('Category updated successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to update category', 'error')
    }
  }

  const handleDeleteCategory = async () => {
    if (deleteCategoryId === null) return
    try {
      await deleteCategory(deleteCategoryId)
      setDeleteCategoryId(null)
      await fetchCategories()
      onToast?.('Category deleted successfully!', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to delete category', 'error')
    }
  }

  const moveCategory = async (id: number, direction: 'up' | 'down') => {
    const currentIndex = categories.findIndex(c => c.id === id)
    if (currentIndex === -1) return

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (newIndex < 0 || newIndex >= categories.length) return

    const currentCategory = categories[currentIndex]
    const targetCategory = categories[newIndex]

    try {
      await updateCategory(currentCategory.id, currentCategory.name, targetCategory.display_order)
      await updateCategory(targetCategory.id, targetCategory.name, currentCategory.display_order)
      await fetchCategories()
      onToast?.('Category order updated!', 'success')
    } catch (err) {
      onToast?.('Failed to update category order', 'error')
    }
  }

  // Handle file selection for add form
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const maxSize = 5 * 1024 * 1024 // 5MB limit per file

    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        onToast?.(`File ${file.name} is too large (max 5MB)`, 'error')
        return false
      }
      if (!file.type.startsWith('image/')) {
        onToast?.(`File ${file.name} is not an image`, 'error')
        return false
      }
      return true
    })

    if (validFiles.length > 0) {
      setFormData({ ...formData, imageFiles: [...formData.imageFiles, ...validFiles] })

      // Create previews
      validFiles.forEach(file => {
        const reader = new FileReader()
        reader.onloadend = () => {
          setImagePreviews(prev => [...prev, reader.result as string])
        }
        reader.readAsDataURL(file)
      })
    }
  }

  // Handle file selection for edit mode
  const handleEditImageUpload = (projectId: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const maxSize = 5 * 1024 * 1024

    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        onToast?.(`File ${file.name} is too large (max 5MB)`, 'error')
        return false
      }
      if (!file.type.startsWith('image/')) {
        onToast?.(`File ${file.name} is not an image`, 'error')
        return false
      }
      return true
    })

    if (validFiles.length > 0) {
      setProjects(projects.map((p) => p.id === projectId ? { ...p, imageFiles: [...(p.imageFiles || []), ...validFiles] } : p))

      // Create previews for edit mode
      validFiles.forEach(file => {
        const reader = new FileReader()
        reader.onloadend = () => {
          setEditImagePreviews(prev => ({
            ...prev,
            [projectId]: [...(prev[projectId] || []), reader.result as string]
          }))
        }
        reader.readAsDataURL(file)
      })
    }
  }

  // Remove image from list
  const removeImage = (index: number) => {
    const newFiles = formData.imageFiles.filter((_, i) => i !== index)
    const newPreviews = imagePreviews.filter((_, i) => i !== index)
    setFormData({ ...formData, imageFiles: newFiles })
    setImagePreviews(newPreviews)
  }

  // Remove image from edit mode
  const removeEditImage = (projectId: number, index: number) => {
    const project = projects.find(p => p.id === projectId)
    if (!project) return

    const newFiles = (project.imageFiles || []).filter((_, i) => i !== index)
    const newPreviews = (editImagePreviews[projectId] || []).filter((_, i) => i !== index)

    setProjects(projects.map((p) => p.id === projectId ? { ...p, imageFiles: newFiles } : p))
    setEditImagePreviews(prev => ({
      ...prev,
      [projectId]: newPreviews
    }))
  }

  // Clear all images
  const clearImages = () => {
    setFormData({ ...formData, imageFiles: [], images: '' })
    setImagePreviews([])
  }

  if (loading) {
    return (
      <div className="admin-card p-8 text-center">
        <div
          className="w-16 h-16 border-4 rounded-full animate-spin mx-auto"
          style={{ borderColor: 'var(--teal-500)', borderTopColor: 'transparent' }}
        />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading projects...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={deleteId !== null}
        title="Delete Project"
        message="Are you sure you want to delete this project? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="font-heading text-2xl font-bold" style={{ color: 'var(--ink-100)' }}>Projects Manager</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowCategoryManager(!showCategoryManager)}
            className="btn-ghost flex items-center gap-2 px-4 py-2"
          >
            <Edit2 size={18} />
            Manage Categories
          </button>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="btn-primary flex items-center gap-2 px-5 py-2.5"
          >
            <Plus size={18} />
            Add Project
          </button>
        </div>
      </div>

      {/* Category Manager */}
      {showCategoryManager && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-card p-6"
        >
          <h3 className="font-heading text-lg font-semibold mb-4" style={{ color: 'var(--ink-100)' }}>Manage Categories</h3>

          <ConfirmationModal
            isOpen={deleteCategoryId !== null}
            title="Delete Category"
            message="Are you sure you want to delete this category? Projects in this category will need to be reassigned."
            onConfirm={handleDeleteCategory}
            onCancel={() => setDeleteCategoryId(null)}
          />

          {/* Add New Category */}
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name"
              className="admin-input flex-1"
            />
            <button
              onClick={handleAddCategory}
              className="btn-primary px-5 py-2"
            >
              Add
            </button>
          </div>

          {/* Category List */}
          <div className="space-y-2">
            {categories.map((category, index) => (
              <div
                key={category.id}
                className="flex items-center gap-2 p-3 rounded-lg border"
                style={{ background: 'var(--bg-panel-2)', borderColor: 'var(--border-line)' }}
              >
                <span className="text-sm font-medium" style={{ color: 'var(--ink-500)' }}>{index + 1}.</span>

                {editingCategoryId === category.id ? (
                  <input
                    type="text"
                    value={editingCategoryName}
                    onChange={(e) => setEditingCategoryName(e.target.value)}
                    className="admin-input flex-1 !py-1 !px-3 text-sm"
                  />
                ) : (
                  <span className="flex-1 text-sm" style={{ color: 'var(--ink-100)' }}>{category.name}</span>
                )}

                <div className="flex gap-1">
                  {index > 0 && (
                    <button
                      onClick={() => moveCategory(category.id, 'up')}
                      className="crud-btn muted !p-1.5"
                      title="Move up"
                    >
                      <ChevronUp size={16} />
                    </button>
                  )}
                  {index < categories.length - 1 && (
                    <button
                      onClick={() => moveCategory(category.id, 'down')}
                      className="crud-btn muted !p-1.5"
                      title="Move down"
                    >
                      <ChevronDown size={16} />
                    </button>
                  )}
                  {editingCategoryId === category.id ? (
                    <>
                      <button
                        onClick={() => handleUpdateCategory(category.id)}
                        className="crud-btn save !p-1.5"
                        title="Save"
                      >
                        <Save size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingCategoryId(null)
                          setEditingCategoryName('')
                        }}
                        className="crud-btn muted !p-1.5"
                        title="Cancel"
                      >
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingCategoryId(category.id)
                          setEditingCategoryName(category.name)
                        }}
                        className="crud-btn edit !p-1.5"
                        title="Edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteCategoryId(category.id)}
                        className="crud-btn delete !p-1.5"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Add Form */}
      {showAddForm && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="admin-card p-6"
        >
          <h3 className="font-heading text-lg font-semibold mb-4" style={{ color: 'var(--ink-100)' }}>Add New Project</h3>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Project Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="admin-input"
                  required
                />
              </div>
              <div>
                <label className="admin-label">Project URL (optional)</label>
                <input
                  type="url"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://..."
                  className="admin-input"
                />
              </div>
            </div>
            <div>
              <label className="admin-label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="admin-input"
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="admin-label">Tech Stack (comma separated)</label>
                <input
                  type="text"
                  value={formData.tech_stack}
                  onChange={(e) => setFormData({ ...formData, tech_stack: e.target.value })}
                  placeholder="Shopify Liquid, CSS, JavaScript"
                  className="admin-input"
                />
              </div>
              <div>
                <label className="admin-label">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="admin-input"
                >
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))
                  ) : (
                    <option value="Shopify">Shopify</option>
                  )}
                </select>
              </div>
            </div>
            <div>
              <label className="admin-label">Upload Images</label>
              <div
                className="border-2 border-dashed rounded-lg p-6 text-center transition-colors hover:border-[var(--teal-500)]"
                style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-panel-2)' }}
              >
                <input
                  type="file"
                  id="imageUpload"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <label
                  htmlFor="imageUpload"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload size={32} style={{ color: 'var(--teal-500)' }} />
                  <p className="text-sm" style={{ color: 'var(--ink-300)' }}>
                    Click to upload images
                  </p>
                  <p className="text-xs" style={{ color: 'var(--ink-500)' }}>
                    PNG, JPG, GIF up to 5MB each
                  </p>
                </label>
              </div>

              {/* Image Previews */}
              {imagePreviews.length > 0 && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium" style={{ color: 'var(--ink-300)' }}>
                      Uploaded Images ({imagePreviews.length})
                    </p>
                    <button
                      type="button"
                      onClick={clearImages}
                      className="text-xs px-2 py-1 rounded transition-colors hover:bg-[var(--color-error-bg)]"
                      style={{ color: 'var(--color-error)' }}
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={preview}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-20 object-cover rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="admin-label">Image URLs (comma separated - optional)</label>
              <input
                type="text"
                value={formData.images}
                onChange={(e) => setFormData({ ...formData, images: e.target.value })}
                placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                className="admin-input"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--ink-500)' }}>
                Add multiple image URLs separated by commas. Multiple images will show as a slider.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_featured_add"
                checked={formData.is_featured}
                onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                className="w-4 h-4 rounded"
                style={{ accentColor: 'var(--teal-500)' }}
              />
              <label htmlFor="is_featured_add" className="text-sm" style={{ color: 'var(--ink-300)' }}>Featured Project</label>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false)
                  const defaultCategory = categories.length > 0 ? categories[0].name : 'Shopify'
                  setFormData({ name: '', url: '', description: '', tech_stack: '', category: defaultCategory, is_featured: false, images: '', imageFiles: [] })
                  setImagePreviews([])
                }}
                className="btn-ghost px-5 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary px-5 py-2"
              >
                {saving ? 'Saving...' : 'Add Project'}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="admin-card p-12 text-center">
          <p className="text-sm" style={{ color: 'var(--ink-500)' }}>No projects yet. Click "Add Project" to get started.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <div key={project.id} className="admin-card p-6 relative">
              {project.is_featured && (
                <div className="absolute top-4 right-4">
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                </div>
              )}

              {editingId === project.id ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={project.name}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, name: e.target.value } : p))}
                    placeholder="Project name"
                    className="admin-input text-sm"
                  />
                  <input
                    type="url"
                    value={project.url}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, url: e.target.value } : p))}
                    placeholder="https://..."
                    className="admin-input text-sm"
                  />
                  <textarea
                    value={project.description}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, description: e.target.value } : p))}
                    rows={2}
                    className="admin-input text-sm"
                  />
                  <input
                    type="text"
                    value={project.tech_stack}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, tech_stack: e.target.value } : p))}
                    placeholder="React, TypeScript, ..."
                    className="admin-input text-sm"
                  />
                  <select
                    value={project.category}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, category: e.target.value } : p))}
                    className="admin-input text-sm"
                  >
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))
                    ) : (
                      <option value="Shopify">Shopify</option>
                    )}
                  </select>
                  <input
                    type="text"
                    value={project.images}
                    onChange={(e) => setProjects(projects.map((p) => p.id === project.id ? { ...p, images: e.target.value } : p))}
                    placeholder="Image URLs (comma separated)"
                    className="admin-input text-sm"
                  />
                  {/* Show existing images */}
                  {project.images && (
                    <div className="grid grid-cols-4 gap-2 mt-2">
                      {project.images.split(',').map((img, i) => (
                        <img
                          key={i}
                          src={img.trim()}
                          alt={`Project ${i + 1}`}
                          className="w-full h-16 object-cover rounded"
                        />
                      ))}
                    </div>
                  )}
                  <div
                    className="border-2 border-dashed rounded-lg p-4 text-center transition-colors hover:border-[var(--teal-500)]"
                    style={{ borderColor: 'var(--border-strong)', background: 'var(--bg-panel-2)' }}
                  >
                    <input
                      type="file"
                      id={`imageUpload-${project.id}`}
                      multiple
                      accept="image/*"
                      onChange={(e) => handleEditImageUpload(project.id, e)}
                      className="hidden"
                    />
                    <label
                      htmlFor={`imageUpload-${project.id}`}
                      className="cursor-pointer flex flex-col items-center gap-1"
                    >
                      <Upload size={20} style={{ color: 'var(--teal-500)' }} />
                      <p className="text-xs" style={{ color: 'var(--ink-300)' }}>
                        Upload more images
                      </p>
                      {(project.imageFiles || []).length > 0 && (
                        <p className="text-xs font-semibold" style={{ color: 'var(--teal-500)' }}>
                          {(project.imageFiles || []).length} new image{(project.imageFiles || []).length > 1 ? 's' : ''} ready to upload
                        </p>
                      )}
                    </label>

                    {/* Show new image previews for edit mode */}
                    {(editImagePreviews[project.id] || []).length > 0 && (
                      <div className="mt-3 grid grid-cols-4 gap-2">
                        {(editImagePreviews[project.id] || []).map((preview, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={preview}
                              alt={`New preview ${index + 1}`}
                              className="w-full h-16 object-cover rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => removeEditImage(project.id, index)}
                              className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleUpdate(project.id)}
                      disabled={saving}
                      className="crud-btn save"
                    >
                      <Save size={16} />
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null)
                        setEditImagePreviews(prev => ({ ...prev, [project.id]: [] }))
                        setProjects(projects.map((p) => p.id === project.id ? { ...p, imageFiles: [] } : p))
                      }}
                      className="crud-btn muted"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h3 className="font-heading text-lg font-bold mb-2 pr-8" style={{ color: 'var(--ink-100)' }}>{project.name}</h3>
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline text-sm flex items-center gap-1 mb-3"
                    style={{ color: 'var(--teal-500)' }}
                  >
                    {project.url.replace('https://', '')}
                    <ExternalLink size={14} />
                  </a>
                  {project.description && (
                    <p className="text-sm mb-3" style={{ color: 'var(--ink-500)' }}>{project.description}</p>
                  )}
                  {project.tech_stack && (
                    <p className="text-xs mb-3" style={{ color: 'var(--ink-700)' }}>
                      <span className="font-semibold">Tech:</span> {project.tech_stack}
                    </p>
                  )}
                  {/* Image Thumbnails */}
                  {project.images && (
                    <div className="grid grid-cols-4 gap-2 mb-3">
                      {project.images.split(',').slice(0, 4).map((img, i) => (
                        <img
                          key={i}
                          src={img.trim()}
                          alt={`Project ${i + 1}`}
                          className="w-full h-16 object-cover rounded"
                        />
                      ))}
                      {project.images.split(',').length > 4 && (
                        <div
                          className="w-full h-16 rounded flex items-center justify-center"
                          style={{ background: 'var(--bg-panel-hover)', color: 'var(--ink-500)' }}
                        >
                          <span className="text-xs">+{project.images.split(',').length - 4}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border-line)' }}>
                    <span
                      className="text-xs px-2 py-1 rounded"
                      style={{ background: 'var(--bg-panel-hover)', color: 'var(--ink-300)' }}
                    >{project.category}</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => toggleFeatured(project.id, project.is_featured)}
                        className="crud-btn star"
                        title={project.is_featured ? 'Remove from featured' : 'Mark as featured'}
                      >
                        <Star size={16} className={project.is_featured ? 'fill-yellow-500' : ''} />
                      </button>
                      <button
                        onClick={() => setEditingId(project.id)}
                        className="crud-btn edit"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => setDeleteId(project.id)}
                        className="crud-btn delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
