import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pin, PinOff } from 'lucide-react'
import type { Dialog } from '@/entities/types'
import { db } from '@/shared/api'

const PinChat = (props: { dialog: Dialog }) => {
  const { dialog } = props
  const cache = useQueryClient()
  const pin = useMutation({
    mutationFn: async () => {
      const { error } = await db.rpc('pin_chat', { target: dialog.id, enabled: !dialog.pinned })
      if (error) throw error
    },
    onSuccess: () => cache.invalidateQueries({ queryKey: ['dialogs'] }),
  })

  return (
    <div className="stack">
      <button className="secondary" disabled={pin.isPending} onClick={() => pin.mutate()}>
        {dialog.pinned ? (
          <>
            <PinOff size={17} />
            Открепить чат
          </>
        ) : (
          <>
            <Pin size={17} />
            Закрепить чат
          </>
        )}
      </button>
      {pin.isError && (
        <p role="alert" className="error">
          Не удалось изменить закрепление
        </p>
      )}
    </div>
  )
}

export default PinChat
