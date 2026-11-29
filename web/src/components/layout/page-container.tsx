import type { OwnProps } from "../own-props"

export function PageContainer({ children, ...props }: OwnProps<"div">) {
  return (
    <div {...props} data-slot="page-container">
      {children}
    </div>
  )
}
