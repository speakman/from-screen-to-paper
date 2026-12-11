import { mkdir, writeFile } from 'node:fs/promises'
import { makeReferencePrint } from './reference-print'

// Development, content validation and both static build entry points use the same public download.
await mkdir('public/downloads', { recursive: true })
await writeFile('public/downloads/test-print.jpg', await makeReferencePrint('public/photos/hands.jpg'))
