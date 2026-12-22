export function getFileNameWithoutExtension(fileName: string): string {
  const extensionIndex = fileName.lastIndexOf('.')
  return extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName
}

export function getUniqueFileNames(fileNames: string[], existingFileNames: string[]): string[] {
  const usedNames = new Set(existingFileNames.map((fileName) => fileName.toLowerCase()))

  return fileNames.map((fileName) => {
    const extensionIndex = fileName.lastIndexOf('.')
    const baseName = extensionIndex > 0 ? fileName.slice(0, extensionIndex) : fileName
    const extension = extensionIndex > 0 ? fileName.slice(extensionIndex) : ''
    let uniqueFileName = fileName
    let suffix = 1

    while (usedNames.has(uniqueFileName.toLowerCase())) {
      uniqueFileName = `${baseName} (${suffix})${extension}`
      suffix += 1
    }

    usedNames.add(uniqueFileName.toLowerCase())
    return uniqueFileName
  })
}
