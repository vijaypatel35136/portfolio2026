import { useState, useEffect } from 'react'
import { Trash2, Mail, MailOpen, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { getContactMessages, markMessageAsRead, deleteMessage } from '../../services/contactService'
import ConfirmationModal from './ConfirmationModal'

interface Message {
  id: number
  name: string
  email: string
  subject: string
  message: string
  is_read: boolean
  created_at: string
}

interface MessagesManagerProps {
  onUpdate: () => void
  onToast?: (message: string, type: 'success' | 'error') => void
  darkMode?: boolean
}

export default function MessagesManager({ onUpdate, onToast }: MessagesManagerProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleteId, setDeleteId] = useState<number | null>(null)

  useEffect(() => {
    fetchMessages()
  }, [])

  async function fetchMessages() {
    try {
      const data = await getContactMessages()
      setMessages(
        data.map((msg) => ({
          id: msg.id!,
          name: msg.name,
          email: msg.email,
          subject: 'Contact Form Submission',
          message: msg.message,
          is_read: msg.is_read || false,
          created_at: msg.created_at || new Date().toISOString(),
        })),
      )
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (id: number) => {
    try {
      await markMessageAsRead(id)
      await fetchMessages()
      onUpdate()
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to mark as read', 'error')
    }
  }

  const handleDelete = async () => {
    if (deleteId === null) return
    try {
      await deleteMessage(deleteId)
      await fetchMessages()
      onUpdate()
      onToast?.('Message deleted successfully', 'success')
    } catch (err) {
      onToast?.(err instanceof Error ? err.message : 'Failed to delete message', 'error')
    } finally {
      setDeleteId(null)
    }
  }

  const openMessage = (message: Message) => {
    setSelectedMessage(message)
    if (!message.is_read) {
      handleMarkAsRead(message.id)
    }
  }

  if (loading) {
    return (
      <div className="admin-card p-8 text-center">
        <div
          className="w-16 h-16 border-4 rounded-full animate-spin mx-auto"
          style={{ borderColor: 'var(--teal-500)', borderTopColor: 'transparent' }}
        />
        <p className="mt-4 text-sm" style={{ color: 'var(--ink-500)' }}>Loading messages...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ConfirmationModal
        isOpen={deleteId !== null}
        title="Delete Message"
        message="Are you sure you want to delete this message? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      {messages.length === 0 ? (
        <div className="admin-card p-12 text-center">
          <Mail className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--ink-700)' }} />
          <h3 className="font-heading text-xl font-semibold mb-2" style={{ color: 'var(--ink-500)' }}>No messages yet</h3>
          <p className="text-sm" style={{ color: 'var(--ink-500)' }}>Contact form submissions will appear here</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Messages List */}
          <div className="admin-card lg:col-span-1 overflow-hidden !p-0">
            <div
              className="p-4 border-b"
              style={{ borderColor: 'var(--border-line)' }}
            >
              <h3 className="font-heading font-semibold" style={{ color: 'var(--ink-100)' }}>
                Inbox ({messages.filter((m) => !m.is_read).length} unread)
              </h3>
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  whileHover={{ backgroundColor: 'var(--bg-panel-hover)' }}
                  onClick={() => openMessage(message)}
                  className="p-4 border-b cursor-pointer"
                  style={{
                    borderColor: 'var(--border-line)',
                    background:
                      selectedMessage?.id === message.id
                        ? 'var(--teal-100)'
                        : !message.is_read
                          ? 'var(--color-info-bg)'
                          : undefined,
                  }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      {message.is_read ? (
                        <MailOpen className="w-4 h-4" style={{ color: 'var(--ink-700)' }} />
                      ) : (
                        <Mail className="w-4 h-4" style={{ color: 'var(--color-info)' }} />
                      )}
                      <p
                        className="font-semibold text-sm"
                        style={{ color: !message.is_read ? 'var(--ink-100)' : 'var(--ink-500)' }}
                      >
                        {message.name}
                      </p>
                    </div>
                    <p className="text-xs" style={{ color: 'var(--ink-700)' }}>
                      {new Date(message.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="text-sm truncate" style={{ color: 'var(--ink-500)' }}>{message.email}</p>
                  <p className="text-sm truncate mt-1" style={{ color: 'var(--ink-700)' }}>{message.message}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Message Detail */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {selectedMessage ? (
                <motion.div
                  key={selectedMessage.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="admin-card p-6"
                >
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="font-heading text-xl font-bold mb-2" style={{ color: 'var(--ink-100)' }}>
                        {selectedMessage.name}
                      </h3>
                      <a
                        href={`mailto:${selectedMessage.email}`}
                        className="hover:underline"
                        style={{ color: 'var(--teal-500)' }}
                      >
                        {selectedMessage.email}
                      </a>
                      <p className="text-sm mt-1" style={{ color: 'var(--ink-500)' }}>
                        {new Date(selectedMessage.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDeleteId(selectedMessage.id)}
                        className="crud-btn delete"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                      <button
                        onClick={() => setSelectedMessage(null)}
                        className="crud-btn muted"
                        title="Close"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  {selectedMessage.subject && (
                    <div className="mb-4">
                      <p className="text-sm mb-1" style={{ color: 'var(--ink-500)' }}>Subject:</p>
                      <p className="font-semibold" style={{ color: 'var(--ink-100)' }}>{selectedMessage.subject}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-sm mb-2" style={{ color: 'var(--ink-500)' }}>Message:</p>
                    <div
                      className="rounded-lg p-4"
                      style={{ background: 'var(--bg-panel-2)' }}
                    >
                      <p
                        className="whitespace-pre-wrap leading-relaxed"
                        style={{ color: 'var(--ink-200)' }}
                      >
                        {selectedMessage.message}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t" style={{ borderColor: 'var(--border-line)' }}>
                    <a
                      href={`mailto:${selectedMessage.email}?subject=Re: ${selectedMessage.subject || 'Your message'}`}
                      className="btn-primary inline-flex items-center gap-2 px-4 py-2"
                    >
                      <Mail size={18} />
                      Reply via Email
                    </a>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="admin-card p-12 text-center h-full flex items-center justify-center"
                >
                  <div>
                    <Mail className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--ink-700)' }} />
                    <p className="text-sm" style={{ color: 'var(--ink-500)' }}>Select a message to view details</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  )
}
