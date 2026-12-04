import type { NextConfig } from 'next'

// Static export: `npm run build` writes plain files to out/, hostable anywhere (GitHub Pages included).
const config: NextConfig = { output: 'export', images: { unoptimized: true }, trailingSlash: true }
export default config
