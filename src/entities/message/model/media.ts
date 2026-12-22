export const formats: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
}
export const validateFile = (file: File) => {
  if (!file.size) return 'Выберите непустой файл'
  if (file.size > 5 * 1024 * 1024) return 'Размер файла превышает 5 МБ'
  if (!Object.hasOwn(formats, file.type))
    return 'Поддерживаются JPG, PNG, WebP, PDF, TXT и аудио WebM, Ogg, M4A'
}
