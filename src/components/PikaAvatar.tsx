export function PikaAvatar({ size = 'small', busy = false }: { size?: 'small' | 'hero'; busy?: boolean }) {
  return <span className={`pika-avatar pika-${size}${busy ? ' pika-busy' : ''}`} aria-hidden="true">
    {size === 'small' ? <img src="/pika.svg" alt="" width="36" height="36" /> : <>
      <span className="pika-ear pika-ear-left" /><span className="pika-ear pika-ear-right" />
      <span className="pika-body"><span className="pika-face"><i /><i /></span></span>
    </>}
  </span>
}
