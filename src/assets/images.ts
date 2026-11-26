const assets = import.meta.glob<string>('./nft-*-*.{webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function imageUrl(image: string, size: 400 | 800 | 1200 = 400, format = 'webp') {
  return assets[`./${image}-${size}.${format}`] ?? ''
}
