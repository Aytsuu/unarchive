export function requiresCI(files) {
  if (!Array.isArray(files) || files.length === 0 || files.length >= 3000) return true
  return files.some(({ filename, status, previous_filename: previousFilename }) => {
    if (typeof filename !== "string" || !filename.endsWith(".md")) return true
    if (status === "renamed" && typeof previousFilename !== "string") return true
    return previousFilename !== undefined && (typeof previousFilename !== "string" || !previousFilename.endsWith(".md"))
  })
}
