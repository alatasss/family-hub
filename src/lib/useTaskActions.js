import { useStore } from '../store/store'

export function useTaskActions() {
  const { update, user, toast, celebrate } = useStore()
  const setStatus = (task, status) => {
    if (task.status === status) return
    const done = status === 'done'
    update('tasks', task.id, { status, completedBy: done ? user : null, completedAt: done ? new Date().toISOString() : null },
      done ? `menyelesaikan '${task.title}'` : `memindahkan '${task.title}' ke ${status === 'doing' ? 'Proses' : 'Belum Mulai'}`)
    if (done) { celebrate(); toast(`'${task.title}' selesai! ✨`) }
    else toast('Status tugas diperbarui', 'info')
  }
  const toggle = (task) => setStatus(task, task.status === 'done' ? 'todo' : 'done')
  const approve = (col, item) => {
    update(col, item.id, (x) => ({ approvals: { ...(x.approvals ?? {}), [user]: true } }), `menyetujui '${item.title ?? item.name}'`)
    toast('Persetujuanmu tercatat')
  }
  return { setStatus, toggle, approve }
}
