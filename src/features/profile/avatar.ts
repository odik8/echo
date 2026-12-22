import { db } from '@/shared/api'
import type { Profile } from '@/entities/types'

const compress = async (file: File) => {
  if (file.size > 5 * 1024 * 1024 || !['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
    throw Error('Выберите PNG, JPEG или WebP до 5 МБ')
  const image = await createImageBitmap(file)
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(384, side)
  canvas
    .getContext('2d')!
    .drawImage(
      image,
      (image.width - side) / 2,
      (image.height - side) / 2,
      side,
      side,
      0,
      0,
      canvas.width,
      canvas.height,
    )
  image.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error())), 'image/webp', 0.86),
  )
}
export const saveProfile = async (
  me: Profile,
  values: Pick<Profile, 'bio' | 'display_name'>,
  file?: File | null,
) => {
  const bucket = db.storage.from('avatars')
  let path = me.avatar_url
  if (file) {
    path = me.id + '/' + crypto.randomUUID() + '.webp'
    const { error } = await bucket.upload(path, await compress(file), { contentType: 'image/webp' })
    if (error) throw error
  } else if (file === null) path = null
  const { data, error } = await db
    .from('profiles')
    .update({ ...values, avatar_url: path })
    .eq('id', me.id)
    .select()
    .single<Profile>()
  if (error) {
    if (file && path) await bucket.remove([path])
    throw error
  }
  if (me.avatar_url && path !== me.avatar_url) await bucket.remove([me.avatar_url])
  return data
}
