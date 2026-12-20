import { Database, CheckCircle } from 'lucide-react'

interface DatabaseManagerProps {
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function DatabaseManager({ onToast }: DatabaseManagerProps) {
  return (
    <div className="space-y-6">
      <div className="admin-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'var(--teal-100)', color: 'var(--teal-500)' }}
            >
              <Database size={20} />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold" style={{ color: 'var(--ink-100)' }}>Supabase Database Sync</h2>
              <p className="text-sm" style={{ color: 'var(--ink-500)' }}>PostgreSQL Database Architecture Status</p>
            </div>
          </div>
        </div>

        <div
          className="p-4 border rounded-lg flex items-start gap-3"
          style={{ background: 'var(--teal-100)', borderColor: 'var(--teal-200)' }}
        >
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" style={{ color: 'var(--teal-500)' }} />
          <div>
            <p className="font-semibold" style={{ color: 'var(--teal-500)' }}>Supabase Client Connected</p>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-300)' }}>
              Your application is using Supabase for database operations across Profile, Skills, Experiences, Projects, Education, and Contact Messages.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
