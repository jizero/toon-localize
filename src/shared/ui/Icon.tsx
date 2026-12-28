const paths = {
  download: 'M12 3V15M7 10L12 15L17 10M4 15V21H20V15',
  brand: 'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 12H13',
  layers: 'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
  retry: 'M3 4V10H9M3 10A9 9 0 1 1 4 16',
  edit: 'M4 15L16 3L21 8L9 20L3 21ZM13 6L18 11',
  arrow: 'M4 12H20M14 6L20 12L14 18',
}
export type IconName = keyof typeof paths

export function Icon({ name, size = 17 }: { name: IconName, size?: number }) {
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={paths[name]} /></svg>
}
