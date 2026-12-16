import type { ReactNode } from 'react'

interface Props {
  title: ReactNode
  intro: string
}

export function PageIntro({ title, intro }: Props) {
  return (
    <>
      <div className="text-[13px] font-bold text-mute">Oslo / Faglige møteplasser</div>
      <h1 className="my-3.5 text-[clamp(40px,8vw,80px)] leading-[.98] font-bold tracking-[-.065em]">{title}</h1>
      <p className="m-0 max-w-[520px] text-mute">{intro}</p>
    </>
  )
}
