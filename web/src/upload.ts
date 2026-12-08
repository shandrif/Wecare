import { api } from './api'

/** Uploads files one by one and returns the names that failed with their reasons. */
export async function uploadAll(path: string, files: File[]): Promise<string[]> {
  const failed: string[] = []
  for (const file of files) {
    const fd = new FormData()
    fd.append('file', file)
    try {
      await api('POST', path, fd)
    } catch (e) {
      failed.push(`${file.name}: ${(e as Error).message}`)
    }
  }
  return failed
}
