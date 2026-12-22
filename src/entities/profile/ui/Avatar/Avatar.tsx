import { useState } from 'react'
import { db } from '@/shared/api'
import type { Profile } from '@/entities/types'
const Avatar = (props: { profile: Profile; size?: number; online?: boolean }) => {
  const { profile, size = 46, online = false } = props
  const [broken, setBroken] = useState('')
  const path = profile.avatar_url
  const hue = (profile.id.charCodeAt(0) * 71 + profile.id.charCodeAt(1) * 23) % 360
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        backgroundColor: `hsl(${hue} 72% 91%)`,
        color: `hsl(${hue} 45% 36%)`,
      }}
      aria-hidden
    >
      {path && broken !== path ? (
        <img
          width={size}
          height={size}
          loading="lazy"
          src={db.storage.from('avatars').getPublicUrl(path).data.publicUrl}
          alt=""
          onError={() => setBroken(path)}
        />
      ) : (
        profile.display_name
          .split(/\s+/)
          .slice(0, 2)
          .map((s) => s[0])
          .join('')
          .toUpperCase()
      )}
      {online && <i />}
    </span>
  )
}

export default Avatar
